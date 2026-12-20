// src/services/api.js
// Centralized Axios instance with JWT interceptors

import {demoRole,demoAdapter} from './demo';
import axios from 'axios';

// Base API URL
// In development: Vite proxy forwards /api → http://localhost:5000/api
// In production:  VITE_API_URL must be set to your backend URL e.g. https://career-connect.onrender.com/api
import {API_BASE} from '../config/network';

const api = axios.create({
  ...(demoRole ? {adapter:demoAdapter} : {}),
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
  timeout: 90000,
});

// ─── Request Interceptor: attach JWT token ────────────────────────────────
api.interceptors.request.use(
  (config) => {
    const token = !demoRole && localStorage.getItem('cc_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ─── Response Interceptor: handle 401 (token expired) ─────────────────────
api.interceptors.response.use(
  (response) => {
    if (typeof response.data === 'string' && response.data.includes('<!doctype')) throw new Error('API route returned a web page.');
    return response;
  },
  (error) => {
    if (!error.response) {
      error.response = {status: 0, data: {message:'Cannot reach the server. Check your connection and try again.'}};
    } else if (error.response.status >= 500 && !error.response.data?.message) {
      error.response.data = {message:'The server is starting or unavailable. Please retry shortly.'};
    }
    if (error.response.status === 401 && error.config?.headers?.Authorization &&
        !['/auth/login','/auth/google'].includes(error.config.url) &&
        error.config.headers.Authorization === 'Bearer ' + localStorage.getItem('cc_token')) {
      // Clear stale auth data and redirect to login
      localStorage.removeItem('cc_token');
      localStorage.removeItem('cc_user');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// ─── Auth API ──────────────────────────────────────────────────────────────
export const authAPI = {
  options: () => api.get('/auth/options'),
  // OTP registration flow
  sendOTP: (data) => api.post('/auth/send-otp', data),
  verifyOTP: (data) => api.post('/auth/verify-otp', data),
  resendOTP: (data) => api.post('/auth/resend-otp', data),
  // Standard
  login: (data) => api.post('/auth/login', data),
  googleAuth: (data) => api.post('/auth/google', data),
  getProfile: () => api.get('/auth/profile'),
  updateProfile: (data) => api.put('/auth/profile', data, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  logout: () => api.post('/auth/logout'),
};

// ─── Jobs API ──────────────────────────────────────────────────────────────
export const jobsAPI = {
  getAll: (params,options) => api.get('/jobs', { params, ...options }),
  getFeatured: () => api.get('/jobs/featured'),
  getById: (id) => api.get(`/jobs/${id}`),
  getMyJobs: () => api.get('/jobs/my'),
  create: (data) => api.post('/jobs', data),
  update: (id, data) => api.put(`/jobs/${id}`, data),
  delete: (id) => api.delete(`/jobs/${id}`),
};

// ─── Applications API ──────────────────────────────────────────────────────
export const applicationsAPI = {
  apply: (jobId, data) => api.post(`/applications/apply/${jobId}`, data, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  getMyApplications: () => api.get('/applications/my'),
  getJobApplications: (jobId) => api.get(`/applications/job/${jobId}`),
  updateStatus: (applicationId, data) => api.put(`/applications/status/${applicationId}`, data),
  getAll: () => api.get('/applications'),
};

// ─── Users API ─────────────────────────────────────────────────────────────
export const usersAPI = {
  getAll: () => api.get('/users'),
  getById: (id) => api.get(`/users/${id}`),
  getNotifications: () => api.get('/users/notifications'),
  markNotificationsRead: () => api.put('/users/notifications/read'),
};

// ─── Admin API ─────────────────────────────────────────────────────────────
export const adminAPI = {
  getDashboard: () => api.get('/admin/dashboard'),
  getUsers: (params) => api.get('/admin/users', { params }),
  getJobs: (params) => api.get('/admin/jobs', { params }),
  deleteUser: (id) => api.delete(`/admin/user/${id}`),
  deleteJob: (id) => api.delete(`/admin/job/${id}`),
  toggleUserStatus: (id) => api.put(`/admin/user/${id}/toggle`),
};

// ─── Contact API ───────────────────────────────────────────────────────────
export const contactAPI = {
  send: (data) => api.post('/contact', data),
};

// ─── Chat API ──────────────────────────────────────────────────────────────
export const chatAPI = {
  getContacts:    ()     => api.get('/chat/contacts'),
  getHistory:     (uid)  => api.get(`/chat/history/${uid}`),
  getUnreadCount: ()     => api.get('/chat/unread-count'),
};

export default api;
