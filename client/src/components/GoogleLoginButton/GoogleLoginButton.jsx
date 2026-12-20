// src/components/GoogleLoginButton/GoogleLoginButton.jsx
// UI is IDENTICAL to before — only the auth mechanism changed to Firebase

import { useState } from 'react';
import { signInWithGoogle } from '../../config/firebase';
import { authAPI } from '../../services/api';
import toast from 'react-hot-toast';
import styles from './GoogleLoginButton.module.css';

const isConfigured = !!(
  import.meta.env.VITE_FIREBASE_API_KEY &&
  import.meta.env.VITE_FIREBASE_PROJECT_ID
);

const GoogleLoginButton = ({ onSuccess, role = 'jobseeker' }) => {
  const [loading, setLoading] = useState(false);

  if (!isConfigured || !import.meta.env.VITE_FIREBASE_AUTH_DOMAIN) return null;
  const handleGoogleClick = async () => {
    if (!isConfigured) {
      toast.error('Firebase is not configured. Add VITE_FIREBASE_* keys to client/.env');
      return;
    }

    setLoading(true);
    try {
      // Step 1 — Firebase popup: get Google-signed ID token
      const { idToken } = await signInWithGoogle();

      // Step 2 — Send ID token to our backend for verification + JWT issuance
      const { data } = await authAPI.googleAuth({ idToken, role });

      toast.success(data.isNewUser ? 'Account created with Google!' : 'Signed in with Google!');
      onSuccess(data.user, data.token);
    } catch (err) {
      // Firebase popup closed by user — silent
      if (err.code === 'auth/popup-closed-by-user' || err.code === 'auth/cancelled-popup-request') return;

      const msg = err.response?.data?.message || (err.code === 'auth/popup-blocked'
        ? 'Allow popups for this site to use Google sign-in.'
        : 'Could not sign in with Google. Please try again.');
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.wrap}>
      <button
        type="button"
        className={styles.googleBtn}
        onClick={handleGoogleClick}
        disabled={loading}
      >
        {loading ? (
          <span className={styles.spinner} />
        ) : (
          <img
            src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
            alt="Google"
            width={20}
            height={20}
          />
        )}
        <span>{loading ? 'Signing in...' : 'Continue with Google'}</span>
        {!isConfigured && (
          <span className={styles.configNote}>(Firebase not configured)</span>
        )}
      </button>
    </div>
  );
};

export default GoogleLoginButton;
