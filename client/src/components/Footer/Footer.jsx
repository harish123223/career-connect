// src/components/Footer/Footer.jsx
import { Link } from 'react-router-dom';
import { FiBriefcase, FiGithub, FiLinkedin, FiTwitter, FiMail } from 'react-icons/fi';
import styles from './Footer.module.css';

const Footer = () => {
  const year = new Date().getFullYear();

  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.footerInner}`}>
        {/* Brand */}
        <div className={styles.brand}>
          <Link to="/" className={styles.logo}>
            <FiBriefcase /> Career<strong>Connect</strong>
          </Link>
          <p>Find your dream job or hire the best talent. Connecting opportunities with ambition.</p>
          <div className={styles.social}>
            <a href="#" aria-label="LinkedIn"><FiLinkedin /></a>
            <a href="#" aria-label="Twitter"><FiTwitter /></a>
            <a href="#" aria-label="GitHub"><FiGithub /></a>
            <a href="mailto:hello@careerconnect.in" aria-label="Email"><FiMail /></a>
          </div>
        </div>

        {/* Links */}
        <div className={styles.linkGroup}>
          <h4>For Job Seekers</h4>
          <ul>
            <li><Link to="/jobs">Browse Jobs</Link></li>
            <li><Link to="/register">Create Account</Link></li>
            <li><Link to="/dashboard">My Dashboard</Link></li>
            <li><Link to="/applications">My Applications</Link></li>
          </ul>
        </div>

        <div className={styles.linkGroup}>
          <h4>For Recruiters</h4>
          <ul>
            <li><Link to="/register?role=recruiter">Post a Job</Link></li>
            <li><Link to="/recruiter/dashboard">Recruiter Dashboard</Link></li>
            <li><Link to="/recruiter/applicants">View Applicants</Link></li>
          </ul>
        </div>

        <div className={styles.linkGroup}>
          <h4>Company</h4>
          <ul>
            <li><Link to="/about">About Us</Link></li>
            <li><Link to="/contact">Contact</Link></li>
            <li><Link to="/privacy">Privacy Policy</Link></li>
            <li><Link to="/terms">Terms of Use</Link></li>
          </ul>
        </div>
      </div>

      <div className={styles.footerBottom}>
        <div className="container">
          <p>© {year} CareerConnect. Built with ❤️ for job seekers and recruiters.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
