const express = require('express');
const {getAllCounter} = require('../controller/counterController');
const {protect,requireAdmin} = require('../middleware/auth');

const router = express.Router();

router.use(protect,requireAdmin);
router.get('/',getAllCounter);

module.exports = router;