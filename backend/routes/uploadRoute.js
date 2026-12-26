// LESSON 2 - EXTRA: Upload routes
// PURPOSE: allow signed-in admins to upload one product image

// 1. Load Express Router, the upload middleware, controller, and auth middleware
const express = require('express');
const uploadImageFile = require('../middleware/upload');
const { uploadImage } = require('../controller/uploadController');
const { protect, requireAdmin } = require('../middleware/auth');

// 2. Create the upload router
const router = express.Router();

// 3. Read one image from the "image" field and report upload errors as JSON
const readSingleImage = (req, res, next) => {
  uploadImageFile.single('image')(req, res, (error) => {
    if (!error) {
      return next();
    }

    const isFileTooLarge = error.code === 'LIMIT_FILE_SIZE';
    const message = isFileTooLarge
      ? 'The image is too large. Maximum size is 2 MB'
      : error.message;

    return res.status(400).json({ status: 'fail', message });
  });
};

// 4. Only signed-in admins may upload
router.post('/', protect, requireAdmin, readSingleImage, uploadImage);

// 5. Export the router for index.js
module.exports = router;
