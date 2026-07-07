// src/components/ThemeToggle/ThemeToggle.jsx
import { useState, useRef, useEffect } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { FiSun, FiMoon, FiMonitor, FiChevronDown } from 'react-icons/fi';
import styles from './ThemeToggle.module.css';

const OPTIONS = [
  { value: 'light', label: 'Light', icon: <FiSun size={14} /> },
  { value: 'dark',  label: 'Dark',  icon: <FiMoon size={14} /> },
  { value: 'system',label: 'System',icon: <FiMonitor size={14} /> },
];

const ThemeToggle = () => {
  const { theme, effectiveTheme, changeTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const current = OPTIONS.find(o => o.value === theme) || OPTIONS[2];

  return (
    <div className={styles.wrap} ref={ref}>
      <button
        className={styles.btn}
        onClick={() => setOpen(!open)}
        title="Change theme"
        aria-label="Theme switcher"
      >
        {effectiveTheme === 'dark' ? <FiMoon size={16} /> : <FiSun size={16} />}
        <span className={styles.label}>{current.label}</span>
        <FiChevronDown size={12} className={`${styles.chevron} ${open ? styles.chevronOpen : ''}`} />
      </button>

      {open && (
        <div className={styles.dropdown}>
          {OPTIONS.map(opt => (
            <button
              key={opt.value}
              className={`${styles.option} ${theme === opt.value ? styles.optionActive : ''}`}
              onClick={() => { changeTheme(opt.value); setOpen(false); }}
            >
              <span className={styles.optionIcon}>{opt.icon}</span>
              {opt.label}
              {theme === opt.value && <span className={styles.check}>✓</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default ThemeToggle;
