import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import MainLayout from '../layouts/MainLayout';
import Login from '../pages/Login';
import Dashboard from '../pages/Dashboard';
import CreateRequest from '../pages/CreateRequest';
import MyRequests from '../pages/MyRequests';
import RequestDetail from '../pages/RequestDetail';
import ManageRequests from '../pages/ManageRequests';
import TechnicianTasks from '../pages/TechnicianTasks';

// Wrap pages: must be logged in, and (optionally) have one of the roles
function Guard({ roles, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

function Layout() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return <MainLayout />;
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<Layout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/requests" element={<Guard roles={['user']}><MyRequests /></Guard>} />
        <Route path="/requests/new" element={<Guard roles={['user']}><CreateRequest /></Guard>} />
        <Route path="/requests/:id" element={<Guard><RequestDetail /></Guard>} />
        <Route path="/manage" element={<Guard roles={['manager']}><ManageRequests /></Guard>} />
        <Route path="/tasks" element={<Guard roles={['technician']}><TechnicianTasks /></Guard>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
