import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import RequestCard from '../components/RequestCard';
import { listRequests } from '../services/requestService';
import { errorMessage } from '../services/api';

const STATUS = [['', 'Tất cả trạng thái'], ['New', 'Mới gửi'], ['Assigned', 'Đã phân công'], ['In Progress', 'Đang xử lý'], ['Done', 'Đã hoàn thành'], ['Rejected', 'Từ chối']];
const PRIORITY = [['', 'Mọi mức ưu tiên'], ['high', 'Cao'], ['medium', 'Trung bình'], ['low', 'Thấp']];

export default function MyRequests() {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('newest');
  const [page,setPage]=useState(1); const pageSize=8;
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const load = async () => { setLoading(true); try { setItems(await listRequests()); setError(''); } catch (e) { setError(errorMessage(e)); } finally { setLoading(false); } };
  useEffect(() => { load(); }, []);
  const filtered = useMemo(() => items.filter(r => (!status || r.status === status) && (!priority || r.priority === priority) && `${r.title} ${r.location} ${r.category} #${r.id}`.toLowerCase().includes(query.toLowerCase().trim())).sort((a,b) => sort === 'oldest' ? a.id-b.id : sort === 'priority' ? ({high:0,medium:1,low:2}[a.priority] ?? 3)-({high:0,medium:1,low:2}[b.priority] ?? 3) : b.id-a.id), [items,status,priority,query,sort]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pageItems = filtered.slice((page - 1) * pageSize, page * pageSize);
  useEffect(() => { setPage(1); }, [status, priority, query, sort, items.length]);
  return <div>
    <div className="page-heading"><div><h2>Yêu cầu của tôi</h2><p className="muted">Theo dõi tình trạng và lịch sử các yêu cầu đã gửi.</p></div><div className="row gap"><button className="btn ghost" onClick={load}>↻ Làm mới</button><Link className="btn" to="/requests/new">＋ Tạo yêu cầu</Link></div></div>
    <div className="card filter-panel"><div className="filter-row">
      <input aria-label="Tìm yêu cầu" placeholder="Tìm theo tiêu đề, địa điểm hoặc mã..." value={query} onChange={e=>setQuery(e.target.value)} />
      <select aria-label="Lọc trạng thái" value={status} onChange={e=>setStatus(e.target.value)}>{STATUS.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select>
      <select aria-label="Lọc ưu tiên" value={priority} onChange={e=>setPriority(e.target.value)}>{PRIORITY.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select>
      <select aria-label="Sắp xếp" value={sort} onChange={e=>setSort(e.target.value)}><option value="newest">Mới nhất</option><option value="oldest">Cũ nhất</option><option value="priority">Ưu tiên cao trước</option></select>
      <button className="btn ghost" onClick={()=>{setQuery('');setStatus('');setPriority('');setSort('newest');}}>Xóa lọc</button>
    </div><p className="muted small">Hiển thị {filtered.length} / {items.length} yêu cầu</p></div>
    {error && <div className="error">{error} <button className="btn ghost" onClick={load}>Thử lại</button></div>}
    {loading && <p className="muted">Đang tải yêu cầu...</p>}
    {!loading && !error && filtered.length === 0 && <div className="empty-state card"><div className="empty-icon">⌕</div><strong>Không tìm thấy yêu cầu</strong><p>Thử đổi từ khóa hoặc xóa bộ lọc.</p><button className="btn ghost" onClick={()=>{setQuery('');setStatus('');setPriority('');}}>Xóa bộ lọc</button></div>}
    {pageItems.map(r=><RequestCard key={r.id} request={r}/>)}
    {filtered.length>pageSize&&<div className="pagination"><span className="muted small">Trang {page} / {pageCount}</span><div className="row gap"><button className="btn ghost" disabled={page<=1} onClick={()=>setPage(p=>p-1)}>← Trước</button><button className="btn ghost" disabled={page>=pageCount} onClick={()=>setPage(p=>p+1)}>Tiếp →</button></div></div>}
  </div>;
}
