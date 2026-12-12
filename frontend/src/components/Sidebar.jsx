import { Link, NavLink } from 'react-router-dom';
import Icon from './Icon';

export default function Sidebar({ links }) {
  return (
    <aside className="sidebar">
      <Link className="brand" to="/" aria-label="CampusFix, tổng quan">
        <span className="brand-mark"><Icon name="tool" size={25} /></span>
        <span>CampusFix<small>Quản lý sửa chữa</small></span>
      </Link>
      <nav className="sidebar-nav" aria-label="Điều hướng chính">
        <div className="sidebar-section">Chức năng chính</div>
        {links.map(({ to, label, icon }) => (
          <NavLink key={to} to={to} end={to === '/' || to === '/requests'} className="side-link">
            <Icon name={icon} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
