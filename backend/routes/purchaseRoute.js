const {createPurchase,getAllPurchases,getPurchase} = require('../controller/purchaseController');
const express = require('express');
const router = express.Router();
const {protect, requireAdmin} = require('../middleware/auth');

router.use(protect, requireAdmin); // protect and restrict all purchase routes

router.route('/').get(getAllPurchases).post(createPurchase)
router.route('/:id').get(getPurchase)

module.exports = router