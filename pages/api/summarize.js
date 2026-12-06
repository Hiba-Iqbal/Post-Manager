// pages/api/summarize.js
// Accepts { title, body } and returns a concise TL;DR + topic tags.
// Uses Google Gemini when GEMINI_API_KEY is configured, otherwise falls
// back to a deterministic text-extraction summary so the demo never breaks.

const GEMINI_MODEL = "gemini-3.5-flash-lite";
const GEMINI_ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;
const REQUEST_TIMEOUT_MS = 15000;

const STOPWORDS = new Set(
	"the a an and or but if then else for of to in on at by with from as is are was were be been being this that these those it its you your we our they their he she his her i me my not no can could will would should just do does did done so than too very into over out up down about after before while during also more most other some such only own same t don now use used using make made like get got one two three new way ways may might must here there what which who whom when where why how all any each few both".split(
		/\s+/
	)
);

// Turn an HTML (or Markdown-ish) body into readable plain text.
function stripHtml(input = "") {
	return String(input)
		.replace(/<script[\s\S]*?<\/script>/gi, " ")
		.replace(/<style[\s\S]*?<\/style>/gi, " ")
		.replace(/<[^>]+>/g, " ")
		.replace(/&nbsp;/gi, " ")
		.replace(/&amp;/gi, "&")
		.replace(/&lt;/gi, "<")
		.replace(/&gt;/gi, ">")
		.replace(/&quot;/gi, '"')
		.replace(/&#39;/gi, "'")
		.replace(/&hellip;/gi, "…")
		.replace(/[`*_>#]+/g, " ")
		.replace(/\s+/g, " ")
		.trim();
}

function splitSentences(text = "") {
	return text
		.split(/(?<=[.!?])\s+/)
		.map((s) => s.trim())
		.filter((s) => s.length > 0);
}

function truncate(text, max) {
	const value = String(text).trim();
	if (value.length <= max) return value;
	const cut = value.slice(0, max);
	const lastSpace = cut.lastIndexOf(" ");
	return `${(lastSpace > 40 ? cut.slice(0, lastSpace) : cut).trim()}…`;
}

function estimateReadingTime(text = "") {
	const words = String(text).trim().split(/\s+/).filter(Boolean).length;
	return Math.max(1, Math.round(words / 200));
}

function extractKeywords(text = "", limit = 3) {
	const counts = new Map();
	const words = String(text).toLowerCase().match(/[a-z0-9][a-z0-9+#.-]{2,}/g) || [];

	for (const raw of words) {
		const word = raw.replace(/^[.-]+|[.-]+$/g, "");
		if (!word || word.length < 4 || STOPWORDS.has(word)) continue;
		counts.set(word, (counts.get(word) || 0) + 1);
	}

	return [...counts.entries()]
		.sort((a, b) => b[1] - a[1])
		.slice(0, limit)
		.map(([word]) => word);
}

// Deterministic, key-free summary built from the article text itself.
function fallbackSummary(title, cleanText) {
	const sentences = splitSentences(cleanText).filter((s) => s.length > 40);
	const pool = sentences.length ? sentences : splitSentences(cleanText);

	const picked = [];
	const step = Math.max(1, Math.floor(pool.length / 3));
	for (let i = 0; i < pool.length && picked.length < 3; i += step) {
		if (!picked.includes(pool[i])) picked.push(pool[i]);
	}
	for (let i = 0; i < pool.length && picked.length < 3; i += 1) {
		if (!picked.includes(pool[i])) picked.push(pool[i]);
	}

	const summary = picked.length
		? picked.slice(0, 3).map((s) => truncate(s, 170))
		: [title ? `A quick overview of “${title}”.` : "No summary was available for this article."];

	const tags = extractKeywords(`${title} ${cleanText}`, 3);

	return {
		summary,
		tags: tags.length ? tags : ["article"],
	};
}

function buildPrompt(title, cleanText) {
	return [
		"You are an expert developer-advocate editor. Read the article and produce a tight, useful summary.",
		"",
		"Return ONLY valid JSON in exactly this shape:",
		'{"summary":["...","...","..."],"tags":["...","...","..."]}',
		"",
		"Rules:",
		"- summary: exactly 3 key takeaways, each a single concise sentence (max ~18 words), no numbering, no markdown.",
		"- tags: 2 to 3 short lowercase topic tags (single words or hyphenated), without the '#' symbol.",
		"- Base everything strictly on the article below. Output no extra text and no code fences.",
		"",
		`Title: ${title}`,
		"Article:",
		cleanText.slice(0, 6000),
	].join("\n");
}

function safeParseJson(raw = "") {
	try {
		return JSON.parse(raw);
	} catch (e) {
		const start = raw.indexOf("{");
		const end = raw.lastIndexOf("}");
		if (start !== -1 && end > start) {
			return JSON.parse(raw.slice(start, end + 1));
		}
		throw e;
	}
}

function normalizeResult(parsed, title, cleanText) {
	let summary = Array.isArray(parsed?.summary) ? parsed.summary : [];
	summary = summary
		.map((item) => String(item).replace(/^[-•*\d.\s)]+/, "").trim())
		.filter(Boolean)
		.slice(0, 3);

	let tags = Array.isArray(parsed?.tags) ? parsed.tags : [];
	tags = tags
		.map((tag) => String(tag).replace(/^#/, "").toLowerCase().trim())
		.filter(Boolean)
		.slice(0, 3);

	if (summary.length < 3) {
		const fb = fallbackSummary(title, cleanText);
		summary = [...summary, ...fb.summary].slice(0, 3);
	}
	if (!tags.length) {
		const keywords = extractKeywords(`${title} ${cleanText}`, 3);
		tags = keywords.length ? keywords : ["article"];
	}

	return { summary, tags };
}

async function callGemini(apiKey, title, cleanText) {
	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

	try {
		const response = await fetch(`${GEMINI_ENDPOINT}?key=${apiKey}`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			signal: controller.signal,
			body: JSON.stringify({
				contents: [
					{ role: "user", parts: [{ text: buildPrompt(title, cleanText) }] },
				],
				generationConfig: {
					temperature: 0.4,
					maxOutputTokens: 512,
					responseMimeType: "application/json",
				},
			}),
		});

		if (!response.ok) {
			const detail = await response.text();
			throw new Error(`Gemini API ${response.status}: ${detail.slice(0, 200)}`);
		}

		const data = await response.json();
		const raw = (data?.candidates?.[0]?.content?.parts || [])
			.map((part) => part?.text || "")
			.join("")
			.trim();

		if (!raw) throw new Error("Empty response from Gemini");

		return normalizeResult(safeParseJson(raw), title, cleanText);
	} finally {
		clearTimeout(timer);
	}
}

export default async function handler(req, res) {
	if (req.method !== "POST") {
		res.setHeader("Allow", "POST");
		return res.status(405).json({ error: "Method not allowed" });
	}

	const { title = "", body = "" } = req.body || {};
	const cleanTitle = String(title).slice(0, 300);
	const cleanText = stripHtml(String(body)).slice(0, 12000);
	const readingTime = estimateReadingTime(cleanText);

	if (!cleanTitle && !cleanText) {
		return res.status(400).json({ error: "A title or body is required." });
	}

	const apiKey = process.env.GEMINI_API_KEY;

	// No key configured → graceful fallback so the live demo always works.
	if (!apiKey) {
		return res.status(200).json({
			...fallbackSummary(cleanTitle, cleanText),
			readingTime,
			source: "fallback",
		});
	}

	try {
		const result = await callGemini(apiKey, cleanTitle, cleanText);
		return res.status(200).json({ ...result, readingTime, source: "gemini" });
	} catch (error) {
		console.error("AI summarize failed, using fallback:", error?.message || error);
		return res.status(200).json({
			...fallbackSummary(cleanTitle, cleanText),
			readingTime,
			source: "fallback",
		});
	}
}
