import multer from 'multer';
import { ApiError } from '../utils/errors.js';

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;
export const ALLOWED_IMAGE_TYPES = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};
export const ALLOWED_DOCUMENT_TYPES = {
  'application/pdf': '.pdf',
  'application/msword': '.doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
  'text/plain': '.txt',
};

// Pure validator (unit-testable): returns an error message or null.
export function validateImageFile({ mimetype, size }) {
  if (!ALLOWED_IMAGE_TYPES[mimetype]) return 'Only JPEG, PNG or WebP images are allowed';
  if (size > MAX_IMAGE_BYTES) return 'Image must be 5MB or smaller';
  return null;
}

// Secure single-image upload for menu items. The caller provides the
// storage directory (resolved in config/routes so the middleware stays pure).
export function createImageUpload(storageDir) {
  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, storageDir),
    filename: (_req, file, cb) => {
      const ext = ALLOWED_IMAGE_TYPES[file.mimetype] || '.jpg';
      const safe = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}${ext}`;
      cb(null, safe);
    },
  });
  return multer({
    storage,
    limits: { fileSize: MAX_IMAGE_BYTES, files: 1 },
    fileFilter: (_req, file, cb) => {
      if (!ALLOWED_IMAGE_TYPES[file.mimetype]) {
        return cb(new ApiError(400, 'Only JPEG, PNG or WebP images are allowed'));
      }
      return cb(null, true);
    },
  });
}

// Wrap multer so upload errors become JSON ApiErrors handled centrally.
export function singleImageUpload(upload) {
  return (req, res, next) => {
    upload.single('image')(req, res, (err) => {
      if (!err) return next();
      if (err instanceof multer.MulterError) {
        const message = err.code === 'LIMIT_FILE_SIZE' ? 'Image must be 5MB or smaller' : `Upload failed: ${err.message}`;
        return next(new ApiError(400, message));
      }
      return next(err);
    });
  };
}

// Generic validated single-file upload (business documents). Filenames are
// generated server-side; user-supplied names are never trusted.
export function createDocumentUpload(storageDir) {
  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, storageDir),
    filename: (_req, file, cb) => {
      const ext = ALLOWED_DOCUMENT_TYPES[file.mimetype] || '.pdf';
      cb(null, `${Date.now()}-${Math.random().toString(36).slice(2, 10)}${ext}`);
    },
  });
  return multer({
    storage,
    limits: { fileSize: MAX_DOCUMENT_BYTES, files: 1 },
    fileFilter: (_req, file, cb) => {
      if (!ALLOWED_DOCUMENT_TYPES[file.mimetype]) {
        return cb(new ApiError(400, 'Only PDF, DOC, DOCX or TXT documents are allowed'));
      }
      return cb(null, true);
    },
  });
}

export function singleDocumentUpload(upload) {
  return (req, res, next) => {
    upload.single('file')(req, res, (err) => {
      if (!err) return next();
      if (err instanceof multer.MulterError) {
        const message = err.code === 'LIMIT_FILE_SIZE' ? 'Document must be 10MB or smaller' : `Upload failed: ${err.message}`;
        return next(new ApiError(400, message));
      }
      return next(err);
    });
  };
}
