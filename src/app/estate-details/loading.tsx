import styles from "./amber.module.css";

export default function EstateLoading() {
  return <div className={styles.loading} role="status">
    <span className={styles.ring} aria-hidden="true"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="m3 10 9-7 9 7v10H3z M9 20v-6h6v6"/></svg></span>
    Loading estate data…
  </div>;
}
