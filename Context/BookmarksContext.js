import React, {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useState,
} from "react";

// Create a context for managing bookmarks
const BookmarksContext = createContext();

const STORAGE_KEY = "post-manager:bookmarks";

// Custom hook to use the bookmarks context
export const useBookmarksContext = () => {
	return useContext(BookmarksContext);
};

// Provider component for managing bookmarks state
export const BookmarksProvider = ({ children }) => {
	// State to store bookmarked posts
	const [bookmarkedPosts, setBookmarkedPosts] = useState([]);
	// Guards against overwriting storage with the empty initial state before hydration
	const [hydrated, setHydrated] = useState(false);

	// Restore bookmarks from localStorage once, on the client
	useEffect(() => {
		try {
			const stored = window.localStorage.getItem(STORAGE_KEY);
			if (stored) {
				const parsed = JSON.parse(stored);
				if (Array.isArray(parsed)) setBookmarkedPosts(parsed);
			}
		} catch (error) {
			console.error("Failed to read bookmarks from localStorage:", error);
		}
		setHydrated(true);
	}, []);

	// Persist bookmarks to localStorage whenever they change
	useEffect(() => {
		if (!hydrated) return;
		try {
			window.localStorage.setItem(STORAGE_KEY, JSON.stringify(bookmarkedPosts));
		} catch (error) {
			console.error("Failed to save bookmarks to localStorage:", error);
		}
	}, [bookmarkedPosts, hydrated]);

	// Function to add a bookmark (idempotent by post id)
	const addBookmark = useCallback((post) => {
		setBookmarkedPosts((prev) =>
			prev.some((p) => p.id === post.id) ? prev : [...prev, post]
		);
	}, []);

	// Function to remove a bookmark
	const removeBookmark = useCallback((postId) => {
		setBookmarkedPosts((prev) => prev.filter((post) => post.id !== postId));
	}, []);

	// Helper to check whether a post is already bookmarked
	const isBookmarked = useCallback(
		(postId) => bookmarkedPosts.some((post) => post.id === postId),
		[bookmarkedPosts]
	);

	const value = useMemo(
		() => ({ bookmarkedPosts, addBookmark, removeBookmark, isBookmarked }),
		[bookmarkedPosts, addBookmark, removeBookmark, isBookmarked]
	);

	return (
		<BookmarksContext.Provider value={value}>
			{children}
		</BookmarksContext.Provider>
	);
};
