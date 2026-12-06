import React from "react";
import { FiSearch } from "react-icons/fi";
import styles from "./Search.module.css";

const Search = ({ handleSearch }) => {
	return (
		<div className={styles.wrapper}>
			<FiSearch className={styles.icon} aria-hidden='true' />
			<input
				className={styles.input}
				type='text'
				placeholder='Search articles by title or tag…'
				onChange={handleSearch}
				aria-label='Search articles'
			/>
		</div>
	);
};

export default Search;
