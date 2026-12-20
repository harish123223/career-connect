// src/pages/Register/Register.jsx
// Step 1: Fill form → Step 2: Enter OTP → Account created

import { useState, useEffect } from 'react';
import { signInWithGoogle } from '../../config/firebase';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { googleEnabled } from '../../config/network';
import { authAPI } from '../../services/api';
import toast from 'react-hot-toast';
import GoogleLoginButton from '../../components/GoogleLoginButton/GoogleLoginButton';
import { FiUser, FiMail, FiLock, FiBriefcase, FiEye, FiEyeOff, FiPhone, FiShield } from 'react-icons/fi';
import styles from './Register.module.css';

const Register = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  // 'form' | 'otp'
  const [method,setMethod] = useState(null);
  useEffect(() => {
    authAPI.options().then(({data}) => setMethod(data.registration))
      .catch(() => setMethod('unavailable'));
  }, []);
  const [step, setStep] = useState('form');
  const [form, setForm] = useState({
    name: '', email: '', password: '', confirmPassword: '',
    phone: '', role: params.get('role') === 'recruiter' ? 'recruiter' : 'jobseeker', companyName: '',
  });
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [errors, setErrors] = useState({});

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Full name is required';
    if (!form.email) e.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Enter a valid email';
    if (!form.password) e.password = 'Password is required';
    else if (form.password.length < 6) e.password = 'Password must be at least 6 characters';
    if (form.password !== form.confirmPassword) e.confirmPassword = 'Passwords do not match';
    if (form.role === 'recruiter' && !form.companyName.trim()) e.companyName = 'Company name is required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    if (errors[e.target.name]) setErrors({ ...errors, [e.target.name]: '' });
  };

  // Step 1: Send OTP
  const handleSendOTP = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      if (method === 'google') {
        const {idToken} = await signInWithGoogle();
        const {data} = await authAPI.googleAuth({idToken, role:form.role, registration:{
          email:form.email.trim(), name:form.name.trim(), password:form.password,
          phone:form.phone, companyName:form.companyName
        }});
        login(data.user, data.token);
        toast.success('Account created. You can now sign in with your password.');
        navigate(data.user.role === 'recruiter' ? '/recruiter/dashboard' : '/dashboard');
        return;
      }
      await authAPI.sendOTP({
        name: form.name, email: form.email, password: form.password,
        phone: form.phone, role: form.role,
        ...(form.role === 'recruiter' && { companyName: form.companyName }),
      });
      toast.success(`OTP sent to ${form.email}! Check your inbox.`);
      setStep('otp');
    } catch (err) {
      if (['auth/popup-closed-by-user','auth/cancelled-popup-request'].includes(err.code)) return;
      toast.error(err.response?.data?.message || (method === 'google' ? 'Could not verify your Google account. Please allow popups and try again.' : 'Failed to send OTP.'));
    } finally {
      setLoading(false);
    }
  };

  // Handle OTP digit input
  const handleOtpChange = (idx, val) => {
    if (!/^[0-9]?$/.test(val)) return;
    const next = [...otp];
    next[idx] = val;
    setOtp(next);
    if (val && idx < 5) {
      document.getElementById(`otp-${idx + 1}`)?.focus();
    }
  };

  const handleOtpKeyDown = (idx, e) => {
    if (e.key === 'Backspace' && !otp[idx] && idx > 0) {
      document.getElementById(`otp-${idx - 1}`)?.focus();
    }
  };

  const handleOtpPaste = (e) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pasted.length === 6) {
      setOtp(pasted.split(''));
      document.getElementById('otp-5')?.focus();
      e.preventDefault();
    }
  };

  // Step 2: Verify OTP
  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    const code = otp.join('');
    if (code.length !== 6) { toast.error('Enter the 6-digit OTP'); return; }
    setLoading(true);
    try {
      const { data } = await authAPI.verifyOTP({ email: form.email, otp: code });
      login(data.user, data.token);
      toast.success('Email verified! Welcome to CareerConnect 🎉');
      const dashMap = { recruiter: '/recruiter/dashboard', jobseeker: '/dashboard' };
      navigate(dashMap[data.user.role] || '/');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid OTP.');
      setOtp(['', '', '', '', '', '']);
      document.getElementById('otp-0')?.focus();
    } finally {
      setLoading(false);
    }
  };

  const handleResendOTP = async () => {
    setResending(true);
    try {
      await authAPI.resendOTP({ email: form.email });
      toast.success('New OTP sent!');
    } catch {
      toast.error('Failed to resend OTP.');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <div className={styles.logoWrap}>
          <FiBriefcase className={styles.logoIcon} />
          <span>Career<strong>Connect</strong></span>
        </div>

        {step === 'form' ? (
          <>
            <h1 className={styles.title}>Create your account</h1>
            <p className={styles.subtitle}>Choose your role before signing up.</p>

            {/* Role Toggle */}
            <div className={styles.roleToggle}>
              <button type="button" className={`${styles.roleBtn} ${form.role === 'jobseeker' ? styles.roleBtnActive : ''}`} onClick={() => setForm({ ...form, role: 'jobseeker' })}>👤 Job Seeker</button>
              <button type="button" className={`${styles.roleBtn} ${form.role === 'recruiter' ? styles.roleBtnActive : ''}`} onClick={() => setForm({ ...form, role: 'recruiter' })}>🏢 Recruiter</button>
            </div>

            {/* Google Sign Up */}
            <GoogleLoginButton
              role={form.role}
              onSuccess={(userData, token) => {
                login(userData, token);
                const dashMap = { recruiter: '/recruiter/dashboard', jobseeker: '/dashboard' };
                navigate(dashMap[userData.role] || '/');
              }}
            />

            {googleEnabled && <div className={styles.divider}><span>or set an email and password</span></div>}

            {method === 'google' && googleEnabled && <p className={styles.subtitle}>Enter your Google email below. Verify it once with Google, then sign in with your password.</p>}
            {!method ? <p role="status">Checking sign-up options…</p> :
             method === 'unavailable' || (method === 'google' && !googleEnabled) ?
              <p role="alert">Registration is unavailable. Refresh this page to try again.</p> :
            <form onSubmit={handleSendOTP} className={styles.form} noValidate>
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <div className={styles.inputWrap}>
                  <FiUser className={styles.inputIcon} />
                  <input name="name" type="text" className={`form-input ${styles.inputWithIcon} ${errors.name ? styles.inputError : ''}`} placeholder="John Doe" value={form.name} onChange={handleChange} />
                </div>
                {errors.name && <span className="form-error">{errors.name}</span>}
              </div>

              {form.role === 'recruiter' && (
                <div className="form-group">
                  <label className="form-label">Company Name</label>
                  <div className={styles.inputWrap}>
                    <FiBriefcase className={styles.inputIcon} />
                    <input name="companyName" type="text" className={`form-input ${styles.inputWithIcon} ${errors.companyName ? styles.inputError : ''}`} placeholder="Acme Corp" value={form.companyName} onChange={handleChange} />
                  </div>
                  {errors.companyName && <span className="form-error">{errors.companyName}</span>}
                </div>
              )}

              <div className="form-group">
                <label className="form-label">Email Address</label>
                <div className={styles.inputWrap}>
                  <FiMail className={styles.inputIcon} />
                  <input name="email" type="email" className={`form-input ${styles.inputWithIcon} ${errors.email ? styles.inputError : ''}`} placeholder="you@example.com" value={form.email} onChange={handleChange} />
                </div>
                {errors.email && <span className="form-error">{errors.email}</span>}
              </div>

              <div className="form-group">
                <label className="form-label">Phone <span className={styles.optional}>(optional)</span></label>
                <div className={styles.inputWrap}>
                  <FiPhone className={styles.inputIcon} />
                  <input name="phone" type="tel" className={`form-input ${styles.inputWithIcon}`} placeholder="+91 98765 43210" value={form.phone} onChange={handleChange} />
                </div>
              </div>

              <div className={styles.row}>
                <div className="form-group">
                  <label className="form-label">Password</label>
                  <div className={styles.inputWrap}>
                    <FiLock className={styles.inputIcon} />
                    <input name="password" type={showPw ? 'text' : 'password'} className={`form-input ${styles.inputWithIcon} ${styles.inputPr} ${errors.password ? styles.inputError : ''}`} placeholder="Min. 6 characters" value={form.password} onChange={handleChange} />
                    <button type="button" className={styles.eyeBtn} onClick={() => setShowPw(!showPw)}>{showPw ? <FiEyeOff size={15} /> : <FiEye size={15} />}</button>
                  </div>
                  {errors.password && <span className="form-error">{errors.password}</span>}
                </div>
                <div className="form-group">
                  <label className="form-label">Confirm Password</label>
                  <div className={styles.inputWrap}>
                    <FiLock className={styles.inputIcon} />
                    <input name="confirmPassword" type="password" className={`form-input ${styles.inputWithIcon} ${errors.confirmPassword ? styles.inputError : ''}`} placeholder="Repeat password" value={form.confirmPassword} onChange={handleChange} />
                  </div>
                  {errors.confirmPassword && <span className="form-error">{errors.confirmPassword}</span>}
                </div>
              </div>

              <button type="submit" className="btn btn-primary btn-full btn-lg" disabled={loading}>
                {loading ? 'Please wait…' : method === 'google' ? 'Verify with Google and create account' : 'Send verification code'}
              </button>
            </form>}

            <p className={styles.switchText}>Already have an account? <Link to="/login">Sign in</Link></p>
          </>
        ) : (
          /* ── OTP Step ── */
          <div className={styles.otpStep}>
            <div className={styles.otpIcon}><FiShield size={32} /></div>
            <h1 className={styles.title}>Verify your email</h1>
            <p className={styles.subtitle}>
              We sent a 6-digit code to <strong>{form.email}</strong>
            </p>

            <form onSubmit={handleVerifyOTP}>
              <div className={styles.otpBoxes} onPaste={handleOtpPaste}>
                {otp.map((digit, idx) => (
                  <input
                    key={idx}
                    id={`otp-${idx}`}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    className={`${styles.otpInput} ${digit ? styles.otpInputFilled : ''}`}
                    value={digit}
                    onChange={(e) => handleOtpChange(idx, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                    autoFocus={idx === 0}
                  />
                ))}
              </div>

              <button type="submit" className="btn btn-primary btn-full btn-lg" disabled={loading || otp.join('').length !== 6}>
                {loading ? <><span className={styles.btnSpinner} /> Verifying...</> : <><FiShield size={16} /> Verify & Create Account</>}
              </button>
            </form>

            <div className={styles.otpActions}>
              <p>Didn't receive the code?</p>
              <button className={styles.resendBtn} onClick={handleResendOTP} disabled={resending}>
                {resending ? 'Sending...' : 'Resend OTP'}
              </button>
            </div>

            <button className={styles.backBtn} onClick={() => { setStep('form'); setOtp(['', '', '', '', '', '']); }}>
              ← Change email or details
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Register;
