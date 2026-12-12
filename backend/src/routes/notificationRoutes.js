const router = require('express').Router();
const ctrl = require('../controllers/requestController');
const { auth } = require('../middlewares/authMiddleware');

router.use(auth);
router.get('/', ctrl.notifications);
router.patch('/read-all', ctrl.markAllRead);
router.patch('/:id/read', ctrl.markRead);

module.exports = router;
