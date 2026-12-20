import {switchDemo} from '../../services/demo';
// src/pages/Login/Login.jsx
import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { googleEnabled } from '../../config/network';
import { authAPI } from '../../services/api';
import toast from 'react-hot-toast';
import GoogleLoginButton from '../../components/GoogleLoginButton/GoogleLoginButton';
import { FiMail, FiLock, FiBriefcase, FiEye, FiEyeOff } from 'react-icons/fi';
import styles from './Login.module.css';

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname;

  const [form, setForm] = useState({ email: '', password: '' });
  const [changeRequired, setChangeRequired] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const validate = () => {
    const e = {};
    if (!form.email) e.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Enter a valid email';
    if (!form.password) e.password = 'Password is required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    if (errors[e.target.name]) setErrors({ ...errors, [e.target.name]: '' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    if (changeRequired && (newPassword.trim().length < 12 || newPassword === form.password || newPassword !== repeat)) {
      return toast.error('Enter a different password of at least 12 characters twice.');
    }
    setLoading(true);
    try {
      const { data } = await authAPI.login({...form, email: form.email.trim(), ...(changeRequired && {newPassword})});
      if (data.requiresPasswordChange) {
        setChangeRequired(true);
        return;
      }
      login(data.user, data.token);
      toast.success(`Welcome back, ${data.user.name.split(' ')[0]}!`);
      const dashboardMap = { admin: '/admin/dashboard', recruiter: '/recruiter/dashboard', jobseeker: '/dashboard' };
      navigate(from || dashboardMap[data.user.role] || '/');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSuccess = (userData, token) => {
    login(userData, token);
    const dashboardMap = { admin: '/admin/dashboard', recruiter: '/recruiter/dashboard', jobseeker: '/dashboard' };
    navigate(from || dashboardMap[userData.role] || '/');
  };

  const loginAs = switchDemo;
  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <div className={styles.logoWrap}>
          <FiBriefcase className={styles.logoIcon} />
          <span>Career<strong>Connect</strong></span>
        </div>

        <h1 className={styles.title}>Welcome back</h1>
        <p className={styles.subtitle}>Sign in to your account to continue</p>

        {/* Google Sign In */}
        <GoogleLoginButton onSuccess={handleGoogleSuccess} />

        {googleEnabled && <div className={styles.divider}><span>or sign in with email</span></div>}

        {/* Demo Buttons */}
        <div className={styles.demoRow}>
          <span>Local demo</span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => loginAs('jobseeker')}>Job Seeker</button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => loginAs('recruiter')}>Recruiter</button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => loginAs('admin')}>Admin</button>
        </div>

        <form onSubmit={handleSubmit} className={styles.form} noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="email">Email address</label>
            <div className={styles.inputWrap}>
              <FiMail className={styles.inputIcon} />
              <input readOnly={changeRequired} id="email" name="email" type="email"
                className={`form-input ${styles.inputWithIcon} ${errors.email ? styles.inputError : ''}`}
                placeholder="you@example.com" value={form.email} onChange={handleChange} autoComplete="email" />
            </div>
            {errors.email && <span className="form-error">{errors.email}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="password">Password</label>
            <div className={styles.inputWrap}>
              <FiLock className={styles.inputIcon} />
              <input readOnly={changeRequired} id="password" name="password" type={showPw ? 'text' : 'password'}
                className={`form-input ${styles.inputWithIcon} ${styles.inputWithIconRight} ${errors.password ? styles.inputError : ''}`}
                placeholder="Enter your password" value={form.password} onChange={handleChange} autoComplete="current-password" />
              <button type="button" className={styles.eyeBtn} onClick={() => setShowPw(!showPw)}>
                {showPw ? <FiEyeOff size={16} /> : <FiEye size={16} />}
              </button>
            </div>
            {errors.password && <span className="form-error">{errors.password}</span>}
          </div>

          {changeRequired && <>
            <p role="status">Choose a private password before opening the admin dashboard. Use at least 12 characters.</p>
            <label className="form-label" htmlFor="new-password">New password</label>
            <input id="new-password" className="form-input" type="password" autoComplete="new-password" value={newPassword} onChange={e=>setNewPassword(e.target.value)} />
            <label className="form-label" htmlFor="repeat-password">Confirm new password</label>
            <input id="repeat-password" className="form-input" type="password" autoComplete="new-password" value={repeat} onChange={e=>setRepeat(e.target.value)} />
          </>}
          <button type="submit" className="btn btn-primary btn-full btn-lg" disabled={loading}>
            {loading ? <><span className={styles.btnSpinner} /> Signing in...</> : changeRequired ? 'Save password and sign in' : 'Sign In'}
          </button>
        </form>

        <p className={styles.switchText}>
          Don't have an account? <Link to="/register">Create one free</Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
