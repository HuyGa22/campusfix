import { Link } from 'react-router-dom';
import StatusBadge from './StatusBadge';

export default function RequestCard({ request: r, children }) {
  return (
    <div className="card">
      <div className="row">
        <Link to={`/requests/${r.id}`} className="card-title">#{r.id} {r.title}</Link>
        <StatusBadge status={r.status} confirmedAt={r.confirmed_at} />
      </div>
      <p className="muted">{r.location} · {({electric:'Điện',water:'Nước',furniture:'Nội thất',network:'Mạng',other:'Khác'})[r.category]||r.category} · Ưu tiên: <span className={`priority priority-${r.priority}`}>{({high:'Cao',medium:'Trung bình',low:'Thấp'})[r.priority]||r.priority}</span></p>
      <p className="muted small">Người gửi: {r.created_by_name} · {r.created_at}{r.assigned_to_name ? ` · Kỹ thuật viên: ${r.assigned_to_name}` : ''}</p>
      {children}
    </div>
  );
}
