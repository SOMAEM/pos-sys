// Build the public URL that the frontend can use to display the image
const buildImageUrl = (req, fileName) => {
  const host = req.get('host');

  return `${req.protocol}://${host}/public/uploads/${fileName}`;
};

// Send back the URL of the image that Multer saved on the server
const uploadImage = async (req, res) => {
  try {
    const noFileWasUploaded = !req.file;

    if (noFileWasUploaded) {
      return res.status(400).json({
        status: 'fail',
        message: 'Please choose an image file to upload',
      });
    }

    const imageUrl = buildImageUrl(req, req.file.filename);

    return res.status(200).json({
      status: 'success',
      data: { imageUrl },
    });
  } catch (error) {
    return res.status(500).json({
      status: 'fail',
      message: 'Error occurred while uploading the image',
    });
  }
};

module.exports = { uploadImage };
