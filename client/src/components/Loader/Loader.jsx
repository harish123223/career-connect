// src/components/Loader/Loader.jsx
import styles from './Loader.module.css';

const Loader = ({ fullPage = false, size = 'md', text = '' }) => {
  if (fullPage) {
    return (
      <div className={styles.fullPage}>
        <div className={styles.spinnerLg} />
        {text && <p className={styles.text}>{text}</p>}
      </div>
    );
  }

  return (
    <div className={styles.inline}>
      <div className={size === 'sm' ? styles.spinnerSm : styles.spinner} />
      {text && <span className={styles.text}>{text}</span>}
    </div>
  );
};

export default Loader;
