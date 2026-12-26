const {getAllCustomer,getCustomer,createCustomer,updateCustomer,deleteCustomer} = require('../controller/customerController');
const {protect} = require('../middleware/auth');
const express = require('express');
const router = express.Router();

router.use(protect); //protect all routes below this line

//define route
router.get('/',getAllCustomer);
router.get('/:id',getCustomer);
router.post('/',createCustomer);
router.put('/:id',updateCustomer);
router.delete('/:id',deleteCustomer);

module.exports = router;