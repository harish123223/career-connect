import { useAuth } from '../../context/AuthContext';
import ResumeLink from '../../components/ResumeLink';
// src/pages/Applications/Applicants.jsx
// Recruiter view of applicants for a specific job

import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { applicationsAPI, jobsAPI } from '../../services/api';
import toast from 'react-hot-toast';
import {
  FiArrowLeft, FiMail, FiPhone, FiDownload,
  FiClock, FiCheck, FiX, FiEye
} from 'react-icons/fi';
import styles from './Applicants.module.css';

const STATUSES = ['Applied', 'Under Review', 'Interview', 'Selected', 'Rejected'];

const STATUS_COLORS = {
  Applied: 'badge-blue', 'Under Review': 'badge-yellow',
  Interview: 'badge-purple', Selected: 'badge-green', Rejected: 'badge-red',
};

const Applicants = () => {
  const { jobId } = useParams();
  const {isAdmin} = useAuth();
  const [error,setError] = useState('');
  const [applications, setApplications] = useState([]);
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [filter, setFilter] = useState('All');
  const [expandedId, setExpandedId] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const {data} = await applicationsAPI.getJobApplications(jobId);
        setApplications(data.applications || []);
        setJob(data.job || (await jobsAPI.getById(jobId)).data.job);
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load applications.');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [jobId]);

  const handleStatusChange = async (applicationId, status) => {
    setUpdatingId(applicationId);
    try {
      await applicationsAPI.updateStatus(applicationId, { status });
      setApplications(prev =>
        prev.map(a => a._id === applicationId ? { ...a, status } : a)
      );
      toast.success(`Status updated to "${status}"`);
    } catch {
      toast.error('Failed to update status');
    } finally {
      setUpdatingId(null);
    }
  };

  const filtered = filter === 'All' ? applications : applications.filter(a => a.status === filter);

  if (loading) return <div className={styles.loading}><div className="spinner" /></div>;

  return (
    <div className={`page-wrapper ${styles.page}`}>
      <div className="container">
        {/* Header */}
        <Link to={isAdmin ? '/admin/dashboard' : '/recruiter/dashboard'} className={styles.backBtn}>
          <FiArrowLeft /> Back to Dashboard
        </Link>

        <div className={styles.pageHeader}>
          <div>
            <h1>Applicants</h1>
            {job && <p>For: <strong>{job.title}</strong> · {job.company} · {job.location}</p>}
          </div>
          <div className={styles.headerStats}>
            <span className="badge badge-blue">{applications.length} total</span>
            <span className="badge badge-green">{applications.filter(a => a.status === 'Selected').length} selected</span>
          </div>
        </div>

        {/* Filter Row */}
        <div className={styles.filterRow}>
          {['All', ...STATUSES].map(s => (
            <button
              key={s}
              className={`${styles.filterBtn} ${filter === s ? styles.filterBtnActive : ''}`}
              onClick={() => setFilter(s)}
            >
              {s}
              <span className={styles.filterCount}>
                {s === 'All' ? applications.length : applications.filter(a => a.status === s).length}
              </span>
            </button>
          ))}
        </div>

        {error ? <p role="alert">{error}</p> : filtered.length === 0 ? (
          <div className="empty-state">
            <div style={{ fontSize: 48, marginBottom: 12 }}>👥</div>
            <h3>No applicants {filter !== 'All' ? `with status "${filter}"` : 'yet'}</h3>
            <p>Applications will appear here once candidates apply</p>
          </div>
        ) : (
          <div className={styles.list}>
            {filtered.map(app => {
              const u = app.userId || {name:'Deleted user'};
              const isExpanded = expandedId === app._id;

              return (
                <div key={app._id} className={styles.card}>
                  {/* Main Row */}
                  <div className={styles.cardMain}>
                    {/* Avatar */}
                    <div className={styles.avatar}>
                      {u?.profileImage
                        ? <img src={u.profileImage} alt={u?.name} />
                        : <span>{(u?.name || 'U')[0].toUpperCase()}</span>
                      }
                    </div>

                    {/* Info */}
                    <div className={styles.info}>
                      <h3>{u?.name || 'Unknown'}</h3>
                      <div className={styles.metaRow}>
                        {u?.email && <span><FiMail size={12} /> {u.email}</span>}
                        {u?.phone && <span><FiPhone size={12} /> {u.phone}</span>}
                        <span><FiClock size={12} /> Applied {new Date(app.appliedDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                      </div>
                      {u?.skills?.length > 0 && (
                        <div className={styles.skillsRow}>
                          {u.skills.slice(0, 4).map(s => (
                            <span key={s} className={styles.skill}>{s}</span>
                          ))}
                          {u.skills.length > 4 && <span className={styles.skill}>+{u.skills.length - 4}</span>}
                        </div>
                      )}
                    </div>

                    {/* Right: Status + Actions */}
                    <div className={styles.actions}>
                      <span className={`badge ${STATUS_COLORS[app.status] || 'badge-gray'}`}>
                        {app.status}
                      </span>

                      {/* Status dropdown */}
                      <select
                        className={styles.statusSelect}
                        value={app.status}
                        onChange={e => handleStatusChange(app._id, e.target.value)}
                        disabled={updatingId === app._id}
                      >
                        {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>

                      {app.resume && (
                        <ResumeLink href={app.resume} className="btn btn-ghost btn-sm" title="View Resume">
                          <FiDownload size={14} /> Resume
                        </ResumeLink>
                      )}

                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={() => setExpandedId(isExpanded ? null : app._id)}
                      >
                        <FiEye size={14} /> {isExpanded ? 'Less' : 'More'}
                      </button>
                    </div>
                  </div>

                  {/* Expanded Details */}
                  {isExpanded && (
                    <div className={styles.expanded}>
                      {app.coverLetter && (
                        <div className={styles.coverLetter}>
                          <h4>Cover Letter</h4>
                          <p>{app.coverLetter}</p>
                        </div>
                      )}

                      {u?.bio && (
                        <div className={styles.bioSection}>
                          <h4>About</h4>
                          <p>{u.bio}</p>
                        </div>
                      )}

                      {u?.education?.length > 0 && (
                        <div className={styles.expSection}>
                          <h4>Education</h4>
                          {u.education.map((e, i) => (
                            <div key={i} className={styles.expItem}>
                              <strong>{e.degree}</strong>
                              <span>{e.institution} · {e.year}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      {u?.experience?.length > 0 && (
                        <div className={styles.expSection}>
                          <h4>Experience</h4>
                          {u.experience.map((e, i) => (
                            <div key={i} className={styles.expItem}>
                              <strong>{e.title}</strong>
                              <span>{e.company} · {e.duration}</span>
                              {e.description && <p>{e.description}</p>}
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Quick Status Buttons */}
                      <div className={styles.quickStatus}>
                        <span>Quick update:</span>
                        <button className="btn btn-sm btn-success" onClick={() => handleStatusChange(app._id, 'Selected')} disabled={app.status === 'Selected'}>
                          <FiCheck /> Select
                        </button>
                        <button className="btn btn-sm btn-danger" onClick={() => handleStatusChange(app._id, 'Rejected')} disabled={app.status === 'Rejected'}>
                          <FiX /> Reject
                        </button>
                        <button className="btn btn-sm btn-ghost" onClick={() => handleStatusChange(app._id, 'Interview')} disabled={app.status === 'Interview'}>
                          📅 Interview
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default Applicants;
