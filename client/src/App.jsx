import {demoRole,switchDemo,demoUser} from './services/demo';
// src/App.jsx — Root component with all routes
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import ProtectedRoute from './routes/ProtectedRoute';

// Layout
import Navbar from './components/Navbar/Navbar';
import Footer from './components/Footer/Footer';
import ChatWidget from './components/ChatWidget/ChatWidget';
import { ChatProvider } from './context/ChatContext';

// Public pages
import Home from './pages/Home/Home';
import Login from './pages/Login/Login';
import Register from './pages/Register/Register';
import Jobs from './pages/Jobs/Jobs';
import JobDetails from './pages/JobDetails/JobDetails';
import About from './pages/About/About';
import Contact from './pages/Contact/Contact';
import Privacy from './pages/Privacy/Privacy';
import Terms from './pages/Terms/Terms';
import NotFound from './pages/NotFound/NotFound';

// Protected – job seeker
import Dashboard from './pages/Dashboard/Dashboard';
import Profile from './pages/Profile/Profile';
import Applications from './pages/Applications/Applications';
import ResumeAnalyzer from './pages/ResumeAnalyzer/ResumeAnalyzer';
import Notifications from './pages/Notifications/Notifications';

// Protected – recruiter
import RecruiterDashboard from './pages/RecruiterDashboard/RecruiterDashboard';
import PostJob from './pages/PostJob/PostJob';
import EditJob from './pages/EditJob/EditJob';
import Applicants from './pages/Applications/Applicants';

// Protected – admin
import AdminDashboard from './pages/AdminDashboard/AdminDashboard';

// Redirect already-logged-in users away from /login and /register
const AuthRoute = ({ children }) => {
  const { isAuthenticated, isLoading, user } = useAuth();
  if (isLoading) return null;
  if (isAuthenticated) {
    const map = { admin: '/admin/dashboard', recruiter: '/recruiter/dashboard', jobseeker: '/dashboard' };
    return <Navigate to={map[user?.role] || '/'} replace />;
  }
  return children;
};

const AppRoutes = () => (
  <>
    <Navbar />
    {demoRole && <div style={{display:'flex',flexWrap:'wrap',alignItems:'center',justifyContent:'center',gap:8,padding:10,background:'#e0eaff',color:'#1e3a8a'}}>
      <strong>Demo · Sample data in this tab</strong>
      {!demoUser?.isActive && <span>This user is unavailable. Switch to Admin or exit to reset.</span>}
      {Object.entries({jobseeker:'Job Seeker',recruiter:'Recruiter',admin:'Admin'}).map(([key,label])=>
        <button key={key} type="button" className={'btn btn-sm '+(demoRole===key?'btn-primary':'btn-ghost')} onClick={()=>switchDemo(key)}>{label}</button>)}
      <button type="button" className="btn btn-secondary btn-sm" onClick={()=>switchDemo()}>Exit demo</button>
    </div>}
    <main>
      <Routes>
        {/* ── Public ── */}
        <Route path="/"        element={<Home />} />
        <Route path="/jobs"    element={<Jobs />} />
        <Route path="/jobs/:id" element={<JobDetails />} />
        <Route path="/about"   element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/terms"   element={<Terms />} />

        {/* ── Auth ── */}
        <Route path="/login"    element={<AuthRoute><Login /></AuthRoute>} />
        <Route path="/register" element={<AuthRoute><Register /></AuthRoute>} />

        {/* ── Job Seeker ── */}
        <Route path="/dashboard"
          element={<ProtectedRoute allowedRoles={['jobseeker']}><Dashboard /></ProtectedRoute>} />
        <Route path="/profile"
          element={<ProtectedRoute allowedRoles={['jobseeker', 'recruiter']}><Profile /></ProtectedRoute>} />
        <Route path="/applications"
          element={<ProtectedRoute allowedRoles={['jobseeker']}><Applications /></ProtectedRoute>} />
        <Route path="/resume-analyzer"
          element={<ProtectedRoute allowedRoles={['jobseeker']}><ResumeAnalyzer /></ProtectedRoute>} />
        <Route path="/notifications"
          element={<ProtectedRoute allowedRoles={['jobseeker', 'recruiter', 'admin']}><Notifications /></ProtectedRoute>} />

        {/* ── Recruiter ── */}
        <Route path="/recruiter/dashboard"
          element={<ProtectedRoute allowedRoles={['recruiter']}><RecruiterDashboard /></ProtectedRoute>} />
        <Route path="/recruiter/post-job"
          element={<ProtectedRoute allowedRoles={['recruiter']}><PostJob /></ProtectedRoute>} />
        <Route path="/recruiter/edit-job/:id"
          element={<ProtectedRoute allowedRoles={['recruiter']}><EditJob /></ProtectedRoute>} />
        <Route path="/recruiter/applicants/:jobId"
          element={<ProtectedRoute allowedRoles={['recruiter']}><Applicants /></ProtectedRoute>} />

        {/* ── Admin ── */}
        <Route path="/admin/applicants/:jobId"
          element={<ProtectedRoute allowedRoles={['admin']}><Applicants /></ProtectedRoute>} />
        <Route path="/admin/dashboard"
          element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>} />

        {/* ── 404 ── */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </main>
    <Footer />
    <ChatWidget />
  </>
);

const App = () => (
  <BrowserRouter>
    <ThemeProvider>
      <AuthProvider>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3500,
            style: {
              borderRadius: '10px',
              fontSize: '14px',
              fontWeight: '500',
              boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
            },
            success: { iconTheme: { primary: '#10b981', secondary: '#fff' } },
            error:   { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
          }}
        />
        <ChatProvider>
          <AppRoutes />
        </ChatProvider>
      </AuthProvider>
    </ThemeProvider>
  </BrowserRouter>
);

export default App;
