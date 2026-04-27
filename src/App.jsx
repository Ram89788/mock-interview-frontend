import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { FilterProvider } from './context/FilterContext';
import DashboardLayout from './components/layout/DashboardLayout';
import Login from './pages/Login/Login';
import AdminDashboard from './pages/Dashboard/AdminDashboard';
import InterviewerDashboard from './pages/Dashboard/InterviewerDashboard';
import CollegeDashboard from './pages/Dashboard/CollegeDashboard';
import Colleges from './pages/Colleges/Colleges';
import Students from './pages/Students/Students';
import Interviewers from './pages/Interviewers/Interviewers';
import Evaluation from './pages/Evaluation/Evaluation';
import Reports from './pages/Reports/Reports';
import BatchManagement from './pages/Batches/BatchManagement';
import Analytics from './pages/Analytics/Analytics';
import BatchComparison from './pages/BatchComparison/BatchComparison';
import TopPerformers from './pages/TopPerformers/TopPerformers';

function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return children;
}

function DashboardRouter() {
  const { user } = useAuth();
  if (user?.role === 'admin') return <AdminDashboard />;
  if (user?.role === 'college') return <CollegeDashboard />;
  return <InterviewerDashboard />;
}

function AdminRoute({ children }) {
  const { user } = useAuth();
  if (user?.role !== 'admin') return <Navigate to="/dashboard" replace />;
  return children;
}

function AdminOrCollegeRoute({ children }) {
  const { user } = useAuth();
  if (user?.role !== 'admin' && user?.role !== 'college') return <Navigate to="/dashboard" replace />;
  return children;
}

function AppRoutes() {
  const { isAuthenticated } = useAuth();

  return (
    <Routes>
      <Route
        path="/login"
        element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <Login />}
      />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<DashboardRouter />} />
        <Route path="colleges" element={<AdminRoute><Colleges /></AdminRoute>} />
        <Route path="students" element={<AdminRoute><Students /></AdminRoute>} />
        <Route path="interviewers" element={<AdminRoute><Interviewers /></AdminRoute>} />
        <Route path="batches" element={<AdminOrCollegeRoute><BatchManagement /></AdminOrCollegeRoute>} />
        <Route path="evaluation" element={<Evaluation />} />
        <Route path="reports" element={<Reports />} />
        <Route path="analytics" element={<AdminOrCollegeRoute><Analytics /></AdminOrCollegeRoute>} />
        <Route path="batch-comparison" element={<AdminRoute><BatchComparison /></AdminRoute>} />
        <Route path="top-performers" element={<AdminRoute><TopPerformers /></AdminRoute>} />
      </Route>
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <FilterProvider>
          <AppRoutes />
        </FilterProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
