const svc = require('../services/requestService');

exports.assign = (req, res) => {
  const technicianId = req.body && req.body.technicianId;
  if (technicianId === undefined || !Number.isInteger(Number(technicianId)) || Number(technicianId) <= 0) {
    return res.status(400).json({ message: 'A valid technicianId is required' });
  }
  const r = svc.assign(Number(req.params.id), Number(technicianId), req.user);
  if (r.error) return res.status(r.error).json({ message: r.message });
  res.json(r.data);
};

exports.technicians = (req, res) => res.json(svc.technicians());
