# CareerConnect – MERN Stack Job Portal

A full-stack, production-ready job portal built with the **MERN stack** featuring three user roles (Job Seeker, Recruiter, Admin), JWT authentication, file uploads, role-based access control, and a modern responsive UI.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React.js, React Router DOM, Axios, Context API, CSS Modules |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Auth | JWT, bcryptjs |
| File Upload | Multer |
| Notifications | react-hot-toast |
| Icons | React Icons |

---

## Project Structure

```
careerconnect/
├── server/               ← Express.js API
│   ├── config/           ← MongoDB connection
│   ├── controllers/      ← Route handlers
│   ├── middleware/        ← Auth, roles, uploads
│   ├── models/           ← Mongoose schemas
│   ├── routes/           ← API route definitions
│   ├── uploads/          ← Uploaded files (auto-created)
│   ├── seed.js           ← Database seeder
│   ├── app.js            ← Express app
│   └── server.js         ← Entry point
│
└── client/               ← React.js frontend
    └── src/
        ├── components/   ← Navbar, Footer, JobCard, Loader
        ├── context/      ← AuthContext (global state)
        ├── pages/        ← All page components
        ├── routes/       ← ProtectedRoute
        ├── services/     ← Axios API calls
        └── App.jsx       ← Router + layout
```

---

## Quick Start

### 1. Prerequisites
- **Node.js** v18+
- **MongoDB** (local or MongoDB Atlas)
- **npm**

### 2. Clone & Install

```bash
git clone <your-repo-url>
cd careerconnect

# Install root + all dependencies
npm run install-all
```

### 3. Configure Environment

Edit `server/.env`:
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://localhost:27017/careerconnect
JWT_SECRET=careerconnect_super_secret_jwt_key_2024
JWT_EXPIRE=7d
CLIENT_URL=http://localhost:5173
```

> For MongoDB Atlas: replace MONGO_URI with your Atlas connection string.

### 4. Seed the Database

Creates demo accounts and sample jobs:

```bash
npm run seed
```

**Demo Credentials:**
| Role | Email | Password |
|------|-------|----------|
| Admin | admin@careerconnect.com | admin123 |
| Recruiter | recruiter@demo.com | demo123 |
| Job Seeker | seeker@demo.com | demo123 |

### 5. Run Development Servers

```bash
npm run dev
```

This starts both:
- **Backend** → http://localhost:5000
- **Frontend** → http://localhost:5173

---

## Features

### Job Seeker
- Register / Login
- Build profile with skills, education, experience
- Upload resume (PDF/DOC/DOCX)
- Browse and search jobs with filters
- Apply to jobs with cover letter
- Track application status (Applied → Under Review → Interview → Selected)
- Receive notifications on status changes

### Recruiter
- Register / Login
- Create company profile
- Post, edit, delete jobs
- View all applicants for each job
- Update application status with one click
- Dashboard with analytics

### Admin
- View platform analytics (users, jobs, applications)
- Manage all users (activate/deactivate/delete)
- Manage all jobs (view/delete)
- Dashboard with charts and recent activity

---

## API Reference

### Auth
```
POST   /api/auth/register
POST   /api/auth/login
GET    /api/auth/profile        (protected)
PUT    /api/auth/profile        (protected, multipart/form-data)
POST   /api/auth/logout         (protected)
```

### Jobs
```
GET    /api/jobs                (public, supports ?search=&location=&category=&experience=&jobType=&page=&limit=)
GET    /api/jobs/featured       (public)
GET    /api/jobs/:id            (public)
GET    /api/jobs/my             (recruiter)
POST   /api/jobs                (recruiter)
PUT    /api/jobs/:id            (recruiter/admin)
DELETE /api/jobs/:id            (recruiter/admin)
```

### Applications
```
POST   /api/applications/apply/:jobId          (jobseeker)
GET    /api/applications/my                    (jobseeker)
GET    /api/applications/job/:jobId            (recruiter)
PUT    /api/applications/status/:applicationId (recruiter)
GET    /api/applications                       (admin)
```

### Users & Notifications
```
GET    /api/users/notifications          (protected)
PUT    /api/users/notifications/read     (protected)
GET    /api/users/:id                    (protected)
```

### Admin
```
GET    /api/admin/dashboard              (admin)
GET    /api/admin/users                  (admin)
GET    /api/admin/jobs                   (admin)
DELETE /api/admin/user/:id               (admin)
DELETE /api/admin/job/:id                (admin)
PUT    /api/admin/user/:id/toggle        (admin)
```

---

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| PORT | Server port | 5000 |
| MONGO_URI | MongoDB connection string | localhost/careerconnect |
| JWT_SECRET | JWT signing secret | (set a strong value) |
| JWT_EXPIRE | Token expiry | 7d |
| CLIENT_URL | Frontend URL for CORS | http://localhost:5173 |
| MAX_FILE_SIZE | Max upload size in bytes | 5242880 (5MB) |

---

## Production Build

```bash
# Build React frontend
npm run build

# The built files will be in client/dist/
# Serve the API and point your web server to client/dist/
```

---

## Security Features

- JWT token authentication with expiry
- bcrypt password hashing (salt rounds: 10)
- Role-based access control on all protected routes
- Input validation with express-validator
- CORS configured to allowed origin only
- File type validation on uploads
- Duplicate application prevention
- Account activation/deactivation

---

## Developer

**Harish S** – Full Stack Developer  
SCAD College of Engineering & Technology (B.E. CSE 2023–2027)  
Portfolio: [harisivabalan-portfolio.netlify.app](https://harisivabalan-portfolio.netlify.app)  
LinkedIn: [harisivabalan](https://linkedin.com/in/harisivabalan)
