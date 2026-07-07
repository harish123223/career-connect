// src/components/JobCard/JobCard.jsx
import { Link } from 'react-router-dom';
import { FiMapPin, FiClock, FiDollarSign, FiBriefcase, FiBookmark } from 'react-icons/fi';
import styles from './JobCard.module.css';

// Format salary display
const formatSalary = (salary) => {
  if (!salary) return null;
  if (salary.display) return salary.display;
  if (salary.min && salary.max) {
    const fmt = (n) => n >= 100000 ? `₹${(n / 100000).toFixed(1)}L` : `₹${n.toLocaleString()}`;
    return `${fmt(salary.min)} - ${fmt(salary.max)}`;
  }
  return null;
};

// How long ago
const timeAgo = (date) => {
  const diff = Math.floor((Date.now() - new Date(date)) / 86400000);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  if (diff < 7) return `${diff}d ago`;
  if (diff < 30) return `${Math.floor(diff / 7)}w ago`;
  return `${Math.floor(diff / 30)}mo ago`;
};

const CATEGORY_COLORS = {
  Technology: 'badge-blue',
  Marketing: 'badge-purple',
  Finance: 'badge-green',
  Healthcare: 'badge-cyan',
  Education: 'badge-yellow',
  Design: 'badge-purple',
  Engineering: 'badge-blue',
  default: 'badge-gray',
};

const JobCard = ({ job, compact = false }) => {
  if (!job) return null;

  const salaryStr = formatSalary(job.salary);
  const categoryColor = CATEGORY_COLORS[job.category] || CATEGORY_COLORS.default;

  return (
    <Link to={`/jobs/${job._id}`} className={`${styles.card} ${compact ? styles.compact : ''}`}>
      {/* Header */}
      <div className={styles.cardHeader}>
        <div className={styles.companyLogo}>
          {job.createdBy?.profileImage ? (
            <img src={job.createdBy.profileImage} alt={job.company} />
          ) : (
            <span>{(job.company || 'C')[0].toUpperCase()}</span>
          )}
        </div>
        <div className={styles.companyInfo}>
          <h3 className={styles.jobTitle}>{job.title}</h3>
          <p className={styles.company}>{job.company}</p>
        </div>
        <button
          className={styles.bookmark}
          onClick={(e) => { e.preventDefault(); }}
          aria-label="Save job"
        >
          <FiBookmark size={16} />
        </button>
      </div>

      {/* Badges */}
      <div className={styles.badges}>
        <span className={`badge ${categoryColor}`}>{job.category}</span>
        <span className="badge badge-gray">{job.jobType}</span>
        <span className="badge badge-gray">{job.experience}</span>
      </div>

      {/* Meta info */}
      <div className={styles.meta}>
        <span><FiMapPin size={13} /> {job.location}</span>
        {salaryStr && <span><FiDollarSign size={13} /> {salaryStr}</span>}
        <span><FiClock size={13} /> {timeAgo(job.createdAt)}</span>
      </div>

      {/* Skills (show first 3) */}
      {!compact && job.skills?.length > 0 && (
        <div className={styles.skills}>
          {job.skills.slice(0, 3).map((skill) => (
            <span key={skill} className={styles.skill}>{skill}</span>
          ))}
          {job.skills.length > 3 && (
            <span className={styles.skill}>+{job.skills.length - 3}</span>
          )}
        </div>
      )}

      {/* Footer */}
      <div className={styles.cardFooter}>
        <span className={styles.openings}>
          <FiBriefcase size={13} /> {job.openings || 1} opening{job.openings !== 1 ? 's' : ''}
        </span>
        <span className={styles.applyBtn}>View Details →</span>
      </div>
    </Link>
  );
};

export default JobCard;
