import { useState } from 'react';
import { reviewCompletion } from '../services/requestService';
import { errorMessage } from '../services/api';

export default function CompletionReview({ request, onReviewed, onReload }) {
  const [showReason, setShowReason] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function submit(decision) {
    setError(null);
    setBusy(true);
    try {
      const completionId = request.history.at(-1)?.id ?? 0;
      const updated = await reviewCompletion(request.id, decision, completionId, note.trim());
      onReviewed(updated, decision);
    } catch (cause) {
      setError({ message: errorMessage(cause), stale: cause.response?.status === 409 });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card action-card" aria-labelledby="completion-review-title">
      <h3 id="completion-review-title">Kiểm tra kết quả sửa chữa</h3>
      <p className="muted">Kỹ thuật viên đã báo hoàn thành. Hãy xác nhận nếu sự cố đã được khắc phục hoặc mô tả lỗi còn tồn tại.</p>
      {error && <div className="error" role="alert">
        {error.message}
        {error.stale && <button type="button" className="btn ghost" disabled={busy} onClick={async () => {
          setBusy(true);
          await onReload();
          setBusy(false);
          setError(null);
        }}>Tải lại phiếu</button>}
      </div>}
      {showReason ? (
        <form onSubmit={event => { event.preventDefault(); submit('reopen'); }}>
          <label className="note-field">Lỗi còn tồn tại
            <textarea autoFocus rows="3" required maxLength={500} value={note} disabled={busy} onChange={event => setNote(event.target.value)} placeholder="Ví dụ: Máy chiếu đã lên nguồn nhưng vẫn không hiện hình." />
          </label>
          <div className="request-card-actions">
            <button className="btn" type="submit" disabled={busy || error?.stale || !note.trim()}>{busy ? 'Đang gửi…' : 'Gửi yêu cầu kiểm tra lại'}</button>
            <button className="btn ghost" type="button" disabled={busy} onClick={() => setShowReason(false)}>Quay lại</button>
          </div>
        </form>
      ) : (
        <div className="request-card-actions">
          <button className="btn" type="button" disabled={busy || error?.stale} onClick={() => {
            if (window.confirm('Xác nhận sự cố đã được khắc phục?')) submit('confirm');
          }}>{busy ? 'Đang xác nhận…' : 'Xác nhận đã sửa xong'}</button>
          <button className="btn ghost" type="button" disabled={busy || error?.stale} onClick={() => setShowReason(true)}>Yêu cầu kiểm tra lại</button>
        </div>
      )}
    </section>
  );
}
