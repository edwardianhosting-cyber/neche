import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { uploadMenuImage, uploadProfileImage, uploadOutletImage, uploadDocument, listUploads } from '../controllers/uploadsController.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';
import { createImageUpload, singleImageUpload, createDocumentUpload, singleDocumentUpload } from '../middleware/upload.js';

const backendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const uploadsRoot = path.join(backendRoot, 'uploads');
export const menuUploadsDir = path.join(uploadsRoot, 'menu');
export const profileUploadsDir = path.join(uploadsRoot, 'profile');
export const outletUploadsDir = path.join(uploadsRoot, 'outlet');
export const docUploadsDir = path.join(uploadsRoot, 'docs');
for (const dir of [menuUploadsDir, profileUploadsDir, outletUploadsDir, docUploadsDir]) {
  fs.mkdirSync(dir, { recursive: true });
}

const r = Router();
const STAFF_WRITE = requireRole('super-admin', 'boss');
const MENU_WRITE = requireRole('super-admin', 'boss', 'chef');

r.get('/', requireAuth, STAFF_WRITE, asyncHandler(listUploads));
r.post(
  '/menu-image',
  requireAuth,
  MENU_WRITE,
  singleImageUpload(createImageUpload(menuUploadsDir)),
  asyncHandler(uploadMenuImage)
);
r.post(
  '/profile-image',
  requireAuth,
  singleImageUpload(createImageUpload(profileUploadsDir)),
  asyncHandler(uploadProfileImage)
);
r.post(
  '/outlet-image',
  requireAuth,
  STAFF_WRITE,
  singleImageUpload(createImageUpload(outletUploadsDir)),
  asyncHandler(uploadOutletImage)
);
r.post(
  '/document',
  requireAuth,
  STAFF_WRITE,
  singleDocumentUpload(createDocumentUpload(docUploadsDir)),
  asyncHandler(uploadDocument)
);
export default r;
