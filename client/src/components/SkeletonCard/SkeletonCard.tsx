// SkeletonCard.tsx
import styles from "./SkeletonCard.module.css";
const SkeletonCard = () => (
  <div className={styles.card}>
    <div className={`${styles.line} ${styles.lineShort}`} />
    <div className={`${styles.line} ${styles.image}`} />
    <div className={styles.line} />
    <div className={`${styles.line} ${styles.lineShort}`} />
  </div>
);
export default SkeletonCard;
