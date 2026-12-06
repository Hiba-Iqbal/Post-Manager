# 📰 Post Manager — AI-Powered Dev Article Reader

A responsive article reader and bookmark manager built with **Next.js**, featuring real-time search, pagination, persistent bookmarks, and **AI-powered TL;DR summaries** powered by Google Gemini.

### 🔗 Live Demo
**[View Live Application](https://post-manager-indol.vercel.app)**

---

### ✨ Key Features
- **AI Smart TL;DR & Tags:** Generates concise 3-bullet takeaways, topic tags, and estimated reading time using a Next.js API route (`/api/summarize`) integrated with **Google Gemini** (with a deterministic fallback for uninterrupted availability).
- **Article Browsing & Search:** Fetches tech articles with instant search filtering and clean pagination.
- **Persistent Bookmarks:** Save and manage favorite articles using **React Context API** backed by `localStorage`.
- **Responsive UI:** Modular component architecture styled with CSS Modules.

---

### 🛠️ Tech Stack
- **Framework:** Next.js (Pages Router), React.js
- **State Management:** React Context API + `localStorage`
- **AI Integration:** Google Gemini API (`gemini-3.5-flash-lite`) via Next.js Serverless API Routes
- **Styling:** CSS Modules

---

### 🚀 Getting Started

1. **Clone the repository:**
   ```bash
   git clone https://github.com/Hiba-Iqbal/Post-Manager.git
   cd Post-Manager
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Set up environment variables:**
   Create a `.env.local` file in the root directory and add your Gemini API key:
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   ```

4. **Run the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.
