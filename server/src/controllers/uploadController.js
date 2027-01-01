const uploadService = require('../services/uploadService');
const { ApiError } = require('../middleware/errorHandler');

async function uploadImage(req, res, next) {
  try {
    if (!req.file) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Validation failed.', ['image: a file is required.']);
    }
    const image = await uploadService.storeImage({
      buffer: req.file.buffer,
      contentType: req.file.mimetype,
      filename: req.file.originalname,
    });
    return res.status(201).json({ image });
  } catch (err) {
    return next(err);
  }
}

async function getImage(req, res, next) {
  try {
    const file = await uploadService.findImage(req.validatedParams.id);
    if (!file) {
      throw new ApiError(404, 'NOT_FOUND', 'Image not found.');
    }
    res.set('Content-Type', file.contentType || 'application/octet-stream');
    if (file.length) res.set('Content-Length', String(file.length));
    res.set('Cache-Control', 'public, max-age=86400, immutable');
    const stream = uploadService.openDownloadStream(req.validatedParams.id);
    stream.on('error', next);
    return stream.pipe(res);
  } catch (err) {
    return next(err);
  }
}

module.exports = { uploadImage, getImage };
