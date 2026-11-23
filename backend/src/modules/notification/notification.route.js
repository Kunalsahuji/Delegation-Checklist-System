const express = require('express');
const router = express.Router();
const notificationController = require('./notification.controller');
const { requireAuth } = require('../auth/middlewares/auth.middleware');

router.get('/', requireAuth, notificationController.getNotifications);
router.post('/mark-read', requireAuth, notificationController.markNotificationsRead);

module.exports = router;
