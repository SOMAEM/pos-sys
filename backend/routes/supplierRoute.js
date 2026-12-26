const express = require('express');
const router = express.Router();
const {getAllSupplier,createSupplier,updateSupplier,deleteSupplier} = require('../controller/supplierController');

router.get('/',getAllSupplier);
router.post('/',createSupplier);
router.put('/:id',updateSupplier);
router.delete('/:id',deleteSupplier);

module.exports = router;