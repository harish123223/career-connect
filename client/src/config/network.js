const configured = (import.meta.env.VITE_API_URL || import.meta.env.VITE_SERVER_URL || '').trim().replace(/\/+$/, '');
export const API_BASE = configured ? (configured.endsWith('/api') ? configured : configured + '/api') : '/api';
export const SERVER_URL = (import.meta.env.VITE_SERVER_URL || API_BASE.replace(/\/api$/, '') || window.location.origin).replace(/\/+$/, '').replace(/\/api$/, '');
export const googleEnabled = Boolean(import.meta.env.VITE_FIREBASE_API_KEY && import.meta.env.VITE_FIREBASE_AUTH_DOMAIN && import.meta.env.VITE_FIREBASE_PROJECT_ID);
