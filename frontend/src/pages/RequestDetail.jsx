import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import CompletionReview from '../components/CompletionReview';
import { assignRequest, changeStatus, getRequest, getTechnicians } from '../services/requestService';
import { errorMessage } from '../services/api';
const STATUS_TEXT={New:'Mới gửi',Assigned:'Đã phân công','In Progress':'Đang xử lý',Done:'Đã hoàn thành',Rejected:'Từ chối'};
const PRIORITY_TEXT={low:'Thấp',medium:'Trung bình',high:'Cao'};
function historyLabel(entry) {
 if (entry.old_status === 'Done') {
   return entry.new_status === 'Done' ? 'Người gửi xác nhận đã sửa xong' : 'Người gửi yêu cầu kiểm tra lại';
 }
 return STATUS_TEXT[entry.new_status] || entry.new_status;
}
export default function RequestDetail(){
 const {id}=useParams();const {user}=useAuth();const [r,setR]=useState(null);const [techs,setTechs]=useState([]);const [techId,setTechId]=useState('');const [note,setNote]=useState('');const [error,setError]=useState('');const [loading,setLoading]=useState(true);const [busy,setBusy]=useState(false);
 const [reviewMessage, setReviewMessage] = useState('');
 const load=useCallback(async()=>{setLoading(true);try{setR(await getRequest(id));setError('');}catch(e){setError(errorMessage(e));}finally{setLoading(false);}},[id]);
 useEffect(()=>{load();},[load]);useEffect(()=>{if(user.role==='manager')getTechnicians().then(setTechs).catch(e=>setError(errorMessage(e)));},[user.role]);
 const run=async(fn,confirmText)=>{if(confirmText&&!window.confirm(confirmText))return;setBusy(true);setError('');try{setR(await fn());setNote('');}catch(e){setError(errorMessage(e));}finally{setBusy(false);}};
 if(loading&&!r)return <p className="muted">Đang tải chi tiết yêu cầu...</p>;
 if(!r)return <div className="error">{error||'Không tìm thấy yêu cầu.'}<div style={{marginTop:10}}><button className="btn ghost" onClick={load}>Thử lại</button> <Link className="btn ghost" to="/">Về trang chủ</Link></div></div>;
 const next={Assigned:'In Progress','In Progress':'Done'}[r.status];
 return <div><div className="page-heading"><div><p className="muted small"><Link to="/" className="text-link">Trang chủ</Link> / Chi tiết yêu cầu</p><h2>Yêu cầu #{r.id}</h2></div><Link to={user.role==='manager'?'/manage':user.role==='technician'?'/tasks':'/requests'} className="btn ghost">← Quay lại danh sách</Link></div>
 <div className="card request-detail-card"><div className="detail-title"><div><span className="muted small">MÃ YÊU CẦU #{r.id}</span><h2>{r.title}</h2></div><StatusBadge status={r.status} confirmedAt={r.confirmed_at}/></div><p className="detail-description">{r.description}</p>
 <div className="detail-meta"><div><span>Vị trí</span><strong>⌖ {r.location}</strong></div><div><span>Danh mục</span><strong>{({electric:'Điện',water:'Nước',furniture:'Nội thất',network:'Mạng / Internet',other:'Khác'})[r.category]||r.category}</strong></div><div><span>Ưu tiên</span><strong className={`priority priority-${r.priority}`}>{PRIORITY_TEXT[r.priority]||r.priority}</strong></div><div><span>Người gửi</span><strong>{r.created_by_name}</strong></div><div><span>Kỹ thuật viên</span><strong>{r.assigned_to_name||'Chưa phân công'}</strong></div><div><span>Ngày tạo</span><strong>{r.created_at}</strong></div></div>
 {r.image_path&&<a href={r.image_path} target="_blank" rel="noreferrer" className="evidence-link"><img className="photo" src={r.image_path} alt="Ảnh minh họa sự cố"/><span>Mở ảnh kích thước đầy đủ ↗</span></a>}
 </div>
 {error&&<div className="error" role="alert">{error}</div>}
 {reviewMessage && <p className="card review-feedback" role="status">{reviewMessage}</p>}
 {user.role === 'user' && user.id === r.created_by && r.status === 'Done' && !r.confirmed_at &&
  <CompletionReview request={r} onReload={load} onReviewed={(updated, decision) => {
    setR(updated);
    setReviewMessage(decision === 'confirm' ? 'Đã lưu xác nhận kết quả sửa chữa.' : 'Đã gửi yêu cầu kiểm tra lại trên phiếu này.');
  }} />}
 {user.role==='manager'&&['New','Assigned'].includes(r.status)&&<div className="card action-card"><h3>Thao tác quản lý</h3><p className="muted small">Chọn người phụ trách hoặc từ chối yêu cầu mới.</p><div className="row gap wrap"><select aria-label="Chọn kỹ thuật viên" value={techId} onChange={e=>setTechId(e.target.value)}><option value="">Chọn kỹ thuật viên...</option>{techs.map(t=><option key={t.id} value={t.id}>{t.fullName}</option>)}</select><button className="btn" disabled={!techId||busy} onClick={()=>run(()=>assignRequest(r.id,techId),`Phân công yêu cầu #${r.id} cho kỹ thuật viên đã chọn?`)}>{busy?'Đang xử lý...':'Phân công'}</button>{r.status==='New'&&<button className="btn danger" disabled={busy} onClick={()=>run(()=>changeStatus(r.id,'Rejected',note.trim()),`Bạn chắc chắn muốn từ chối yêu cầu #${r.id}?`)}>Từ chối</button>}</div>{r.status==='New'&&<label className="note-field">Lý do từ chối (nếu có)<textarea rows="2" maxLength="500" value={note} onChange={e=>setNote(e.target.value)} placeholder="Nhập lý do để người gửi hiểu quyết định..."/></label>}</div>}
 {user.role==='technician'&&next&&<div className="card action-card"><h3>Cập nhật công việc</h3><p className="muted small">Ghi chú sẽ được lưu trong lịch sử để người gửi và quản lý theo dõi.</p><label className="note-field">Ghi chú tiến độ<textarea rows="3" maxLength="500" value={note} onChange={e=>setNote(e.target.value)} placeholder={next==='Done'?'Mô tả cách đã khắc phục sự cố...':'Mô tả việc đang thực hiện...'}/></label><button className="btn" disabled={busy} onClick={()=>run(()=>changeStatus(r.id,next,note.trim()),`Xác nhận chuyển trạng thái sang “${STATUS_TEXT[next]}”?`)}>{busy?'Đang cập nhật...':next==='Done'?'✓ Đánh dấu hoàn thành':'▶ Bắt đầu xử lý'}</button></div>}
 <div className="card"><div className="section-title"><h3>Lịch sử xử lý</h3><span className="muted small">{r.history.length} hoạt động</span></div>{r.history.length===0?<p className="muted">Chưa có lịch sử.</p>:<ul className="timeline">{r.history.map(h=><li key={h.id}><div className="history-line"><StatusBadge status={h.new_status}/><strong>{historyLabel(h)}</strong></div>{h.note&&<p>{h.note}</p>}<span className="muted small">{h.changed_by_name} · {h.changed_at}</span></li>)}</ul>}</div>
 </div>;
}
