import { Outlet, useLocation } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import { useAuth } from '../context/AuthContext';

const home = { to: '/', label: 'Tổng quan', icon: 'grid' };
const linksByRole = {
  user: [
    { to: '/requests/new', label: 'Tạo yêu cầu', icon: 'plus' },
    { to: '/requests', label: 'Yêu cầu của tôi', icon: 'list' },
  ],
  technician: [{ to: '/tasks', label: 'Công việc của tôi', icon: 'tool' }],
  manager: [{ to: '/manage', label: 'Quản lý yêu cầu', icon: 'list' }],
};

export default function MainLayout() {
  const { user } = useAuth();
  const { pathname } = useLocation();

  return (
    <div className="layout">
      <Sidebar links={[home, ...(linksByRole[user.role] || [])]} />
      <div className="workspace">
        <Navbar />
        <main>
          <div className="page-content" key={pathname}><Outlet /></div>
        </main>
      </div>
    </div>
  );
}
