const db = require('../config/database');

// who may move a request from one status to another
const TRANSITIONS = {
  manager: { New: ['Rejected'] },
  technician: { Assigned: ['In Progress'], 'In Progress': ['Done'] },
};

const BASE = `SELECT r.*, c.full_name AS created_by_name, t.full_name AS assigned_to_name
  FROM requests r
  JOIN users c ON c.id = r.created_by
  LEFT JOIN users t ON t.id = r.assigned_to`;

function transaction(work) {
  db.exec('BEGIN IMMEDIATE');
  try { const value = work(); db.exec('COMMIT'); return value; }
  catch (err) { db.exec('ROLLBACK'); throw err; }
}

function notify(userId, requestId, message) {
  db.prepare('INSERT INTO notifications (user_id, request_id, message) VALUES (?,?,?)').run(userId, requestId, message);
}

function log(requestId, oldStatus, newStatus, note, userId) {
  db.prepare('INSERT INTO request_history (request_id, old_status, new_status, note, changed_by) VALUES (?,?,?,?,?)')
    .run(requestId, oldStatus, newStatus, note, userId);
}

function list(user, status) {
  let where = '';
  const params = [];
  if (user.role === 'user') { where = 'WHERE r.created_by = ?'; params.push(user.id); }
  else if (user.role === 'technician') { where = 'WHERE r.assigned_to = ?'; params.push(user.id); }
  if (status) { where += (where ? ' AND' : 'WHERE') + ' r.status = ?'; params.push(status); }
  return db.prepare(`${BASE} ${where} ORDER BY r.id DESC`).all(...params);
}

function canView(user, r) {
  return user.role === 'manager' || (user.role === 'user' && r.created_by === user.id) ||
    (user.role === 'technician' && r.assigned_to === user.id);
}

function getById(id, user) {
  const r = db.prepare(`${BASE} WHERE r.id = ?`).get(id);
  if (!r) return { error: 404, message: 'Request not found' };
  if (!canView(user, r)) return { error: 403, message: 'You cannot view this request' };
  r.history = db.prepare(`SELECT h.*, u.full_name AS changed_by_name FROM request_history h
    JOIN users u ON u.id = h.changed_by WHERE h.request_id = ? ORDER BY h.id`).all(id);
  return { data: r };
}

function create(user, body, imagePath) {
  const id = transaction(() => {
    const info = db.prepare(`INSERT INTO requests (title, description, location, category, priority, image_path, created_by)
      VALUES (?,?,?,?,?,?,?)`).run(body.title.trim(), body.description.trim(), body.location.trim(),
      body.category, body.priority || 'medium', imagePath || null, user.id);
    const requestId = info.lastInsertRowid;
    log(requestId, null, 'New', 'Request created', user.id);
    db.prepare("SELECT id FROM users WHERE role = 'manager'").all()
      .forEach((m) => notify(m.id, requestId, `New request #${requestId}: ${body.title.trim()}`));
    return requestId;
  });
  return getById(id, user).data;
}

function assign(id, technicianId, manager) {
  const result = transaction(() => {
    const r = db.prepare('SELECT * FROM requests WHERE id = ?').get(id);
    if (!r) return { error: 404, message: 'Request not found' };
    if (!['New', 'Assigned'].includes(r.status)) return { error: 400, message: `Cannot assign a request in status ${r.status}` };
    const tech = db.prepare("SELECT * FROM users WHERE id = ? AND role = 'technician'").get(technicianId);
    if (!tech) return { error: 400, message: 'Technician not found' };
    if (r.assigned_to && r.assigned_to !== tech.id) notify(r.assigned_to, id, `Request #${id} was reassigned to another technician`);
    db.prepare("UPDATE requests SET assigned_to = ?, status = 'Assigned', updated_at = datetime('now') WHERE id = ?").run(tech.id, id);
    log(id, r.status, 'Assigned', `Assigned to ${tech.full_name}`, manager.id);
    notify(tech.id, id, `You were assigned request #${id}: ${r.title}`);
    notify(r.created_by, id, `Your request #${id} was assigned to ${tech.full_name}`);
    return { id };
  });
  if (result.error) return result;
  return getById(result.id, manager);
}

function changeStatus(id, newStatus, note, user) {
  const result = transaction(() => {
    const r = db.prepare('SELECT * FROM requests WHERE id = ?').get(id);
    if (!r) return { error: 404, message: 'Request not found' };
    if (user.role === 'technician' && r.assigned_to !== user.id) return { error: 403, message: 'This request is not assigned to you' };
    const allowed = (TRANSITIONS[user.role] || {})[r.status] || [];
    if (!allowed.includes(newStatus)) return { error: 400, message: `Cannot change ${r.status} -> ${newStatus} as ${user.role}` };
    db.prepare("UPDATE requests SET status = ?, updated_at = datetime('now') WHERE id = ?").run(newStatus, id);
    log(id, r.status, newStatus, note || '', user.id);
    notify(r.created_by, id, newStatus === 'Done'
      ? `Kỹ thuật viên đã báo hoàn thành yêu cầu #${id}. Vui lòng kiểm tra và xác nhận kết quả.`
      : `Your request #${id} is now ${newStatus}`);
    return { id };
  });
  if (result.error) return result;
  return getById(result.id, user);
}

function reviewCompletion(id, decision, completionId, note, user) {
  const result = transaction(() => {
    const request = db.prepare('SELECT * FROM requests WHERE id = ?').get(id);
    if (!request) return { error: 404, message: 'Không tìm thấy yêu cầu.' };
    if (user.role !== 'user' || request.created_by !== user.id) {
      return { error: 403, message: 'Chỉ người gửi yêu cầu mới được phản hồi kết quả.' };
    }
    // The last history row identifies the repair cycle even if a ticket is reopened and finished again quickly.
    const latest = db.prepare('SELECT id FROM request_history WHERE request_id = ? ORDER BY id DESC LIMIT 1').get(id);
    if (request.status !== 'Done' || request.confirmed_at || (latest?.id ?? 0) !== completionId) {
      return { error: 409, message: 'Kết quả sửa chữa đã thay đổi hoặc đã được xác nhận. Hãy tải lại phiếu.' };
    }

    if (decision === 'confirm') {
      db.prepare("UPDATE requests SET confirmed_at = datetime('now'), updated_at = datetime('now') WHERE id = ?").run(id);
      log(id, 'Done', 'Done', 'Người gửi xác nhận sự cố đã được khắc phục.', user.id);
      if (request.assigned_to) {
        notify(request.assigned_to, id, `Người gửi đã xác nhận kết quả sửa chữa của yêu cầu #${id}.`);
      }
    } else {
      const status = request.assigned_to ? 'In Progress' : 'New';
      db.prepare("UPDATE requests SET status = ?, updated_at = datetime('now') WHERE id = ?").run(status, id);
      log(id, 'Done', status, note, user.id);
      const message = `Người gửi yêu cầu kiểm tra lại phiếu #${id}: ${request.title}`;
      if (request.assigned_to) notify(request.assigned_to, id, message);
      db.prepare("SELECT id FROM users WHERE role = 'manager'").all()
        .forEach(manager => notify(manager.id, id, message));
    }
    return getById(id, user);
  });
  return result;
}

function stats() {
  const byStatus = db.prepare('SELECT status, COUNT(*) AS count FROM requests GROUP BY status').all();
  const byCategory = db.prepare('SELECT category, COUNT(*) AS count FROM requests GROUP BY category').all();
  const total = byStatus.reduce((s, x) => s + x.count, 0);
  return { total, byStatus, byCategory };
}

function technicians() {
  return db.prepare("SELECT id, full_name AS fullName FROM users WHERE role = 'technician'").all();
}

function notifications(userId) {
  return db.prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 20').all(userId);
}

function markAllRead(userId) {
  db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ?').run(userId);
}

function markRead(notificationId, userId) {
  const result = db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?').run(notificationId, userId);
  return result.changes > 0;
}

module.exports = { list, getById, create, assign, changeStatus, reviewCompletion, stats, technicians, notifications, markAllRead, markRead };
