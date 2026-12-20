// src/context/AuthContext.jsx
// Global authentication state using React Context API

import { createContext, useContext, useReducer, useEffect, useCallback } from 'react';
import {demoRole,demoUser,switchDemo} from '../services/demo';
import { authAPI } from '../services/api';

// ─── Initial State ─────────────────────────────────────────────────────────
const initialState = {
  user: demoUser?.isActive ? demoUser : null,
  token: null,
  isAuthenticated: !!demoUser?.isActive,
  isLoading: !demoRole, // True while checking stored token
};

// ─── Reducer ───────────────────────────────────────────────────────────────
const authReducer = (state, action) => {
  switch (action.type) {
    case 'SET_USER':
      return {
        ...state,
        user: action.payload.user,
        token: action.payload.token,
        isAuthenticated: true,
        isLoading: false,
      };
    case 'UPDATE_USER':
      return { ...state, user: { ...state.user, ...action.payload } };
    case 'LOGOUT':
      return { ...initialState, isLoading: false };
    case 'STOP_LOADING':
      return { ...state, isLoading: false };
    default:
      return state;
  }
};

// ─── Context ───────────────────────────────────────────────────────────────
const AuthContext = createContext(null);

// ─── Provider ──────────────────────────────────────────────────────────────
export const AuthProvider = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, initialState);

  // On mount: check if there's a stored token and validate it
  useEffect(() => {
    const initAuth = async () => {
      const token = localStorage.getItem('cc_token');
      const storedUser = localStorage.getItem('cc_user');

      if (token && storedUser) {
        try {
          // Validate token by fetching current profile
          const { data } = await authAPI.getProfile();
          dispatch({
            type: 'SET_USER',
            payload: { user: data.user, token },
          });
        } catch {
          // The API interceptor clears expired sessions on 401.
          dispatch({ type: 'STOP_LOADING' });
        }
      } else {
        dispatch({ type: 'STOP_LOADING' });
      }
    };

    if (!demoRole) initAuth();
  }, []);

  // Login: store token + user
  const login = useCallback((userData, token) => {
    localStorage.setItem('cc_token', token);
    localStorage.setItem('cc_user', JSON.stringify(userData));
    dispatch({ type: 'SET_USER', payload: { user: userData, token } });
  }, []);

  // Logout: clear all auth state
  const logout = useCallback(async () => {
    if (demoRole) return switchDemo();
    authAPI.logout().catch(() => {}); // Best-effort
    localStorage.removeItem('cc_token');
    localStorage.removeItem('cc_user');
    dispatch({ type: 'LOGOUT' });
  }, []);

  // Update user profile in context
  const updateUser = useCallback((updatedData) => {
    const merged = { ...state.user, ...updatedData };
    if (!demoRole) localStorage.setItem('cc_user', JSON.stringify(merged));
    dispatch({ type: 'UPDATE_USER', payload: updatedData });
  }, [state.user]);

  // Role helpers
  const isJobSeeker = state.user?.role === 'jobseeker';
  const isRecruiter = state.user?.role === 'recruiter';
  const isAdmin = state.user?.role === 'admin';

  const value = {
    ...state,
    login,
    logout,
    updateUser,
    isJobSeeker,
    isRecruiter,
    isAdmin,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// ─── Hook ──────────────────────────────────────────────────────────────────
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};

export default AuthContext;
