const express = require('express');
const router = express.Router();
const searchController = require('./search.controller');
const auth = require('../../middlewares/auth.middleware');

// GET /api/v1/search?q={query}&limit={limit}
router.get('/', auth, searchController.globalSearch);

module.exports = router;
