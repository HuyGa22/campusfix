import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getStats, listRequests } from '../services/requestService';
import Icon from '../components/Icon';
import StatusBadge, { REQUEST_STATUSES } from '../components/StatusBadge';

const sections = {
  user: {
    description: 'Gửi yêu cầu sửa chữa và theo dõi tiến độ xử lý của bạn.',
    main: { to: '/requests/new', label: 'Tạo yêu cầu', icon: 'plus' },
    secondary: { to: '/requests', label: 'Yêu cầu của tôi' },
  },
  manager: {
    description: 'Theo dõi tiến độ, duyệt yêu cầu và phân công kỹ thuật viên.',
    main: { to: '/manage', label: 'Quản lý yêu cầu', icon: 'list' },
    secondary: { to: '/manage?status=New', label: 'Yêu cầu mới' },
  },
  technician: {
    description: 'Xem công việc được giao và cập nhật tiến độ sửa chữa.',
    main: { to: '/tasks', label: 'Công việc của tôi', icon: 'tool' },
  },
};

const dateFormat = new Intl.DateTimeFormat('vi-VN', { day: 'numeric', month: 'numeric' });

function dateKey(input) {
  const date = new Date(input);
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function TrendChart({ requests }) {
  const series = useMemo(() => {
    const today = new Date();
    const days = Array.from({ length: 14 }, (_, index) => {
      const date = new Date(today);
      date.setDate(today.getDate() - 13 + index);
      return { date, label: dateFormat.format(date), count: 0 };
    });
    const byDate = new Map(days.map(day => [dateKey(day.date), day]));
    for (const request of requests) {
      const day = byDate.get(dateKey(request.created_at));
      if (day) day.count += 1;
    }
    return days;
  }, [requests]);

  const max = Math.max(3, Math.ceil(Math.max(...series.map(day => day.count)) / 3) * 3);
  const points = series.map((day, index) => ({ ...day, x: 32 + index * (536 / 13), y: 128 - day.count / max * 108 }));
  const line = points.map(point => `${point.x},${point.y}`).join(' ');

  return (
    <svg className="trend-chart" viewBox="0 0 586 157" role="img" aria-label={`Số yêu cầu theo ngày: ${series.map(day => `${day.label}: ${day.count}`).join(', ')}`}>
      <defs>
        <linearGradient id="trend-fill" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--accent)" stopOpacity=".23" />
          <stop offset="100%" stopColor="var(--accent)" stopOpacity=".01" />
        </linearGradient>
      </defs>
      {[0, 1, 2, 3].map(index => {
        const y = 128 - 36 * index;
        return <g key={index}><text x="0" y={y + 4}>{max / 3 * index}</text><line x1="32" x2="568" y1={y} y2={y} /></g>;
      })}
      <polygon points={`32,128 ${line} 568,128`} fill="url(#trend-fill)" />
      <polyline points={line} fill="none" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      {points.map((point, index) => (
        <g key={point.label}>
          {[0, 3, 6, 9, 13].includes(index) && <text x={point.x} y="151" textAnchor="middle">{point.label}</text>}
          <circle cx={point.x} cy={point.y} r="3.5"><title>{point.label} · {point.count} yêu cầu</title></circle>
        </g>
      ))}
    </svg>
  );
}

function StatusDonut({ counts, total }) {
  let offset = 0;
  const segments = Object.entries(REQUEST_STATUSES).map(([key, status]) => {
    const count = counts[key] || 0;
    const next = offset + (total ? count / total * 100 : 0);
    const segment = { ...status, count, start: offset, end: next };
    offset = next;
    return segment;
  });
  const visible = segments.filter(segment => segment.count);
  const stops = visible.map(segment =>
    `var(--status-${segment.tone}) ${segment.start}% ${segment.end}%`
  );
  const colors = visible.length === 1 ? `var(--status-${visible[0].tone})` : `conic-gradient(${stops.join(', ')})`;

  return (
    <div className="donut-layout">
      <div className="donut" style={stops.length ? { background: colors } : undefined}>
        <div className="donut-center"><strong>{total}</strong><span>Tổng yêu cầu</span></div>
      </div>
      <ul className="chart-legend">
        {segments.map(segment => <li className={`tone-${segment.tone}`} key={segment.label}><span className="legend-dot" />{segment.label}<strong>{segment.count}</strong></li>)}
      </ul>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await listRequests();
      const requests = Array.isArray(list) ? list : [];
      let total = requests.length;
      let counts = requests.reduce((result, { status }) => {
        result[status] = (result[status] || 0) + 1;
        return result;
      }, {});
      if (user.role === 'manager') {
        const stats = await getStats();
        if (Array.isArray(stats?.byStatus)) {
          counts = Object.fromEntries(stats.byStatus.map(item => [item.status, item.count]));
          total = stats.total ?? total;
        }
      }
      setData({ requests, counts, total });
    } catch (cause) {
      setError(cause.response?.data?.message || 'Không tải được tổng quan. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  }, [user.role]);
  useEffect(() => { load(); }, [load]);

  const { description, main, secondary } = sections[user.role] || sections.user;
  const name = user.fullName?.trim() || 'bạn';
  const date = new Intl.DateTimeFormat('vi-VN', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());

  return (
    <div className="dashboard">
      <div className="page-heading dashboard-heading">
        <div><h1>Tổng quan</h1><p className="muted"><Icon name="calendar" size={15} /> {date}</p></div>
        <button className="btn ghost" onClick={load} disabled={loading}><Icon name="refresh" size={17} className={loading ? 'refreshing' : undefined} /> {loading ? 'Đang tải' : 'Làm mới'}</button>
      </div>

      <section className="hero">
        <div className="hero-content">
          <h2>Xin chào, {name}!</h2>
          <p>{description}</p>
          <div className="hero-actions">
            <Link className="btn hero-primary" to={main.to}><Icon name={main.icon} size={18} />{main.label}</Link>
            {secondary && <Link className="btn hero-secondary" to={secondary.to}>{secondary.label}<Icon name="arrow" size={17} /></Link>}
          </div>
        </div>
        <div className="hero-art" aria-hidden="true" />
      </section>

      {error && <div className="error dashboard-error" role="alert">{error} <button className="btn ghost" onClick={load}>Thử lại</button></div>}

      <section aria-labelledby="status-heading" aria-busy={loading}>
        <div className="section-title">
          <h3 id="status-heading">Trạng thái yêu cầu</h3>
          {data?.total > 0 && <span className="muted small">Hoàn thành {Math.round((data.counts.Done || 0) / data.total * 100)}%</span>}
        </div>
        <div className="metrics">
          {Object.entries(REQUEST_STATUSES).map(([key, status]) => (
            <div className={`metric tone-${status.tone}`} key={key}>
              <span className="metric-icon"><Icon name={status.icon} size={19} /></span>
              <div><strong>{data ? data.counts[key] || 0 : '—'}</strong>{user.role === 'manager'
                ? <Link className="metric-label inline-link" to={`/manage?status=${encodeURIComponent(key)}`}>{status.label}</Link>
                : <span className="metric-label">{status.label}</span>}</div>
            </div>
          ))}
        </div>
      </section>

      <div className="dashboard-grid">
        <section className="card chart-card">
          <div className="chart-head"><h3>Xu hướng yêu cầu</h3><span className="chart-period"><Icon name="trend" size={16} /> 14 ngày gần đây</span></div>
          {data ? <TrendChart requests={data.requests} /> : <p className="muted" role="status">{loading ? 'Đang tải biểu đồ…' : 'Chưa có dữ liệu biểu đồ.'}</p>}
        </section>
        <section className="card chart-card">
          <div className="chart-head"><h3>Phân bổ trạng thái</h3></div>
          {data ? <StatusDonut counts={data.counts} total={data.total} /> : <p className="muted">{loading ? 'Đang tải biểu đồ…' : 'Chưa có dữ liệu biểu đồ.'}</p>}
        </section>
      </div>

      <section aria-labelledby="recent-heading">
        <div className="section-title">
          <h3 id="recent-heading">Yêu cầu gần đây</h3>
          <Link className="inline-link" to={user.role === 'user' ? '/requests' : main.to}>Xem tất cả <Icon name="arrow" size={16} /></Link>
        </div>
        <div className="table-wrap recent-requests"><table role="table" aria-labelledby="recent-heading">
          <thead role="rowgroup"><tr role="row"><th role="columnheader" scope="col">Yêu cầu</th><th role="columnheader" scope="col">Địa điểm</th><th role="columnheader" scope="col">Trạng thái</th><th role="columnheader" scope="col">Ngày tạo</th></tr></thead>
          <tbody role="rowgroup">
            {data?.requests.slice(0, 5).map(request => (
              <tr role="row" key={request.id}>
                <td role="cell"><Link className="card-title" to={`/requests/${request.id}`}>{request.title}</Link><div className="request-id">#{request.id}</div></td>
                <td role="cell">{request.location}</td><td role="cell"><StatusBadge status={request.status} confirmedAt={request.confirmed_at} /></td>
                <td role="cell">{request.created_at ? new Date(request.created_at).toLocaleDateString('vi-VN') : '—'}</td>
              </tr>
            ))}
            {!data?.requests.length && <tr role="row"><td role="cell" colSpan="4"><div className="empty-state">{loading ? 'Đang tải yêu cầu…' : error ? 'Chưa tải được yêu cầu.' : 'Chưa có yêu cầu.'}</div></td></tr>}
          </tbody>
        </table></div>
      </section>
    </div>
  );
}
