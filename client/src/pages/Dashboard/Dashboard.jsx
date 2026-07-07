// src/pages/Dashboard/Dashboard.jsx
// Job Seeker Dashboard

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { applicationsAPI, jobsAPI } from '../../services/api';
import {
  FiBriefcase, FiFileText, FiClock, FiCheck, FiTrendingUp,
  FiSearch, FiUser, FiArrowRight, FiMapPin
} from 'react-icons/fi';
import styles from './Dashboard.module.css';

const STATUS_COLORS = {
  Applied: 'badge-blue',
  'Under Review': 'badge-yellow',
  Interview: 'badge-purple',
  Selected: 'badge-green',
  Rejected: 'badge-red',
};

const Dashboard = () => {
  const { user } = useAuth();
  const [applications, setApplications] = useState([]);
  const [recentJobs, setRecentJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [appsRes, jobsRes] = await Promise.all([
          applicationsAPI.getMyApplications(),
          jobsAPI.getAll({ limit: 4, sortBy: 'newest' }),
        ]);
        setApplications(appsRes.data.applications || []);
        setRecentJobs(jobsRes.data.jobs || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const stats = {
    total: applications.length,
    underReview: applications.filter(a => a.status === 'Under Review').length,
    interview: applications.filter(a => a.status === 'Interview').length,
    selected: applications.filter(a => a.status === 'Selected').length,
  };

  const profileComplete = () => {
    let score = 0;
    if (user?.name) score += 20;
    if (user?.phone) score += 10;
    if (user?.bio) score += 15;
    if (user?.skills?.length > 0) score += 20;
    if (user?.resume) score += 25;
    if (user?.education?.length > 0) score += 10;
    return score;
  };

  const completion = profileComplete();

  if (loading) {
    return (
      <div className={styles.loadingPage}>
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div className={`page-wrapper ${styles.page}`}>
      <div className="container">
        {/* Welcome Header */}
        <div className={styles.welcomeHeader}>
          <div>
            <h1>Welcome back, {user?.name?.split(' ')[0]}! 👋</h1>
            <p>Here's an overview of your job search activity</p>
          </div>
          <Link to="/jobs" className="btn btn-primary">
            <FiSearch /> Find Jobs
          </Link>
        </div>

        {/* Profile Completion Banner */}
        {completion < 100 && (
          <div className={styles.completionBanner}>
            <div className={styles.completionInfo}>
              <FiUser size={20} />
              <div>
                <strong>Complete your profile to stand out</strong>
                <p>Recruiters prefer complete profiles — yours is {completion}% done</p>
              </div>
            </div>
            <div className={styles.completionRight}>
              <div className={styles.progressBar}>
                <div className={styles.progressFill} style={{ width: `${completion}%` }} />
              </div>
              <Link to="/profile" className="btn btn-secondary btn-sm">Complete Profile</Link>
            </div>
          </div>
        )}

        {/* Stats Grid */}
        <div className={styles.statsGrid}>
          {[
            { icon: <FiBriefcase />, value: stats.total, label: 'Total Applied', color: '#2563eb' },
            { icon: <FiClock />, value: stats.underReview, label: 'Under Review', color: '#f59e0b' },
            { icon: <FiTrendingUp />, value: stats.interview, label: 'Interviews', color: '#8b5cf6' },
            { icon: <FiCheck />, value: stats.selected, label: 'Selected', color: '#10b981' },
          ].map((s) => (
            <div key={s.label} className={styles.statCard}>
              <div className={styles.statIcon} style={{ background: `${s.color}18`, color: s.color }}>
                {s.icon}
              </div>
              <div>
                <div className={styles.statValue}>{s.value}</div>
                <div className={styles.statLabel}>{s.label}</div>
              </div>
            </div>
          ))}
        </div>

        <div className={styles.gridLayout}>
          {/* Recent Applications */}
          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <h2>Recent Applications</h2>
              <Link to="/applications" className={styles.viewAll}>View all <FiArrowRight size={14} /></Link>
            </div>

            {applications.length === 0 ? (
              <div className="empty-state" style={{ padding: '40px 20px' }}>
                <div style={{ fontSize: 40, marginBottom: 8 }}>📋</div>
                <h3>No applications yet</h3>
                <p>Start applying to jobs to see them here</p>
                <Link to="/jobs" className="btn btn-primary" style={{ marginTop: 12 }}>Browse Jobs</Link>
              </div>
            ) : (
              <ul className={styles.appList}>
                {applications.slice(0, 5).map((app) => (
                  <li key={app._id} className={styles.appItem}>
                    <div className={styles.appLogo}>
                      {(app.jobId?.company || 'C')[0].toUpperCase()}
                    </div>
                    <div className={styles.appInfo}>
                      <strong>{app.jobId?.title || 'Job Deleted'}</strong>
                      <span>{app.jobId?.company} · {app.jobId?.location}</span>
                      <span className={styles.appDate}>
                        Applied {new Date(app.appliedDate).toLocaleDateString('en-IN')}
                      </span>
                    </div>
                    <span className={`badge ${STATUS_COLORS[app.status] || 'badge-gray'}`}>
                      {app.status}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Right Column */}
          <div className={styles.rightCol}>
            {/* Quick Links */}
            <div className={styles.card}>
              <h2 style={{ marginBottom: 14, fontSize: 16 }}>Quick Actions</h2>
              <div className={styles.quickLinks}>
                <Link to="/jobs" className={styles.quickLink}>
                  <FiSearch /> Browse Jobs
                </Link>
                <Link to="/resume-analyzer" className={styles.quickLink}>
                  <FiTrendingUp /> AI Resume Analyzer
                </Link>
                <Link to="/profile" className={styles.quickLink}>
                  <FiUser /> Edit Profile
                </Link>
                <Link to="/applications" className={styles.quickLink}>
                  <FiFileText /> My Applications
                </Link>
              </div>
            </div>

            {/* Recent Jobs */}
            <div className={styles.card}>
              <div className={styles.cardHeader}>
                <h2>New Jobs For You</h2>
                <Link to="/jobs" className={styles.viewAll}>See all <FiArrowRight size={14} /></Link>
              </div>
              <ul className={styles.jobList}>
                {recentJobs.map((job) => (
                  <li key={job._id}>
                    <Link to={`/jobs/${job._id}`} className={styles.jobItem}>
                      <div className={styles.jobItemLogo}>
                        {(job.company || 'C')[0].toUpperCase()}
                      </div>
                      <div className={styles.jobItemInfo}>
                        <strong>{job.title}</strong>
                        <span>{job.company}</span>
                        <span className={styles.jobMeta}>
                          <FiMapPin size={11} /> {job.location} · {job.jobType}
                        </span>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
