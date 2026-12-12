const svc = require('../services/requestService');

const send = (res, r, okStatus = 200) =>
  r.error ? res.status(r.error).json({ message: r.message }) : res.status(okStatus).json(r.data || r);

exports.list = (req, res) => res.json(svc.list(req.user, req.query.status));
exports.get = (req, res) => send(res, svc.getById(Number(req.params.id), req.user));
exports.stats = (req, res) => res.json(svc.stats());

exports.create = (req, res) => {
  const imagePath = req.file ? `/uploads/${req.file.filename}` : null;
  res.status(201).json(svc.create(req.user, req.body, imagePath));
};

exports.changeStatus = (req, res) => {
  const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
  if (typeof body.status !== 'string') return res.status(400).json({ message: 'A valid status is required' });
  if (body.note !== undefined && typeof body.note !== 'string') return res.status(400).json({ message: 'note must be a string' });
  send(res, svc.changeStatus(Number(req.params.id), body.status, body.note, req.user));
};

exports.reviewCompletion = (req, res) => {
  const id = Number(req.params.id);
  const { decision, completionId, note = '' } = req.body || {};
  if (!Number.isSafeInteger(id) || id < 1 || !Number.isSafeInteger(completionId) || completionId < 0 ||
      !['confirm', 'reopen'].includes(decision)) {
    return res.status(400).json({ message: 'Thông tin xác nhận kết quả không hợp lệ.' });
  }
  if (typeof note !== 'string' || note.length > 500 || (decision === 'reopen' && !note.trim())) {
    return res.status(400).json({ message: 'Vui lòng mô tả lỗi còn tồn tại trong tối đa 500 ký tự.' });
  }
  send(res, svc.reviewCompletion(id, decision, completionId, note.trim(), req.user));
};

exports.notifications = (req, res) => res.json(svc.notifications(req.user.id));
exports.markAllRead = (req, res) => { svc.markAllRead(req.user.id); res.json({ ok: true }); };
exports.markRead = (req, res) => { const id = Number(req.params.id); if (!Number.isInteger(id) || id < 1) return res.status(400).json({ message: 'Invalid notification id' }); const result = svc.markRead(id, req.user.id); if (!result) return res.status(404).json({ message: 'Notification not found' }); res.json({ ok: true }); };
