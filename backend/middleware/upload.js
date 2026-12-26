// LESSON 2 - EXTRA: Image upload middleware
// PURPOSE: save uploaded product images into backend/public/uploads

// 1. Load multer, path, and fs
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// 2. The folder where every uploaded image is saved
const UPLOAD_DIRECTORY = path.join(__dirname, '../public/uploads');

// 3. Create the folder if it does not exist yet
fs.mkdirSync(UPLOAD_DIRECTORY, { recursive: true });

// 4. Build a unique file name so an existing image is never overwritten
const createUniqueFileName = (originalName) => {
  const extension = path.extname(originalName).toLowerCase();
  const timestamp = Date.now();
  const randomNumber = Math.round(Math.random() * 1e9);

  return `${timestamp}-${randomNumber}${extension}`;
};

// 5. Tell Multer WHERE to save the file and HOW to name it
const storage = multer.diskStorage({
  destination: (req, file, callback) => {
    callback(null, UPLOAD_DIRECTORY);
  },
  filename: (req, file, callback) => {
    callback(null, createUniqueFileName(file.originalname));
  },
});

// 6. Accept only image files
const onlyAllowImages = (req, file, callback) => {
  const isImage = file.mimetype.startsWith('image/');

  if (!isImage) {
    const error = new Error('Only image files are allowed');
    error.statusCode = 400;
    return callback(error, false);
  }

  callback(null, true);
};

// 7. Maximum allowed size per image: 2 MB
const MAX_IMAGE_SIZE_IN_BYTES = 2 * 1024 * 1024;

// 8. Create and export the upload middleware
const uploadImageFile = multer({
  storage,
  fileFilter: onlyAllowImages,
  limits: { fileSize: MAX_IMAGE_SIZE_IN_BYTES },
});

module.exports = uploadImageFile;
