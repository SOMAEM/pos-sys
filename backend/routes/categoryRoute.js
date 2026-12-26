// LESSON 2 - STEP 5: Category routes
// PURPOSE: connect category URLs and protect modifications for admin only

// 1. Load Express Router, controllers, and auth middleware
const express = require('express');
const {getAllCategories, getCategory,createCategory,updateCategory,deleteCategory}= require('../controller/categoryController');
const {protect,requireAdmin} = require('../middleware/auth');

// 2. Create the category router
const router = express.Router();

router.use(protect); //protect all routes below this line

// 4. Routes for the collection (/api/v1/categories)
router.get('/',getAllCategories); //get all

router.use(requireAdmin); //require admin for all routes below this line

router.get('/:id',getCategory); // get one
router.post('/',createCategory); //create
router.put('/:id',updateCategory); //update 
router.delete('/:id',deleteCategory); //delete

module.exports = router; 