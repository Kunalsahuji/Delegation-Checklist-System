const express = require('express');
const router = express.Router();
const notificationController = require('./notification.controller');
const auth = require('../../middlewares/auth.middleware');

router.get('/', auth, notificationController.getNotifications);
router.post('/mark-read', auth, notificationController.markNotificationsRead);

module.exports = router;
