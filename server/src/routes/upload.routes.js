const express = require('express');
const multer = require('multer');
const { validate } = require('../middleware/validate');
const { auth } = require('../middleware/auth');
const { requireRole } = require('../middleware/requireRole');
const { idParamSchema } = require('../validators/common');
const { ApiError } = require('../middleware/errorHandler');
const uploadController = require('../controllers/uploadController');

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (ALLOWED_TYPES.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new ApiError(400, 'VALIDATION_ERROR', 'Image must be JPEG, PNG or WebP.'));
    }
  },
});

function singleImage(req, res, next) {
  upload.single('image')(req, res, (err) => {
    if (!err) return next();
    if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
      return next(new ApiError(400, 'VALIDATION_ERROR', 'Image must be at most 2MB.'));
    }
    return next(err);
  });
}

const router = express.Router();

router.post('/images', auth, requireRole('admin', 'restaurant_staff'), singleImage, uploadController.uploadImage);
router.post('/images/fetch', auth, requireRole('admin', 'restaurant_staff'), uploadController.fetchImageFromUrl);
router.get('/:id', validate(idParamSchema, 'params'), uploadController.getImage);

module.exports = router;
