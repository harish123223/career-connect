// src/pages/NotFound/NotFound.jsx
import { Link } from 'react-router-dom';
import styles from './NotFound.module.css';

const NotFound = () => (
  <div className={styles.page}>
    <div className={styles.content}>
      <div className={styles.code}>404</div>
      <h1>Page Not Found</h1>
      <p>The page you're looking for doesn't exist or has been moved.</p>
      <div className={styles.actions}>
        <Link to="/" className="btn btn-primary btn-lg">Go Home</Link>
        <Link to="/jobs" className="btn btn-secondary btn-lg">Browse Jobs</Link>
      </div>
    </div>
  </div>
);

export default NotFound;
