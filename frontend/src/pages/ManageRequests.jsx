import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import StatusBadge from '../components/StatusBadge';
import { assignRequest, getTechnicians, listRequests } from '../services/requestService';
import { errorMessage } from '../services/api';

const STATUS = [['', 'Tất cả trạng thái'], ['New', 'Mới gửi'], ['Assigned', 'Đã phân công'], ['In Progress', 'Đang xử lý'], ['Done', 'Đã hoàn thành'], ['Rejected', 'Từ chối']];
export default function ManageRequests() {
  const [searchParams,setSearchParams]=useSearchParams(); const [items,setItems]=useState([]); const [techs,setTechs]=useState([]); const [status,setStatus]=useState(searchParams.get('status')||''); const [priority,setPriority]=useState(''); const [query,setQuery]=useState(''); const [error,setError]=useState(''); const [loading,setLoading]=useState(true); const [busyId,setBusyId]=useState(null); const [page,setPage]=useState(1); const pageSize=10;
  useEffect(()=>{setSearchParams(status?{status}:{},{replace:true});},[status,setSearchParams]);
  const load=async()=>{setLoading(true);try{setItems(await listRequests());setError('');}catch(e){setError(errorMessage(e));}finally{setLoading(false);}};
  useEffect(()=>{load();getTechnicians().then(setTechs).catch(e=>setError(errorMessage(e)));},[]);
  const filtered=useMemo(()=>items.filter(r=>(!status||r.status===status)&&(!priority||r.priority===priority)&&`${r.title} ${r.location} ${r.created_by_name||''} #${r.id}`.toLowerCase().includes(query.toLowerCase().trim())).sort((a,b)=>b.id-a.id),[items,status,priority,query]);
  useEffect(()=>{setPage(1);},[status,priority,query]);
  const pageCount=Math.max(1,Math.ceil(filtered.length/pageSize)); const pageItems=filtered.slice((page-1)*pageSize,page*pageSize);
  const assign=async(id,techId)=>{if(!techId)return;const tech=techs.find(t=>String(t.id)===String(techId));if(!window.confirm(`Phân công yêu cầu #${id} cho ${tech?.fullName||'kỹ thuật viên'}?`))return;setBusyId(id);try{await assignRequest(id,techId);await load();}catch(e){setError(errorMessage(e));}finally{setBusyId(null);}};
  return <div>
    <div className="page-heading"><div><h2>Quản lý yêu cầu</h2><p className="muted">Tìm kiếm, lọc và phân công kỹ thuật viên.</p></div><button className="btn ghost" onClick={load}>↻ Làm mới</button></div>
    <div className="card filter-panel"><div className="filter-row">
      <input aria-label="Tìm kiếm" placeholder="Tìm mã, tiêu đề, địa điểm, người gửi..." value={query} onChange={e=>setQuery(e.target.value)}/>
      <select aria-label="Lọc trạng thái" value={status} onChange={e=>setStatus(e.target.value)}>{STATUS.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select>
      <select aria-label="Lọc ưu tiên" value={priority} onChange={e=>setPriority(e.target.value)}><option value="">Mọi ưu tiên</option><option value="high">Cao</option><option value="medium">Trung bình</option><option value="low">Thấp</option></select>
      <button className="btn ghost" onClick={()=>{setQuery('');setStatus('');setPriority('');}}>Xóa lọc</button>
    </div><p className="muted small">{filtered.length} yêu cầu phù hợp · Tổng {items.length}</p></div>
    {error&&<div className="error">{error} <button className="btn ghost" onClick={load}>Thử lại</button></div>}
    {loading&&<p className="muted">Đang tải dữ liệu...</p>}
    <div className="table-wrap"><table><thead><tr><th>Mã</th><th>Yêu cầu</th><th>Địa điểm</th><th>Ưu tiên</th><th>Trạng thái</th><th>Kỹ thuật viên</th><th>Thao tác</th></tr></thead><tbody>
      {pageItems.map(r=><tr key={r.id}><td>#{r.id}</td><td><Link to={`/requests/${r.id}`} className="card-title">{r.title}</Link><div className="muted small">{r.created_by_name}</div></td><td>{r.location}</td><td><span className={`priority priority-${r.priority}`}>{({high:'Cao',medium:'Trung bình',low:'Thấp'})[r.priority]||r.priority}</span></td><td><StatusBadge status={r.status} confirmedAt={r.confirmed_at}/></td><td>{r.assigned_to_name||<span className="muted">Chưa phân công</span>}</td><td>{['New','Assigned'].includes(r.status)?<select aria-label={`Phân công yêu cầu ${r.id}`} disabled={busyId===r.id} value="" onChange={e=>assign(r.id,e.target.value)}><option value="">{busyId===r.id?'Đang phân công...':'Chọn kỹ thuật viên'}</option>{techs.map(t=><option key={t.id} value={t.id}>{t.fullName}</option>)}</select>:<Link className="btn ghost" to={`/requests/${r.id}`}>Xem chi tiết</Link>}</td></tr>)}
      {!loading&&filtered.length===0&&<tr><td colSpan="7"><div className="empty-state">Không có yêu cầu phù hợp với bộ lọc.</div></td></tr>}
    </tbody></table></div>
    {filtered.length>pageSize&&<div className="pagination"><span className="muted small">Trang {page} / {pageCount}</span><div className="row gap"><button className="btn ghost" disabled={page<=1} onClick={()=>setPage(p=>p-1)}>← Trước</button><button className="btn ghost" disabled={page>=pageCount} onClick={()=>setPage(p=>p+1)}>Tiếp →</button></div></div>}
  </div>;
}
