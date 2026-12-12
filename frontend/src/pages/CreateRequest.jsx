import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createRequest } from '../services/requestService';
import { errorMessage } from '../services/api';
const CATEGORIES=[['electric','Điện'],['water','Nước'],['furniture','Nội thất'],['network','Mạng / Internet'],['other','Khác']];
export default function CreateRequest(){
 const navigate=useNavigate();const [form,setForm]=useState({title:'',description:'',location:'',category:'electric',priority:'medium'});const [image,setImage]=useState(null);const [preview,setPreview]=useState('');const [error,setError]=useState('');const [saving,setSaving]=useState(false);
 const set=k=>e=>setForm(p=>({...p,[k]:e.target.value}));
 const chooseImage=e=>{const f=e.target.files?.[0];setError('');if(!f){setImage(null);setPreview('');return;}if(!['image/jpeg','image/png','image/webp'].includes(f.type)){setImage(null);setPreview('');setError('Vui lòng chọn ảnh JPG, PNG hoặc WEBP.');e.target.value='';return;}if(f.size>2*1024*1024){setImage(null);setPreview('');setError('Ảnh vượt quá 2 MB. Hãy chọn ảnh nhỏ hơn.');e.target.value='';return;}setImage(f);setPreview(URL.createObjectURL(f));};
 const submit=async e=>{e.preventDefault();setError('');if(form.title.trim().length<5){setError('Tiêu đề cần ít nhất 5 ký tự.');return;}if(form.description.trim().length<10){setError('Mô tả cần ít nhất 10 ký tự để kỹ thuật viên hiểu vấn đề.');return;}if(!form.location.trim()){setError('Vui lòng nhập vị trí cụ thể (tòa nhà, tầng, phòng).');return;}const fd=new FormData();Object.entries(form).forEach(([k,v])=>fd.append(k,v.trim()));if(image)fd.append('image',image);setSaving(true);try{const r=await createRequest(fd);navigate(`/requests/${r.id}`);}catch(err){setError(errorMessage(err));}finally{setSaving(false);}};
 return <div><div className="page-heading"><div><h2>Tạo yêu cầu sửa chữa</h2><p className="muted">Mô tả rõ sự cố và vị trí để bộ phận kỹ thuật xử lý nhanh hơn.</p></div><Link to="/requests" className="btn ghost">← Yêu cầu của tôi</Link></div>
 <form className="card form request-form" onSubmit={submit}>
 <div className="form-step"><span className="step-number">1</span><div><h3>Thông tin sự cố</h3><p className="muted small">Các trường có dấu * là bắt buộc.</p></div></div>
 <label>Tiêu đề sự cố *<input maxLength="100" value={form.title} onChange={set('title')} placeholder="Ví dụ: Máy chiếu phòng A2-301 không lên nguồn" required/><small className="field-hint">{form.title.length}/100 ký tự · Nêu ngắn gọn sự cố</small></label>
 <label>Mô tả chi tiết *<textarea rows="5" maxLength="1500" value={form.description} onChange={set('description')} placeholder="Sự cố xảy ra khi nào? Đã thử cách nào? Có ảnh hưởng đến lớp học không?" required/><small className="field-hint">{form.description.length}/1500 ký tự</small></label>
 <label>Vị trí cụ thể *<input maxLength="160" value={form.location} onChange={set('location')} placeholder="Tòa A · Tầng 3 · Phòng 301" required/><small className="field-hint">Ghi rõ tòa nhà, tầng và số phòng nếu có.</small></label>
 <div className="row gap form-selects"><label>Danh mục<select value={form.category} onChange={set('category')}>{CATEGORIES.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label><label>Mức độ ưu tiên<select value={form.priority} onChange={set('priority')}><option value="low">Thấp — có thể chờ</option><option value="medium">Trung bình — cần xử lý</option><option value="high">Cao — ảnh hưởng hoạt động</option></select></label></div>
 <div className="form-step"><span className="step-number">2</span><div><h3>Ảnh minh họa (không bắt buộc)</h3><p className="muted small">Ảnh giúp kỹ thuật viên xác định vấn đề nhanh hơn.</p></div></div>
 <label className="upload-box"><span className="upload-symbol">＋</span><strong>{image?image.name:'Chọn ảnh sự cố'}</strong><span className="field-hint">JPG, PNG hoặc WEBP · tối đa 2 MB</span><input type="file" accept="image/jpeg,image/png,image/webp" onChange={chooseImage}/></label>{preview&&<div className="image-preview"><img src={preview} alt="Xem trước ảnh sự cố"/><button type="button" className="btn ghost" onClick={()=>{setImage(null);setPreview('');}}>Xóa ảnh</button></div>}
 {error&&<div className="error" role="alert">{error}</div>}
 <div className="form-actions"><Link to="/requests" className="btn ghost">Hủy</Link><button className="btn" type="submit" disabled={saving}>{saving?'Đang gửi yêu cầu...':'Gửi yêu cầu'}</button></div>
 </form></div>;
}
