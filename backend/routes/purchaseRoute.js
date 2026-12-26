const {createPurchase,getAllPurchases,getPurchase} = require('../controller/purchaseController');
const express = require('express');
const router = express.Router();
const {protect} = require('../middleware/auth');

router.use(protect); //protect all routes below this line

router.route('/').get(getAllPurchases).post(createPurchase)
router.route('/:id').get(getPurchase)

module.exports = router