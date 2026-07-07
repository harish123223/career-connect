// src/pages/RecruiterDashboard/RecruiterDashboard.jsx
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { jobsAPI, applicationsAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import {
  FiBriefcase, FiUsers, FiPlus, FiEdit2, FiTrash2,
  FiEye, FiToggleLeft, FiToggleRight, FiArrowRight
} from 'react-icons/fi';
import styles from './RecruiterDashboard.module.css';

const RecruiterDashboard = () => {
  const { user } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    jobsAPI.getMyJobs()
      .then(({ data }) => setJobs(data.jobs || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleDelete = async (jobId) => {
    if (!window.confirm('Are you sure you want to delete this job? All applications will also be removed.')) return;
    setDeletingId(jobId);
    try {
      await jobsAPI.delete(jobId);
      setJobs(prev => prev.filter(j => j._id !== jobId));
      toast.success('Job deleted successfully');
    } catch {
      toast.error('Failed to delete job');
    } finally {
      setDeletingId(null);
    }
  };

  const handleToggle = async (job) => {
    try {
      await jobsAPI.update(job._id, { isActive: !job.isActive });
      setJobs(prev => prev.map(j => j._id === job._id ? { ...j, isActive: !j.isActive } : j));
      toast.success(`Job ${!job.isActive ? 'activated' : 'deactivated'}`);
    } catch {
      toast.error('Failed to update job');
    }
  };

  const stats = {
    total: jobs.length,
    active: jobs.filter(j => j.isActive).length,
    totalApplicants: jobs.reduce((sum, j) => sum + (j.applicationCount || 0), 0),
  };

  if (loading) {
    return <div className={styles.loading}><div className="spinner" /></div>;
  }

  return (
    <div className={`page-wrapper ${styles.page}`}>
      <div className="container">
        {/* Header */}
        <div className={styles.pageHeader}>
          <div>
            <h1>Recruiter Dashboard</h1>
            <p>Welcome back, {user?.name} · {user?.companyName || 'Your Company'}</p>
          </div>
          <Link to="/recruiter/post-job" className="btn btn-primary btn-lg">
            <FiPlus /> Post a Job
          </Link>
        </div>

        {/* Stats */}
        <div className={styles.statsGrid}>
          {[
            { icon: <FiBriefcase />, label: 'Total Jobs', value: stats.total, color: '#2563eb' },
            { icon: <FiToggleRight />, label: 'Active Jobs', value: stats.active, color: '#10b981' },
            { icon: <FiUsers />, label: 'Total Applicants', value: stats.totalApplicants, color: '#8b5cf6' },
          ].map(s => (
            <div key={s.label} className={styles.statCard}>
              <div className={styles.statIcon} style={{ background: `${s.color}18`, color: s.color }}>{s.icon}</div>
              <div>
                <div className={styles.statValue}>{s.value}</div>
                <div className={styles.statLabel}>{s.label}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Jobs Table */}
        <div className={styles.tableCard}>
          <div className={styles.tableHeader}>
            <h2>Your Job Postings</h2>
            <Link to="/recruiter/post-job" className="btn btn-secondary btn-sm">
              <FiPlus /> New Job
            </Link>
          </div>

          {jobs.length === 0 ? (
            <div className="empty-state">
              <div style={{ fontSize: 48, marginBottom: 12 }}>📝</div>
              <h3>No jobs posted yet</h3>
              <p>Post your first job and start receiving applications</p>
              <Link to="/recruiter/post-job" className="btn btn-primary" style={{ marginTop: 16 }}>
                Post a Job
              </Link>
            </div>
          ) : (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Job Title</th>
                    <th>Location</th>
                    <th>Type</th>
                    <th>Applicants</th>
                    <th>Status</th>
                    <th>Posted</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {jobs.map(job => (
                    <tr key={job._id}>
                      <td>
                        <div className={styles.jobCell}>
                          <strong>{job.title}</strong>
                          <span>{job.category}</span>
                        </div>
                      </td>
                      <td className={styles.muted}>{job.location}</td>
                      <td><span className="badge badge-gray">{job.jobType}</span></td>
                      <td>
                        <Link to={`/recruiter/applicants/${job._id}`} className={styles.appCount}>
                          <FiUsers size={13} /> {job.applicationCount || 0}
                        </Link>
                      </td>
                      <td>
                        <span className={`badge ${job.isActive ? 'badge-green' : 'badge-gray'}`}>
                          {job.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className={styles.muted}>
                        {new Date(job.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                      </td>
                      <td>
                        <div className={styles.actions}>
                          <Link to={`/jobs/${job._id}`} className={styles.actionBtn} title="View">
                            <FiEye size={15} />
                          </Link>
                          <Link to={`/recruiter/edit-job/${job._id}`} className={styles.actionBtn} title="Edit">
                            <FiEdit2 size={15} />
                          </Link>
                          <button
                            className={styles.actionBtn}
                            onClick={() => handleToggle(job)}
                            title={job.isActive ? 'Deactivate' : 'Activate'}
                          >
                            {job.isActive ? <FiToggleRight size={15} color="var(--success)" /> : <FiToggleLeft size={15} />}
                          </button>
                          <button
                            className={`${styles.actionBtn} ${styles.deleteBtn}`}
                            onClick={() => handleDelete(job._id)}
                            disabled={deletingId === job._id}
                            title="Delete"
                          >
                            <FiTrash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Quick links */}
        <div className={styles.quickRow}>
          <Link to="/recruiter/post-job" className={styles.quickCard}>
            <FiPlus size={20} />
            <span>Post New Job</span>
          </Link>
          <Link to="/profile" className={styles.quickCard}>
            <FiBriefcase size={20} />
            <span>Company Profile</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default RecruiterDashboard;
