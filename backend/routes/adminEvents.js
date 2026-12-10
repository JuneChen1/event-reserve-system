const express = require('express');
const adminEventsController = require('../controllers/adminEvents');
const router = express.Router();

// 掛在 /api/admin/events 底下，權限檢查（isAuth、isAdmin）由 routes/admin.js 統一處理
router.get('/', adminEventsController.getEvents);
router.post('/', adminEventsController.createEvent);
router.get('/:id', adminEventsController.getEvent);
router.put('/:id', adminEventsController.updateEvent);
router.patch('/:id/status', adminEventsController.updateEventStatus);
router.delete('/:id', adminEventsController.deleteEvent);
router.get('/:id/registrations', adminEventsController.getRegistrations);
router.get(
  '/:id/registrations/export',
  adminEventsController.exportRegistrations
);

module.exports = router;
