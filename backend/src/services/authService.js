const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/database');
const { SECRET } = require('../middlewares/authMiddleware');

function login(email, password) {
  if (!SECRET) return { configurationError: true };
  const u = db.prepare('SELECT * FROM users WHERE email = ?').get(email || '');
  if (!u || !bcrypt.compareSync(password || '', u.password_hash)) return null;
  const token = jwt.sign({ id: u.id, role: u.role, fullName: u.full_name }, SECRET, { expiresIn: '8h' });
  return { token, user: publicUser(u) };
}

function publicUser(u) {
  return { id: u.id, fullName: u.full_name, email: u.email, role: u.role };
}

function getById(id) {
  const u = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  return u ? publicUser(u) : null;
}

module.exports = { login, getById };
