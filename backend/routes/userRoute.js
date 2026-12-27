//userRoute.js
const express = require('express');
const router = express.Router();
const userController = require('../controller/userController');
const { protect, requireAdmin } = require('../middleware/auth');

router.use(protect, requireAdmin);

router.post('/', userController.createUser);
router.get('/', userController.getAllUsers);
router.get('/:id', userController.findUserById);
router.put('/:id', userController.updateUser);

module.exports = router;