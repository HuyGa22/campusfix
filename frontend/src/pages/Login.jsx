import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { errorMessage } from '../services/api';
import Icon from '../components/Icon';

const DEMO = [
  ['Sinh viên', 'sv01@campusfix.test'], ['Giảng viên', 'gv01@campusfix.test'],
  ['Quản lý', 'manager@campusfix.test'], ['Kỹ thuật viên', 'tech1@campusfix.test'],
];

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('123456');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setPending(true);
    setError('');
    try { await login(email, password); navigate('/'); } catch (err) { setError(errorMessage(err)); } finally { setPending(false); }
  };

  return (
    <div className="login">
      <form className="card" onSubmit={submit}>
        <div className="brand"><span className="brand-mark"><Icon name="tool" size={25} /></span><span>CampusFix<small>Quản lý sửa chữa</small></span></div>
        <h2>Đăng nhập</h2>
        <p className="muted">Truy cập hệ thống sửa chữa trong khuôn viên.</p>
        <label>Email<input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
        <label>Mật khẩu<input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn" type="submit" disabled={pending}>{pending ? 'Đang đăng nhập…' : 'Đăng nhập'}</button>
        <p className="muted small">Tài khoản thử nghiệm · Mật khẩu 123456</p>
        <div className="row gap wrap">
          {DEMO.map(([label, mail]) => (
            <button type="button" key={mail} className="btn ghost" onClick={() => setEmail(mail)}>{label}</button>
          ))}
        </div>
      </form>
    </div>
  );
}
