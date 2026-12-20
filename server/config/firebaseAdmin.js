// config/firebaseAdmin.js
// Initialises Firebase Admin SDK to verify ID tokens from the client.
// Uses firebase-admin v14 modular API (getApps / initializeApp from firebase-admin/app)

const { initializeApp, getApps, cert } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const path = require('path');
const fs   = require('fs');

const getAdminApp = () => {
  // Return existing app if already initialised (handles hot-reload in dev)
  const existing = getApps();
  if (existing.length > 0) return existing[0];

  // Token verification uses Google's public certificates with a trusted project ID.
  const projectId = process.env.FIREBASE_PROJECT_ID?.trim();
  if (projectId) return initializeApp({ projectId });

  // ── Option A: Service Account JSON file (recommended for local dev) ──────
  const serviceAccountPath = path.join(__dirname, '..', 'firebase-service-account.json');

  if (fs.existsSync(serviceAccountPath)) {
    try {
      const raw = fs.readFileSync(serviceAccountPath, 'utf8');
      const serviceAccount = JSON.parse(raw);
      const app = initializeApp({ credential: cert(serviceAccount) });
      console.log('✅ Firebase Admin initialised via service account file');
      return app;
    } catch (err) {
      console.error('❌ Failed to load firebase-service-account.json:', err.message);
    }
  }

  // ── Option B: Environment variable (for production / Railway / Render) ───
  const envJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (envJson) {
    try {
      const serviceAccount = JSON.parse(envJson);
      const app = initializeApp({ credential: cert(serviceAccount) });
      console.log('✅ Firebase Admin initialised via environment variable');
      return app;
    } catch (err) {
      console.error('❌ Failed to parse FIREBASE_SERVICE_ACCOUNT_JSON:', err.message);
    }
  }

  // ── Neither found ─────────────────────────────────────────────────────────
  console.warn(
    '⚠️  Firebase Admin not configured.\n' +
    '   Place firebase-service-account.json in the server/ folder, or\n' +
    '   set FIREBASE_SERVICE_ACCOUNT_JSON environment variable.'
  );
  return null;
};

/**
 * Verifies a Firebase ID token sent from the client.
 * Returns the decoded token payload (uid, email, name, picture).
 * Throws if the token is invalid or Firebase Admin is not configured.
 */
const verifyFirebaseToken = async (idToken) => {
  const app = getAdminApp();
  if (!app) {
    throw Object.assign(new Error('Google sign-in unavailable.'), {code:'missing-project'});
  }
  const decoded = await getAuth(app).verifyIdToken(idToken);
  return decoded; // { uid, email, name, picture, ... }
};

module.exports = { verifyFirebaseToken };
