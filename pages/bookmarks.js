import Link from "next/link";
import Head from "next/head";
import { IoIosBookmark } from "react-icons/io";
import { FiArrowLeft, FiClock, FiTrash2 } from "react-icons/fi";
import styles from "../styles/bookMark.module.css";
import { useBookmarksContext } from "./../Context/BookmarksContext";

const getTags = (post) => {
	if (Array.isArray(post.tag_list)) return post.tag_list.slice(0, 3);
	if (typeof post.tags === "string") {
		return post.tags.split(",").map((t) => t.trim()).filter(Boolean).slice(0, 3);
	}
	return [];
};

const BookmarksPage = () => {
	const { bookmarkedPosts, removeBookmark } = useBookmarksContext();

	return (
		<>
			<Head>
				<title>Your Bookmarks · Post Manager</title>
			</Head>

			<main className={styles.page}>
				<div className={styles.topbar}>
					<Link href='/' className={styles.goBackLink}>
						<FiArrowLeft /> Back to posts
					</Link>
					{bookmarkedPosts.length > 0 && (
						<span className={styles.savedCount}>
							{bookmarkedPosts.length} saved
						</span>
					)}
				</div>

				<header className={styles.header}>
					<h1 className={styles.title}>
						<IoIosBookmark className={styles.titleIcon} /> Your Bookmarks
					</h1>
					<p className={styles.subtitle}>
						Saved locally in your browser — they&apos;ll still be here after a
						refresh.
					</p>
				</header>

				{bookmarkedPosts.length > 0 ? (
					<div className={styles.grid}>
						{bookmarkedPosts.map((post) => {
							const tags = getTags(post);
							const cover = post.cover_image || post.social_image;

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
										{tags.length > 0 && (
											<div className={styles.tagRow}>
												{tags.map((tag) => (
													<span key={tag} className={styles.tag}>
														#{tag}
													</span>
												))}
											</div>
										)}

										<Link href={`/${post.id}`} className={styles.titleLink}>
											<h2 className={styles.cardTitle}>{post.title}</h2>
										</Link>

										<p className={styles.cardDesc}>
											{post.description || "Tap to read the full article."}
										</p>

										<div className={styles.cardFooter}>
											<span className={styles.readTime}>
												{post.reading_time_minutes ? (
													<>
														<FiClock /> {post.reading_time_minutes} min read
													</>
												) : (
													post.user?.name || "DEV Author"
												)}
											</span>
											<button
												type='button'
												className={styles.removeBtn}
												onClick={() => removeBookmark(post.id)}
												aria-label='Remove bookmark'>
												<FiTrash2 /> Remove
											</button>
										</div>
									</div>
								</article>
							);
						})}
					</div>
				) : (
					<div className={styles.empty}>
						<div className={styles.emptyIcon}>🔖</div>
						<h2 className={styles.emptyTitle}>No bookmarks yet</h2>
						<p className={styles.emptyText}>
							Tap the bookmark icon on any article to save it here for later.
						</p>
						<Link href='/' className={styles.emptyBtn}>
							Browse articles
						</Link>
					</div>
				)}
			</main>
		</>
	);
};

export default BookmarksPage;
