const authService = require('../services/authService');

exports.login = (req, res) => {
  const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
  if (typeof body.email !== 'string' || body.email.trim().length > 254 || typeof body.password !== 'string' || body.password.length > 200) {
    return res.status(400).json({ message: 'Email and password are required' });
  }
  const result = authService.login(body.email.trim(), body.password);
  if (result?.configurationError) return res.status(500).json({ message: 'Server authentication is not configured' });
  if (!result) return res.status(401).json({ message: 'Wrong email or password' });
  res.json(result);
};

exports.me = (req, res) => {
  const user = authService.getById(req.user.id);
  if (!user) return res.status(404).json({ message: 'User not found' });
  res.json(user);
};
