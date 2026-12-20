# CareerConnect

CareerConnect is a React job portal with an Express API, MongoDB, JWT sessions, Socket.IO chat and role-specific dashboards.

## Interview demo

Open the deployed site at **/demo** or select **Try demo** on the homepage. Sample jobs, applications and messages are stored in this tab. Switch roles in the banner. Exit demo clears the session. No email is sent and no shared accounts are created.

1. Search for React Developer under Jobs. Bookmark the job, open it and apply with the sample resume.
2. Switch to Recruiter. Open the applicant count for React Developer. Change the status to Interview.
3. Switch back to Job Seeker and open My Applications and Notifications.
4. Open Resume Analyzer. Choose a text-based PDF, DOCX or TXT up to 5 MB. Five checks contribute 20 points each. Job matches show the share of a listing's skills found in the file. Analysis runs on the device and does not estimate hiring probability.
5. Open Admin to see the updated counts.

In the prebuilt ZIP, extract everything and open Start-Demo.bat on Windows with Node.js installed. On other systems run node demo.cjs. Visit http://127.0.0.1:4173/demo if needed. This preview runs without an internet connection. For a source checkout, build the client before running the preview.

## Development with real accounts

Use Node.js 22.13+ or 24 and a running MongoDB instance. From the project root run the following commands.

```sh
npm install
npm --prefix server ci
npm --prefix client ci
```

Create server/.env with these entries and replace the JWT placeholder with a unique random secret.

```dotenv
MONGO_URI=mongodb://127.0.0.1:27017/careerconnect_local
JWT_SECRET=replace_with_a_long_random_secret
CLIENT_URL=http://localhost:5173
PORT=5000
```

Run npm run seed once for sample accounts in an empty local development database. It prints the local credentials. Run npm run dev and open http://localhost:5173. For production, use a separate database and never deploy publicly known test accounts. If you previously seeded a public database, remove or disable those accounts.

- For email registration and contact delivery set EMAIL_USER and EMAIL_PASS on the server with a Gmail app password and SMTP access.
- For Google sign-in set FIREBASE_SERVICE_ACCOUNT_JSON on the server and VITE_FIREBASE_API_KEY, VITE_FIREBASE_AUTH_DOMAIN, VITE_FIREBASE_PROJECT_ID and VITE_FIREBASE_APP_ID in the client build environment. Authorize the frontend domain in Firebase.
- For larger avatars set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET on the server. Without Cloudinary, images up to 512 KB are stored with the profile. New resume files are stored in MongoDB and require an authorized download. Older disk files still need their original server storage.
- Keep secrets out of Git. Client variables are public.

## Checks and deployment

Run npm --prefix client run lint and npm run build. Run node server/test/workflow.cjs with local MongoDB on port 27017 or set TEST_MONGO_PORT. The test creates a separate temporary database, captures email locally and deletes its test database on completion.

For Render choose server as root, npm ci as build command and npm start as start command. Set NODE_ENV=production, CLIENT_URL, JWT_SECRET, MONGO_URI and any optional service variables. Check /api/health and /api/jobs. The HTTP server retries database startup automatically. The API returns 503 until MongoDB connects. A running process alone does not confirm database readiness. For Vercel choose client as root and set VITE_API_URL to the HTTPS API address ending in /api. VITE_SERVER_URL can override the Socket.IO origin. Root and client Vercel configurations both handle direct route refreshes. Redeploy after changing environment variables.
