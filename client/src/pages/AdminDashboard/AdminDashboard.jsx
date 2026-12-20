// src/pages/AdminDashboard/AdminDashboard.jsx
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { adminAPI } from '../../services/api';
import toast from 'react-hot-toast';
import {
  FiUsers, FiBriefcase, FiFileText, FiTrendingUp,
  FiTrash2, FiToggleLeft, FiToggleRight, FiSearch
} from 'react-icons/fi';
import styles from './AdminDashboard.module.css';

const AdminDashboard = () => {
  const [tab, setTab] = useState('overview');
  const [data, setData] = useState(null);
  const [users, setUsers] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    adminAPI.getDashboard()
      .then(({ data: d }) => setData(d))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (tab === 'users') {
      adminAPI.getUsers({ search }).then(({ data: d }) => setUsers(d.users || [])).catch(console.error);
    } else if (tab === 'jobs') {
      adminAPI.getJobs({ search }).then(({ data: d }) => setJobs(d.jobs || [])).catch(console.error);
    }
  }, [tab, search]);

  const handleDeleteUser = async (id) => {
    if (!window.confirm('Delete this user and all their data?')) return;
    try {
      await adminAPI.deleteUser(id);
      setUsers(prev => prev.filter(u => u._id !== id));
      if (data) setData(prev => ({ ...prev, analytics: { ...prev.analytics, totalUsers: prev.analytics.totalUsers - 1 } }));
      toast.success('User deleted');
    } catch { toast.error('Failed to delete user'); }
  };

  const handleDeleteJob = async (id) => {
    if (!window.confirm('Delete this job?')) return;
    try {
      await adminAPI.deleteJob(id);
      setJobs(prev => prev.filter(j => j._id !== id));
      toast.success('Job deleted');
    } catch { toast.error('Failed to delete job'); }
  };

  const handleToggleUser = async (id) => {
    try {
      await adminAPI.toggleUserStatus(id);
      setUsers(prev => prev.map(u => u._id === id ? { ...u, isActive: !u.isActive } : u));
      toast.success('User status updated');
    } catch { toast.error('Failed to update user'); }
  };

  if (loading) return <div className={styles.loading}><div className="spinner" /></div>;

  const a = data?.analytics || {};

  const TABS = [
    { id: 'overview', label: 'Overview', icon: <FiTrendingUp /> },
    { id: 'users', label: 'Users', icon: <FiUsers /> },
    { id: 'jobs', label: 'Jobs', icon: <FiBriefcase /> },
  ];

  return (
    <div className={`page-wrapper ${styles.page}`}>
      <div className="container">
        <div className={styles.pageHeader}>
          <div>
            <h1>Admin Dashboard</h1>
            <p>Manage the CareerConnect platform</p>
          </div>
          <span className="badge badge-red" style={{ padding: '6px 14px', fontSize: 13 }}>Admin</span>
        </div>

        {/* Tabs */}
        <div className={styles.tabs}>
          {TABS.map(t => (
            <button
              key={t.id}
              className={`${styles.tab} ${tab === t.id ? styles.tabActive : ''}`}
              onClick={() => { setSearch(''); setTab(t.id); }}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        {/* Overview */}
        {tab === 'overview' && (
          <div className={styles.overview}>
            <div className={styles.statsGrid}>
              {[
                { icon: <FiUsers />, label: 'Total Users', value: a.totalUsers, color: '#2563eb' },
                { icon: <FiUsers />, label: 'Job Seekers', value: a.totalJobSeekers, color: '#06b6d4' },
                { icon: <FiUsers />, label: 'Recruiters', value: a.totalRecruiters, color: '#8b5cf6' },
                { icon: <FiBriefcase />, label: 'Total Jobs', value: a.totalJobs, color: '#f59e0b' },
                { icon: <FiBriefcase />, label: 'Active Jobs', value: a.activeJobs, color: '#10b981' },
                { icon: <FiFileText />, label: 'Applications', value: a.totalApplications, color: '#ef4444' },
              ].map(s => (
                <div key={s.label} className={styles.statCard}>
                  <div className={styles.statIcon} style={{ background: `${s.color}18`, color: s.color }}>{s.icon}</div>
                  <div>
                    <div className={styles.statValue}>{s.value || 0}</div>
                    <div className={styles.statLabel}>{s.label}</div>
                  </div>
                </div>
              ))}
            </div>

            <div className={styles.tables}>
              {/* Recent Users */}
              <div className={styles.tableCard}>
                <div className={styles.tableHeader}>
                  <h3>Recent Users</h3>
                  <button className={styles.viewAllBtn} onClick={() => setTab('users')}>View all →</button>
                </div>
                <table className={styles.table}>
                  <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th></tr></thead>
                  <tbody>
                    {data?.recentUsers?.map(u => (
                      <tr key={u._id}>
                        <td>{u.name}</td>
                        <td className={styles.muted}>{u.email}</td>
                        <td><span className={`badge badge-blue`}>{u.role}</span></td>
                        <td><span className={`badge ${u.isActive ? 'badge-green' : 'badge-gray'}`}>{u.isActive ? 'Active' : 'Inactive'}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Recent Jobs */}
              <div className={styles.tableCard}>
                <div className={styles.tableHeader}>
                  <h3>Recent Jobs</h3>
                  <button className={styles.viewAllBtn} onClick={() => setTab('jobs')}>View all →</button>
                </div>
                <table className={styles.table}>
                  <thead><tr><th>Title</th><th>Company</th><th>Category</th></tr></thead>
                  <tbody>
                    {data?.recentJobs?.map(j => (
                      <tr key={j._id}>
                        <td><Link to={`/jobs/${j._id}`} className={styles.jobLink}>{j.title}</Link></td>
                        <td className={styles.muted}>{j.company}</td>
                        <td><span className="badge badge-blue">{j.category}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Applications by Status */}
            {data?.applicationsByStatus?.length > 0 && (
              <div className={styles.tableCard} style={{ marginTop: 20 }}>
                <div className={styles.tableHeader}><h3>Applications by Status</h3></div>
                <div className={styles.statusBars}>
                  {data.applicationsByStatus.map(({ _id, count }) => (
                    <div key={_id} className={styles.statusBar}>
                      <span className={`badge status-${_id.replace(' ', '-')}`}>{_id}</span>
                      <div className={styles.barTrack}>
                        <div className={styles.barFill} style={{
                          width: `${Math.min((count / (a.totalApplications || 1)) * 100, 100)}%`
                        }} />
                      </div>
                      <span className={styles.barCount}>{count}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Users Tab */}
        {tab === 'users' && (
          <div className={styles.tabContent}>
            <div className={styles.searchBar}>
              <FiSearch />
              <input
                placeholder="Search by name or email..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
            <div className={styles.tableCard}>
              <table className={styles.table}>
                <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Joined</th><th>Actions</th></tr></thead>
                <tbody>
                  {users.map(u => (
                    <tr key={u._id}>
                      <td><strong>{u.name}</strong></td>
                      <td className={styles.muted}>{u.email}</td>
                      <td><span className={`badge ${u.role === 'recruiter' ? 'badge-purple' : 'badge-blue'}`}>{u.role}</span></td>
                      <td><span className={`badge ${u.isActive ? 'badge-green' : 'badge-gray'}`}>{u.isActive ? 'Active' : 'Inactive'}</span></td>
                      <td className={styles.muted}>{new Date(u.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                      <td>
                        {u.role === 'admin' || u.sampleOwner ? 'Protected' : <div className={styles.actionBtns}>
                          <button className={styles.actionBtn} onClick={() => handleToggleUser(u._id)} title={u.isActive ? 'Deactivate' : 'Activate'}>
                            {u.isActive ? <FiToggleRight size={15} color="var(--success)" /> : <FiToggleLeft size={15} />}
                          </button>
                          <button className={`${styles.actionBtn} ${styles.deleteBtn}`} onClick={() => handleDeleteUser(u._id)} title="Delete">
                            <FiTrash2 size={14} />
                          </button>
                        </div>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Jobs Tab */}
        {tab === 'jobs' && (
          <div className={styles.tabContent}>
            <div className={styles.searchBar}>
              <FiSearch />
              <input placeholder="Search jobs..." value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <div className={styles.tableCard}>
              <table className={styles.table}>
                <thead><tr><th>Job Title</th><th>Company</th><th>Posted By</th><th>Category</th><th>Status</th><th>Posted</th><th>Applicants</th><th>Delete</th></tr></thead>
                <tbody>
                  {jobs.map(j => (
                    <tr key={j._id}>
                      <td>
                        <Link to={`/jobs/${j._id}`} className={styles.jobLink}>{j.title}</Link>
                      </td>
                      <td className={styles.muted}>{j.company}</td>
                      <td className={styles.muted}>{j.createdBy?.name || '—'}</td>
                      <td><span className="badge badge-blue">{j.category}</span></td>
                      <td><span className={`badge ${j.isActive ? 'badge-green' : 'badge-gray'}`}>{j.isActive ? 'Active' : 'Inactive'}</span></td>
                      <td className={styles.muted}>{new Date(j.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</td>
                      <td>
                        <Link className={styles.jobLink} to={`/admin/applicants/${j._id}`}>Review ({j.applicationCount || 0})</Link>
                      </td>
                      <td>
                        <button title="Delete job" className={`${styles.actionBtn} ${styles.deleteBtn}`} onClick={() => handleDeleteJob(j._id)}>
                          <FiTrash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
