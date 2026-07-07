// src/components/Navbar/Navbar.jsx
import { useState, useEffect, useRef } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { usersAPI } from '../../services/api';
import {
  FiBriefcase, FiBell, FiUser, FiLogOut, FiMenu, FiX,
  FiHome, FiSearch, FiInfo, FiMail, FiChevronDown, FiSettings
} from 'react-icons/fi';
import ThemeToggle from '../ThemeToggle/ThemeToggle';
import { resolveImageUrl } from '../../utils/imageUrl';
import styles from './Navbar.module.css';

const Navbar = () => {
  const { isAuthenticated, user, logout, isJobSeeker, isRecruiter, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);
  const dropdownRef = useRef(null);
  const notifRef = useRef(null);

  // Fetch notification count
  useEffect(() => {
    if (isAuthenticated) {
      usersAPI.getNotifications()
        .then(({ data }) => {
          setNotifications(data.notifications || []);
          setUnreadCount(data.unreadCount || 0);
        })
        .catch(() => {});
    }
  }, [isAuthenticated]);

  // Close dropdowns on outside click
  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setDropdownOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/');
    setDropdownOpen(false);
  };

  const getDashboardLink = () => {
    if (isAdmin) return '/admin/dashboard';
    if (isRecruiter) return '/recruiter/dashboard';
    return '/dashboard';
  };

  const markNotifRead = async () => {
    if (unreadCount > 0) {
      await usersAPI.markNotificationsRead();
      setUnreadCount(0);
    }
    setNotifOpen(!notifOpen);
  };

  return (
    <nav className={styles.navbar}>
      <div className={`container ${styles.navInner}`}>
        {/* Logo */}
        <Link to="/" className={styles.logo}>
          <FiBriefcase className={styles.logoIcon} />
          <span>Career<strong>Connect</strong></span>
        </Link>

        {/* Desktop Nav Links */}
        <ul className={styles.navLinks}>
          <li><NavLink to="/" className={({ isActive }) => isActive ? styles.active : ''} end>Home</NavLink></li>
          <li><NavLink to="/jobs" className={({ isActive }) => isActive ? styles.active : ''}>Jobs</NavLink></li>
          <li><NavLink to="/about" className={({ isActive }) => isActive ? styles.active : ''}>About</NavLink></li>
          <li><NavLink to="/contact" className={({ isActive }) => isActive ? styles.active : ''}>Contact</NavLink></li>
        </ul>

        {/* Right Side */}
        <div className={styles.navRight}>
          <ThemeToggle />
          {isAuthenticated ? (
            <>
              {/* Notifications */}
              <div className={styles.notifWrap} ref={notifRef}>
                <button className={styles.iconBtn} onClick={markNotifRead} aria-label="Notifications">
                  <FiBell size={20} />
                  {unreadCount > 0 && <span className={styles.badge}>{unreadCount}</span>}
                </button>
                {notifOpen && (
                  <div className={styles.notifDropdown}>
                    <div className={styles.notifHeader}>
                      <strong>Notifications</strong>
                    </div>
                    {notifications.length === 0 ? (
                      <p className={styles.notifEmpty}>No notifications yet</p>
                    ) : (
                      <ul className={styles.notifList}>
                        {notifications.slice(0, 5).map((n) => (
                          <li key={n._id} className={`${styles.notifItem} ${!n.isRead ? styles.notifUnread : ''}`}>
                            <p>{n.message}</p>
                            <span>{new Date(n.createdAt).toLocaleDateString()}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                    <Link to="/notifications" className={styles.notifFooter} onClick={() => setNotifOpen(false)}>
                      View all
                    </Link>
                  </div>
                )}
              </div>

              {/* User Dropdown */}
              <div className={styles.userMenu} ref={dropdownRef}>
                <button
                  className={styles.userBtn}
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                >
                  {user?.profileImage ? (
                    <img src={resolveImageUrl(user.profileImage)} alt={user.name} className={styles.avatar} />
                  ) : (
                    <div className={styles.avatarPlaceholder}>
                      {user?.name?.[0]?.toUpperCase()}
                    </div>
                  )}
                  <span className={styles.userName}>{user?.name?.split(' ')[0]}</span>
                  <FiChevronDown size={14} />
                </button>

                {dropdownOpen && (
                  <div className={styles.dropdown}>
                    <div className={styles.dropdownHeader}>
                      <strong>{user?.name}</strong>
                      <span className={styles.roleTag}>{user?.role}</span>
                    </div>
                    <div className={styles.dropdownDivider} />
                    <Link to={getDashboardLink()} className={styles.dropdownItem} onClick={() => setDropdownOpen(false)}>
                      <FiHome size={15} /> Dashboard
                    </Link>
                    <Link to="/profile" className={styles.dropdownItem} onClick={() => setDropdownOpen(false)}>
                      <FiUser size={15} /> Profile
                    </Link>
                    <div className={styles.dropdownDivider} />
                    <button className={`${styles.dropdownItem} ${styles.logoutBtn}`} onClick={handleLogout}>
                      <FiLogOut size={15} /> Logout
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className={styles.authBtns}>
              <Link to="/login" className="btn btn-ghost btn-sm">Login</Link>
              <Link to="/register" className="btn btn-primary btn-sm">Get Started</Link>
            </div>
          )}

          {/* Mobile hamburger */}
          <button
            className={styles.hamburger}
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle menu"
          >
            {mobileOpen ? <FiX size={22} /> : <FiMenu size={22} />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className={styles.mobileMenu}>
          <Link to="/" onClick={() => setMobileOpen(false)}><FiHome /> Home</Link>
          <Link to="/jobs" onClick={() => setMobileOpen(false)}><FiSearch /> Jobs</Link>
          <Link to="/about" onClick={() => setMobileOpen(false)}><FiInfo /> About</Link>
          <Link to="/contact" onClick={() => setMobileOpen(false)}><FiMail /> Contact</Link>
          {isAuthenticated ? (
            <>
              <Link to={getDashboardLink()} onClick={() => setMobileOpen(false)}><FiSettings /> Dashboard</Link>
              <button onClick={() => { handleLogout(); setMobileOpen(false); }}><FiLogOut /> Logout</button>
            </>
          ) : (
            <>
              <Link to="/login" onClick={() => setMobileOpen(false)}>Login</Link>
              <Link to="/register" className="btn btn-primary" onClick={() => setMobileOpen(false)}>Get Started</Link>
            </>
          )}
        </div>
      )}
    </nav>
  );
};

export default Navbar;
