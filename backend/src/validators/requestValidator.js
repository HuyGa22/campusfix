const fs = require('fs');
const CATEGORIES = ['electric', 'water', 'furniture', 'network', 'other'];
const PRIORITIES = ['low', 'medium', 'high'];

function validateCreate(req, res, next) {
  const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
  const { title, description, location, category, priority } = body;
  const errors = [];
  if (typeof title !== 'string' || title.trim().length < 5) errors.push('title must have at least 5 characters');
  else if (title.trim().length > 120) errors.push('title must be 120 characters or fewer');
  if (typeof description !== 'string' || description.trim().length < 10) errors.push('description must have at least 10 characters');
  else if (description.trim().length > 4000) errors.push('description must be 4000 characters or fewer');
  if (typeof location !== 'string' || !location.trim()) errors.push('location is required');
  else if (location.trim().length > 180) errors.push('location must be 180 characters or fewer');
  if (!CATEGORIES.includes(category)) errors.push('category is invalid');
  if (priority !== undefined && !PRIORITIES.includes(priority)) errors.push('priority is invalid');
  if (errors.length) {
    if (req.file?.path) fs.promises.unlink(req.file.path).catch(() => {});
    return res.status(400).json({ message: 'Validation failed', errors });
  }
  req.body = { ...body, title: title.trim(), description: description.trim(), location: location.trim() };
  next();
}

module.exports = { validateCreate, CATEGORIES, PRIORITIES };
