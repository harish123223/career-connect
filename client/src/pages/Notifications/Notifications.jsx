// src/pages/Notifications/Notifications.jsx
import { useState, useEffect } from 'react';
import { usersAPI } from '../../services/api';
import { FiBell, FiCheck, FiInfo, FiStar, FiAlertCircle } from 'react-icons/fi';
import styles from './Notifications.module.css';

const TYPE_ICONS = {
  application: <FiStar size={15} />,
  status: <FiAlertCircle size={15} />,
  job: <FiBell size={15} />,
  system: <FiInfo size={15} />,
};
const TYPE_COLORS = {
  application: '#2563eb',
  status: '#8b5cf6',
  job: '#f59e0b',
  system: '#64748b',
};

const Notifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAndMarkRead = async () => {
      try {
        const { data } = await usersAPI.getNotifications();
        setNotifications(data.notifications || []);
        // Mark all as read when page is opened
        if (data.unreadCount > 0) {
          await usersAPI.markNotificationsRead();
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchAndMarkRead();
  }, []);

  if (loading) return <div className={styles.loading}><div className="spinner" /></div>;

  return (
    <div className={`page-wrapper ${styles.page}`}>
      <div className="container-sm">
        <div className={styles.header}>
          <FiBell size={22} />
          <h1>Notifications</h1>
        </div>

        {notifications.length === 0 ? (
          <div className={`empty-state ${styles.empty}`}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>🔔</div>
            <h3>No notifications yet</h3>
            <p>You'll see application updates and alerts here</p>
          </div>
        ) : (
          <div className={styles.list}>
            {notifications.map((n) => (
              <div key={n._id} className={`${styles.item} ${!n.isRead ? styles.unread : ''}`}>
                <div
                  className={styles.icon}
                  style={{ background: `${TYPE_COLORS[n.type] || '#64748b'}18`, color: TYPE_COLORS[n.type] || '#64748b' }}
                >
                  {TYPE_ICONS[n.type] || <FiInfo size={15} />}
                </div>
                <div className={styles.content}>
                  <p>{n.message}</p>
                  <span>{new Date(n.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                </div>
                {!n.isRead && <div className={styles.dot} />}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Notifications;
