import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getNotifications, markAllRead, markNotificationRead } from '../services/requestService';
import Icon from './Icon';

const roleNames = { user: 'Người gửi yêu cầu', manager: 'Quản lý', technician: 'Kỹ thuật viên' };

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const notificationArea = useRef(null);
  const toggleButton = useRef(null);
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);

  const load = () => getNotifications().then(data => setItems(Array.isArray(data) ? data : [])).catch(() => {});
  useEffect(() => {
    load();
    const poll = setInterval(load, 30000);
    return () => clearInterval(poll);
  }, []);

  useEffect(() => { setOpen(false); }, [pathname]);

  useEffect(() => {
    if (!open) return;
    function dismissOutside(event) {
      if (!notificationArea.current?.contains(event.target)) setOpen(false);
    }
    function dismissOnEscape(event) {
      if (event.key === 'Escape') {
        setOpen(false);
        toggleButton.current?.focus();
      }
    }
    document.addEventListener('pointerdown', dismissOutside);
    document.addEventListener('keydown', dismissOnEscape);
    return () => {
      document.removeEventListener('pointerdown', dismissOutside);
      document.removeEventListener('keydown', dismissOnEscape);
    };
  }, [open]);

  const unread = items.filter(n => !n.is_read).length;
  const readAll = async () => {
    try { await markAllRead(); await load(); } catch {}
  };
  const clickNotice = async notice => {
    try {
      if (!notice.is_read) {
        await markNotificationRead(notice.id);
        setItems(prev => prev.map(item => item.id === notice.id ? { ...item, is_read: 1 } : item));
      }
    } catch {}
    setOpen(false);
    if (notice.request_id) navigate(`/requests/${notice.request_id}`);
    else toggleButton.current?.focus();
  };
  const fullName = user.fullName || 'Người dùng';
  const initials = fullName.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();

  return (
    <header className="navbar">
      <span className="workspace-label">Quản lý sửa chữa</span>
      <div className="nav-right">
        <div className="bell" ref={notificationArea}>
          <button ref={toggleButton} type="button" className="icon-button" onClick={() => setOpen(value => !value)} aria-expanded={open} aria-controls={open ? 'notifications' : undefined} aria-label={unread ? `Thông báo, ${unread} chưa đọc` : 'Thông báo'} title="Thông báo">
            <Icon name="bell" />
            {unread > 0 && <span className="dot" aria-hidden="true">{unread}</span>}
          </button>
          {open && <section className="dropdown" id="notifications" aria-label="Thông báo">
            <div className="row dropdown-heading"><strong>Thông báo</strong>{unread > 0 && <button type="button" className="btn ghost" onClick={readAll}>Đọc tất cả</button>}</div>
            {items.length === 0 && <p className="notification-empty muted">Chưa có thông báo.</p>}
            {items.map(notice => <button type="button" key={notice.id} className={`notice-button ${notice.is_read ? '' : 'unread'}`} onClick={() => clickNotice(notice)}>{notice.message}<div className="muted small">{notice.created_at}</div></button>)}
          </section>}
        </div>
        <div className="user-summary">
          <span className="avatar" aria-hidden="true">{initials || 'U'}</span>
          <span className="user-copy"><strong>{fullName}</strong><small>{roleNames[user.role]}</small></span>
        </div>
        <button className="icon-button" type="button" aria-label="Đăng xuất" title="Đăng xuất" onClick={() => { logout(); navigate('/login'); }}><Icon name="logout" /></button>
      </div>
    </header>
  );
}
