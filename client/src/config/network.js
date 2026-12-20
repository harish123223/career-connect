const env = import.meta.env;
const configured = (env.VITE_API_URL || env.VITE_SERVER_URL || '').trim().replace(/\/+$/, '');
export const API_BASE = configured ? (configured.endsWith('/api') ? configured : configured + '/api') : '/api';
export const SERVER_URL = (env.VITE_SERVER_URL || API_BASE.replace(/\/api$/, '') || window.location.origin).replace(/\/+$/, '').replace(/\/api$/, '');
export const googleEnabled = Boolean(env.VITE_FIREBASE_API_KEY && env.VITE_FIREBASE_AUTH_DOMAIN && env.VITE_FIREBASE_PROJECT_ID);
