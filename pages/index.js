import { useEffect, useState } from "react";
import axios from "axios";
import Link from "next/link";
import Head from "next/head";
import Pagination from "../component/Pagination/Pagination";
import Search from "../component/Search/Search";
import { IoIosBookmark } from "react-icons/io";
import { MdBookmarkAdd } from "react-icons/md";
import { FiClock, FiHeart, FiMessageSquare } from "react-icons/fi";
import styles from "../styles/posts.module.css";
import { useBookmarksContext } from "./../Context/BookmarksContext";

const POSTS_PER_PAGE = 9;

const getCover = (post) => post.cover_image || post.social_image || null;

const getTags = (post) => {
	if (Array.isArray(post.tag_list)) return post.tag_list.slice(0, 3);
	if (typeof post.tags === "string") {
		return post.tags.split(",").map((t) => t.trim()).filter(Boolean).slice(0, 3);
	}
	return [];
};

const PostsPage = () => {
	const { bookmarkedPosts, addBookmark, removeBookmark, isBookmarked } =
		useBookmarksContext();

	const [posts, setPosts] = useState([]);
	const [pageNumber, setPageNumber] = useState(0);
	const [searchQuery, setSearchQuery] = useState("");
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");

	// Fetch real tech articles from the free DEV.to 
	useEffect(() => {
		const fetchData = async () => {
			setLoading(true);
			setError("");
			try {
				const response = await axios.get("https://dev.to/api/articles", {
					params: { per_page: 48, top: 30 },
				});
				setPosts(Array.isArray(response.data) ? response.data : []);
			} catch (err) {
				console.error("Error fetching articles:", err);
				setError("Couldn't load articles right now. Please try again shortly.");
			} finally {
				setLoading(false);
			}
		};

		fetchData();
	}, []);

	// Filter by title, description and tags
	const query = searchQuery.trim().toLowerCase();
	const filteredPosts = query
		? posts.filter((post) => {
				const haystack = [
					post.title || "",
					post.description || "",
					...getTags(post),
				]
					.join(" ")
					.toLowerCase();
				return haystack.includes(query);
			})
		: posts;

	const pagesVisited = pageNumber * POSTS_PER_PAGE;
	const displayPosts = filteredPosts.slice(
		pagesVisited,
		pagesVisited + POSTS_PER_PAGE
	);
	const pageCount = Math.ceil(filteredPosts.length / POSTS_PER_PAGE);

	const handlePageChange = ({ selected }) => setPageNumber(selected);

	const handleSearch = (event) => {
		setSearchQuery(event.target.value);
		setPageNumber(0);
	};

	const handleBookmarkClick = (post) => {
		if (isBookmarked(post.id)) {
			removeBookmark(post.id);
		} else {
			addBookmark(post);
		}
	};

	return (
		<>
			<Head>
				<title>Post Manager · Dev.to Articles</title>
				<meta
					name='description'
					content='Browse real tech articles from DEV with AI-powered summaries.'
				/>
			</Head>

			<main className={styles.page}>
				<header className={styles.topbar}>
					<div className={styles.brand}>
						<div className={styles.logo}>⌘</div>
						<div className={styles.brandText}>
							<h1 className={styles.title}>Post Manager</h1>
							<p className={styles.subtitle}>
								Handpicked tech articles from DEV
							</p>
						</div>
					</div>

					<Link href='/bookmarks' className={styles.bookmarksLink}>
						<IoIosBookmark className={styles.bookmarkIcon} />
						Bookmarks
						{bookmarkedPosts.length > 0 && (
							<span className={styles.countBadge}>{bookmarkedPosts.length}</span>
						)}
					</Link>
				</header>

				<div className={styles.searchWrap}>
					<Search handleSearch={handleSearch} />
				</div>

				{loading ? (
					<div className={styles.grid} aria-busy='true'>
						{Array.from({ length: 6 }).map((_, i) => (
							<div key={i} className={styles.skeletonCard}>
								<div className={`${styles.skeleton} ${styles.skeletonCover}`} />
								<div className={styles.skeletonBody}>
									<div className={`${styles.skeleton} ${styles.skeletonLine}`} />
									<div
										className={`${styles.skeleton} ${styles.skeletonLineShort}`}
									/>
								</div>
							</div>
						))}
					</div>
				) : error ? (
					<div className={styles.state}>
						<div className={styles.stateIcon}>⚠️</div>
						<p>{error}</p>
					</div>
				) : displayPosts.length > 0 ? (
					<div className={styles.grid}>
						{displayPosts.map((post) => {
							const cover = getCover(post);
							const tags = getTags(post);
							const saved = isBookmarked(post.id);

							return (
								<article key={post.id} className={styles.card}>
									<Link href={`/${post.id}`} className={styles.coverLink}>
										<div className={styles.cover}>
											<span className={styles.coverFallback}>
												{tags[0] || "dev"}
											</span>
											{cover && (
												// eslint-disable-next-line @next/next/no-img-element
												<img
													src={cover}
													alt=''
													loading='lazy'
													onError={(e) => {
														e.currentTarget.style.display = "none";
													}}
												/>
											)}
										</div>
									</Link>

									<div className={styles.cardBody}>
										<div className={styles.tagRow}>
											{tags.map((tag) => (
												<span key={tag} className={styles.tag}>
													#{tag}
												</span>
											))}
										</div>

										<Link href={`/${post.id}`} className={styles.titleLink}>
											<h2 className={styles.heading}>{post.title}</h2>
										</Link>

										<p className={styles.description}>
											{post.description || "Tap to read the full article."}
										</p>

										<div className={styles.cardFooter}>
											<div className={styles.author}>
												{post.user?.profile_image_90 || post.user?.profile_image ? (
													// eslint-disable-next-line @next/next/no-img-element
													<img
														className={styles.avatar}
														src={post.user.profile_image_90 || post.user.profile_image}
														alt={post.user?.name || "author"}
														loading='lazy'
													/>
												) : (
													<span className={styles.avatarFallback} />
												)}
												<div className={styles.authorMeta}>
													<span className={styles.authorName}>
														{post.user?.name || "DEV Author"}
													</span>
													<span className={styles.stats}>
														{post.reading_time_minutes ? (
															<span>
																<FiClock /> {post.reading_time_minutes} min
															</span>
														) : null}
														{typeof post.public_reactions_count === "number" ? (
															<span>
																<FiHeart /> {post.public_reactions_count}
															</span>
														) : null}
														{typeof post.comments_count === "number" ? (
															<span>
																<FiMessageSquare /> {post.comments_count}
															</span>
														) : null}
													</span>
												</div>

												<button
													type='button'
													aria-label={
														saved ? "Remove bookmark" : "Add bookmark"
													}
													className={`${styles.bookmarkBtn} ${
														saved ? styles.bookmarkBtnActive : ""
													}`}
													onClick={() => handleBookmarkClick(post)}>
													{saved ? (
														<IoIosBookmark />
													) : (
														<MdBookmarkAdd />
													)}
												</button>
											</div>
										</div>
									</div>
								</article>
							);
						})}
					</div>
				) : (
					<div className={styles.state}>
						<div className={styles.stateIcon}>🔍</div>
						<p className={styles.stateTitle}>No articles found</p>
						<p className={styles.stateText}>
							Nothing matched “{searchQuery}”. Try a different keyword or tag.
						</p>
					</div>
				)}

				{!loading && !error && pageCount > 1 && (
					<Pagination pageCount={pageCount} onPageChange={handlePageChange} />
				)}
			</main>
		</>
	);
};

export default PostsPage;
