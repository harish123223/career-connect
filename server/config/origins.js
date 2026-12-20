const configured = (process.env.CLIENT_URL || '').split(',').map(s => s.trim().replace(/\/+$/, '')).filter(Boolean);
module.exports = [
  ...configured, 'https://career-connect-henna-eight.vercel.app',
  ...(process.env.NODE_ENV === 'production' ? [] : ['http://localhost:5173', 'http://127.0.0.1:5173'])
];
