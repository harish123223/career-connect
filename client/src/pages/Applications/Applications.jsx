import ResumeLink from '../../components/ResumeLink';
// src/pages/Applications/Applications.jsx
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { applicationsAPI } from '../../services/api';
import { FiMapPin, FiBriefcase, FiCalendar, FiExternalLink, FiClock } from 'react-icons/fi';
import styles from './Applications.module.css';

const STATUS_COLORS = {
  Applied: 'status-Applied',
  'Under Review': 'status-Under-Review',
  Interview: 'status-Interview',
  Selected: 'status-Selected',
  Rejected: 'status-Rejected',
};

const STATUS_STEPS = ['Applied', 'Under Review', 'Interview', 'Selected'];

const Applications = () => {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('All');

  useEffect(() => {
    applicationsAPI.getMyApplications()
      .then(({ data }) => setApplications(data.applications || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const STATUSES = ['All', 'Applied', 'Under Review', 'Interview', 'Selected', 'Rejected'];
  const filtered = filter === 'All' ? applications : applications.filter(a => a.status === filter);

  const getStepIndex = (status) => STATUS_STEPS.indexOf(status);

  if (loading) {
    return <div className={styles.loading}><div className="spinner" /></div>;
  }

  return (
    <div className={`page-wrapper ${styles.page}`}>
      <div className="container">
        <div className={styles.pageHeader}>
          <div>
            <h1>My Applications</h1>
            <p>{applications.length} application{applications.length !== 1 ? 's' : ''} total</p>
          </div>
          <Link to="/jobs" className="btn btn-primary">Browse More Jobs</Link>
        </div>

        {/* Status Filter */}
        <div className={styles.filterRow}>
          {STATUSES.map(s => (
            <button
              key={s}
              className={`${styles.filterBtn} ${filter === s ? styles.filterBtnActive : ''}`}
              onClick={() => setFilter(s)}
            >
              {s}
              {s !== 'All' && (
                <span className={styles.filterCount}>
                  {applications.filter(a => a.status === s).length}
                </span>
              )}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state">
            <div style={{ fontSize: 48, marginBottom: 12 }}>📋</div>
            <h3>{filter === 'All' ? 'No applications yet' : `No ${filter} applications`}</h3>
            <p>
              {filter === 'All'
                ? 'Start applying to jobs — they will appear here'
                : 'Try a different status filter'}
            </p>
            {filter === 'All' && (
              <Link to="/jobs" className="btn btn-primary" style={{ marginTop: 16 }}>Browse Jobs</Link>
            )}
          </div>
        ) : (
          <div className={styles.list}>
            {filtered.map((app) => {
              const stepIdx = getStepIndex(app.status);
              const isRejected = app.status === 'Rejected';

              return (
                <div key={app._id} className={styles.card}>
                  {/* Card Header */}
                  <div className={styles.cardTop}>
                    <div className={styles.companyLogo}>
                      {(app.jobId?.company || 'C')[0].toUpperCase()}
                    </div>
                    <div className={styles.jobInfo}>
                      <h3>
                        {app.jobId?.title || 'Job no longer available'}
                        {app.jobId && (
                          <Link to={`/jobs/${app.jobId._id}`} className={styles.extLink}>
                            <FiExternalLink size={13} />
                          </Link>
                        )}
                      </h3>
                      <p>{app.jobId?.company} · {app.jobId?.location}</p>
                    </div>
                    <span className={`badge ${STATUS_COLORS[app.status] || 'badge-gray'}`}>
                      {app.status}
                    </span>
                  </div>

                  {/* Meta Row */}
                  <div className={styles.meta}>
                    {app.jobId?.jobType && <span><FiBriefcase size={12} /> {app.jobId.jobType}</span>}
                    {app.jobId?.location && <span><FiMapPin size={12} /> {app.jobId.location}</span>}
                    <span><FiCalendar size={12} /> Applied {new Date(app.appliedDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                    <span><FiClock size={12} /> Updated {new Date(app.statusUpdatedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
                  </div>

                  {/* Progress Tracker */}
                  {!isRejected && (
                    <div className={styles.progressTracker}>
                      {STATUS_STEPS.map((step, i) => (
                        <div key={step} className={styles.progressStep}>
                          <div className={`${styles.stepDot} ${i <= stepIdx ? styles.stepDotActive : ''} ${i === stepIdx ? styles.stepDotCurrent : ''}`}>
                            {i < stepIdx ? '✓' : i + 1}
                          </div>
                          <span className={`${styles.stepLabel} ${i <= stepIdx ? styles.stepLabelActive : ''}`}>{step}</span>
                          {i < STATUS_STEPS.length - 1 && (
                            <div className={`${styles.stepLine} ${i < stepIdx ? styles.stepLineActive : ''}`} />
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {isRejected && (
                    <div className={styles.rejectedNote}>
                      😔 This application was not selected. Don't give up — keep applying!
                    </div>
                  )}

                  {app.status === 'Selected' && (
                    <div className={styles.selectedNote}>
                      🎉 Congratulations! You've been selected. The recruiter will contact you soon.
                    </div>
                  )}

                  {app.status === 'Interview' && (
                    <div className={styles.interviewNote}>
                      📅 You've been shortlisted for an interview. Check your email for details.
                    </div>
                  )}

                  {/* Resume link */}
                  <div className={styles.cardFooter}>
                    {app.resume && (
                      <ResumeLink href={app.resume} className={styles.resumeLink}>
                        📄 View Submitted Resume
                      </ResumeLink>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default Applications;
