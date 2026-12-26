const express = require('express')
const router = express.Router()
const {getAllProduct,createProduct,updateProduct,deleteProduct} = require('../controller/productController')
const {protect,requireAdmin} = require('../middleware/auth')

router.use(protect); //protect all routes below this line
router.get('/',getAllProduct);

router.use(requireAdmin); //protect all routes below this line for admin only
router.post('/',createProduct);
router.put('/:id',updateProduct);
router.delete('/:id',deleteProduct);

module.exports = router