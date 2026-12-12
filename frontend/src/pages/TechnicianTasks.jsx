import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import RequestCard from '../components/RequestCard';
import { changeStatus, listRequests } from '../services/requestService';
import { errorMessage } from '../services/api';
const NEXT={Assigned:'In Progress','In Progress':'Done'};
export default function TechnicianTasks(){
 const [items,setItems]=useState([]);const [query,setQuery]=useState('');const [status,setStatus]=useState('');const [error,setError]=useState('');const [loading,setLoading]=useState(true);const [busy,setBusy]=useState(null);
 const load=async()=>{setLoading(true);try{setItems(await listRequests());setError('');}catch(e){setError(errorMessage(e));}finally{setLoading(false);}};
 useEffect(()=>{load();},[]);
 const filtered=useMemo(()=>items.filter(r=>(!status||r.status===status)&&`${r.title} ${r.location} #${r.id}`.toLowerCase().includes(query.toLowerCase().trim())).sort((a,b)=>({Assigned:0,'In Progress':1}[a.status]??2)-({Assigned:0,'In Progress':1}[b.status]??2)||b.id-a.id),[items,status,query]);
 const move=async r=>{const next=NEXT[r.status];if(!next)return;const note=next==='Done'?window.prompt('Ghi chú hoàn thành (không bắt buộc):','Đã xử lý xong'):window.prompt('Ghi chú tiến độ (không bắt buộc):','Đang tiến hành xử lý');if(note===null)return;setBusy(r.id);try{await changeStatus(r.id,next,note.trim());await load();}catch(e){setError(errorMessage(e));}finally{setBusy(null);}};
 return <div><div className="page-heading"><div><h2>Công việc của tôi</h2><p className="muted">Ưu tiên xử lý các việc đang được giao và cập nhật tiến độ.</p></div><button className="btn ghost" onClick={load}>↻ Làm mới</button></div>
 <div className="card filter-panel"><div className="filter-row"><input placeholder="Tìm theo mã, tiêu đề hoặc địa điểm..." aria-label="Tìm công việc" value={query} onChange={e=>setQuery(e.target.value)}/><select aria-label="Lọc trạng thái" value={status} onChange={e=>setStatus(e.target.value)}><option value="">Tất cả trạng thái</option><option value="Assigned">Đã phân công</option><option value="In Progress">Đang xử lý</option><option value="Done">Hoàn thành</option></select><button className="btn ghost" onClick={()=>{setQuery('');setStatus('');}}>Xóa lọc</button></div><p className="muted small">{filtered.length} công việc · {items.filter(r=>r.status==='Assigned'||r.status==='In Progress').length} việc cần xử lý</p></div>
 {error&&<div className="error">{error} <button className="btn ghost" onClick={load}>Thử lại</button></div>}{loading&&<p className="muted">Đang tải công việc...</p>}
 {!loading&&!error&&!filtered.length&&<div className="empty-state card"><div className="empty-icon">✓</div><strong>Không có công việc phù hợp</strong><p>Thử thay đổi bộ lọc hoặc làm mới danh sách.</p></div>}
 {filtered.map(r=><RequestCard key={r.id} request={r}><div className="row gap wrap"><Link className="btn ghost" to={`/requests/${r.id}`}>Chi tiết / lịch sử</Link>{NEXT[r.status]&&<button className="btn" disabled={busy===r.id} onClick={()=>move(r)}>{busy===r.id?'Đang cập nhật...':r.status==='Assigned'?'Bắt đầu xử lý':'Hoàn thành công việc'}</button>}</div></RequestCard>)}
 </div>;
}
