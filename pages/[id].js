import { useState } from "react";
import Link from "next/link";
import Head from "next/head";
import { IoIosBookmark } from "react-icons/io";
import { MdBookmarkAdd } from "react-icons/md";
import { FiClock, FiHeart, FiMessageSquare, FiArrowLeft, FiZap } from "react-icons/fi";
import styles from "../styles/postDetail.module.css";
import { useBookmarksContext } from "./../Context/BookmarksContext";

// Strip HTML so we can compute reading time / feed the summarizer.
const toPlainText = (html = "") =>
	String(html)
		.replace(/<script[\s\S]*?<\/script>/gi, " ")
		.replace(/<style[\s\S]*?<\/style>/gi, " ")
		.replace(/<[^>]+>/g, " ")
		.replace(/&nbsp;/gi, " ")
		.replace(/&amp;/gi, "&")
		.replace(/\s+/g, " ")
		.trim();

const estimateReadingTime = (text = "") => {
	const words = String(text).trim().split(/\s+/).filter(Boolean).length;
	return Math.max(1, Math.round(words / 200));
};

const PostDetail = ({ post, plainText }) => {
	const { addBookmark, removeBookmark, isBookmarked } = useBookmarksContext();

	const [aiState, setAiState] = useState("idle"); // idle | loading | done | error
	const [aiResult, setAiResult] = useState(null);

	if (!post) {
		return (
			<main className={styles.page}>
				<Link href='/' className={styles.goBackLink}>
					<FiArrowLeft /> Back to posts
				</Link>
				<div className={styles.notFound}>
					<div className={styles.notFoundIcon}>🧭</div>
					<h1>Article not found</h1>
					<p>We couldn&apos;t load that article. It may have been removed.</p>
				</div>
			</main>
		);
	}

	const tags = Array.isArray(post.tag_list)
		? post.tag_list
		: typeof post.tags === "string"
		? post.tags.split(",").map((t) => t.trim()).filter(Boolean)
		: [];

	const readingTime =
		post.reading_time_minutes || estimateReadingTime(plainText || post.description);

	const saved = isBookmarked(post.id);

	const handleBookmark = () => {
		if (saved) removeBookmark(post.id);
		else addBookmark(post);
	};

	const generateSummary = async () => {
		if (aiState === "loading") return;
		setAiState("loading");
		try {
			const response = await fetch("/api/summarize", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					title: post.title,
					body: post.body_html || post.body_markdown || post.description || "",
				}),
			});
			if (!response.ok) throw new Error(`Request failed: ${response.status}`);
			const data = await response.json();
			setAiResult(data);
			setAiState("done");
		} catch (error) {
			console.error("Failed to generate summary:", error);
			setAiState("error");
		}
	};

	return (
		<>
			<Head>
				<title>{post.title}</title>
				<meta name='description' content={post.description || post.title} />
			</Head>

			<main className={styles.page}>
				<div className={styles.topbar}>
					<Link href='/' className={styles.goBackLink}>
						<FiArrowLeft /> Back to posts
					</Link>
					<button
						type='button'
						className={`${styles.bookmarkBtn} ${
							saved ? styles.bookmarkBtnActive : ""
						}`}
						onClick={handleBookmark}>
						{saved ? <IoIosBookmark /> : <MdBookmarkAdd />}
						{saved ? "Saved" : "Save"}
					</button>
				</div>

				<article className={styles.article}>
					{(post.cover_image || post.social_image) && (
						<div className={styles.hero}>
							{/* eslint-disable-next-line @next/next/no-img-element */}
							<img
								src={post.cover_image || post.social_image}
								alt=''
								onError={(e) => {
									e.currentTarget.style.display = "none";
								}}
							/>
						</div>
					)}

					{tags.length > 0 && (
						<div className={styles.tagRow}>
							{tags.map((tag) => (
								<span key={tag} className={styles.tag}>
									#{tag}
								</span>
							))}
						</div>
					)}

					<h1 className={styles.postTitle}>{post.title}</h1>

					<div className={styles.metaRow}>
						{post.user && (
							<div className={styles.author}>
								{post.user.profile_image_90 || post.user.profile_image ? (
									// eslint-disable-next-line @next/next/no-img-element
									<img
										className={styles.avatar}
										src={post.user.profile_image_90 || post.user.profile_image}
										alt={post.user.name}
									/>
								) : (
									<span className={styles.avatarFallback} />
								)}
								<span className={styles.authorName}>
									{post.user.name}
									{post.user.username ? ` · @${post.user.username}` : ""}
								</span>
							</div>
						)}
						<div className={styles.stats}>
							<span>
								<FiClock /> {readingTime} min read
							</span>
							{typeof post.public_reactions_count === "number" && (
								<span>
									<FiHeart /> {post.public_reactions_count}
								</span>
							)}
							{typeof post.comments_count === "number" && (
								<span>
									<FiMessageSquare /> {post.comments_count}
								</span>
							)}
							{post.readable_publish_date && (
								<span className={styles.date}>{post.readable_publish_date}</span>
							)}
						</div>
					</div>

					{/* AI Smart TL;DR & Key Takeaways */}
					<section className={styles.aiCard}>
						<div className={styles.aiHeader}>
							<div className={styles.aiTitleWrap}>
								<h2 className={styles.aiTitle}>
									<FiZap className={styles.aiSpark} /> AI Smart TL;DR &amp; Key
									Takeaways
								</h2>
								<p className={styles.aiSubtitle}>
									{aiState === "done" && aiResult?.source === "gemini"
										? "Generated with Google Gemini"
										: aiState === "done"
										? "Generated from the article text"
										: "3 quick takeaways, topic tags and reading time."}
								</p>
							</div>

							{aiState !== "done" && (
								<button
									type='button'
									className={styles.aiBtn}
									onClick={generateSummary}
									disabled={aiState === "loading"}>
									{aiState === "loading"
										? "Generating…"
										: "✨ Generate AI Summary"}
								</button>
							)}
						</div>

						{aiState === "loading" && (
							<div className={styles.aiLoading} aria-busy='true'>
								{[0, 1, 2].map((i) => (
									<div key={i} className={styles.shimmer} />
								))}
							</div>
						)}

						{aiState === "error" && (
							<p className={styles.aiError}>
								Couldn&apos;t generate a summary. Please try again.
							</p>
						)}

						{aiState === "done" && aiResult && (
							<div className={styles.aiResult}>
								<ul className={styles.takeaways}>
									{aiResult.summary?.map((point, index) => (
										<li key={index}>
											<span className={styles.bullet}>{index + 1}</span>
											<span>{point}</span>
										</li>
									))}
								</ul>

								<div className={styles.aiFooter}>
									<div className={styles.tagRow}>
										{aiResult.tags?.map((tag) => (
											<span key={tag} className={styles.aiTag}>
												#{tag}
											</span>
										))}
									</div>
									<span className={styles.aiReading}>
										<FiClock /> {aiResult.readingTime || readingTime} min read
									</span>
								</div>

								<button
									type='button'
									className={styles.aiBtnGhost}
									onClick={generateSummary}>
									Regenerate
								</button>
							</div>
						)}
					</section>

					<div
						className={styles.body}
						dangerouslySetInnerHTML={{
							__html: post.body_html || `<p>${post.description || ""}</p>`,
						}}
					/>
				</article>
			</main>
		</>
	);
};

export default PostDetail;

export async function getServerSideProps(context) {
	const { id } = context.params;

	try {
		const res = await fetch(`https://dev.to/api/articles/${id}`);
		if (!res.ok) throw new Error(`DEV.to responded with ${res.status}`);
		const post = await res.json();

		return {
			props: {
				post,
				plainText: toPlainText(post.body_html || post.description || "").slice(
					0,
					12000
				),
			},
		};
	} catch (error) {
		console.error("Error fetching post details:", error.message);
		return { props: { post: null, plainText: "" } };
	}
}
