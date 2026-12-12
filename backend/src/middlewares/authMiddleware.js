const jwt = require('jsonwebtoken');
// Development fallback keeps the demo/test setup simple; production must set a strong secret.
const SECRET = process.env.JWT_SECRET || (process.env.NODE_ENV === 'production' ? null : require('node:crypto').randomBytes(32).toString('hex'));

function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Missing token' });
  if (!SECRET) return res.status(500).json({ message: 'Server authentication is not configured' });
  try {
    req.user = jwt.verify(token, SECRET, { algorithms: ['HS256'] });
    next();
  } catch {
    res.status(401).json({ message: 'Invalid or expired token' });
  }
}

module.exports = { auth, SECRET };

