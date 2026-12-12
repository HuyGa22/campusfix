const router = require('express').Router();
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const multer = require('multer');
const ctrl = require('../controllers/requestController');
const assignCtrl = require('../controllers/assignmentController');
const { auth } = require('../middlewares/authMiddleware');
const requireRole = require('../middlewares/roleMiddleware');
const { validateCreate } = require('../validators/requestValidator');

const MIME_EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };
const upload = multer({
  storage: multer.diskStorage({
    destination: path.join(__dirname, '../uploads'),
    filename: (req, file, cb) => cb(null, `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${MIME_EXT[file.mimetype] || '.upload'}`),
  }),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => MIME_EXT[file.mimetype] ? cb(null, true) : cb(new multer.MulterError('LIMIT_UNEXPECTED_FILE', 'image')),
});

async function verifyImage(req, res, next) {
  if (!req.file) return next();
  try {
    const data = await fs.promises.readFile(req.file.path);
    const valid = (req.file.mimetype === 'image/jpeg' && data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) ||
      (req.file.mimetype === 'image/png' && data.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) ||
      (req.file.mimetype === 'image/webp' && data.toString('ascii', 0, 4) === 'RIFF' && data.toString('ascii', 8, 12) === 'WEBP');
    if (!valid) {
      await fs.promises.unlink(req.file.path).catch(() => {});
      return res.status(400).json({ message: 'Uploaded file is not a valid JPEG, PNG, or WEBP image' });
    }
    next();
  } catch (err) { next(err); }
}

router.use(auth);
router.get('/', ctrl.list);
router.post('/', requireRole('user'), upload.single('image'), verifyImage, validateCreate, ctrl.create);
router.get('/stats', requireRole('manager'), ctrl.stats);
router.get('/technicians', requireRole('manager'), assignCtrl.technicians);
router.get('/:id', ctrl.get);
router.patch('/:id/assign', requireRole('manager'), assignCtrl.assign);
router.patch('/:id/status', requireRole('manager', 'technician'), ctrl.changeStatus);
router.patch('/:id/review', requireRole('user'), ctrl.reviewCompletion);
module.exports = router;
