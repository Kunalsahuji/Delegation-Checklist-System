const express = require('express');
const router = express.Router();
const searchController = require('./search.controller');
const { requireAuth } = require('../auth/middlewares/auth.middleware');

// GET /api/v1/search?q={query}&limit={limit}
router.get('/', requireAuth, searchController.globalSearch);

module.exports = router;
