export const REQUEST_STATUSES = {
  New: { label: 'Mới gửi', tone: 'blue', icon: 'file' },
  Assigned: { label: 'Đã phân công', tone: 'purple', icon: 'list' },
  'In Progress': { label: 'Đang xử lý', tone: 'amber', icon: 'clock' },
  Done: { label: 'Hoàn thành', tone: 'green', icon: 'check' },
  Rejected: { label: 'Từ chối', tone: 'red', icon: 'close' },
};

export default function StatusBadge({ status, confirmedAt }) {
  if (status === 'Done' && confirmedAt !== undefined) {
    return confirmedAt
      ? <span className="badge tone-green">Đã xác nhận</span>
      : <span className="badge tone-blue">Chờ xác nhận</span>;
  }
  const info = REQUEST_STATUSES[status];
  return <span className={`badge tone-${info?.tone || 'neutral'}`}>{info?.label || status}</span>;
}
