import { badRequest } from '../utils/errors.js';
import { pool } from '../config/db.js';
import { v2 as cloudinary } from 'cloudinary';
import fs from 'node:fs/promises';

// Upload controllers. File validation/storage happen in middleware/upload.js;
// these handlers shape responses and record metadata in the uploads table.
// When CLOUDINARY_URL (or CLOUDINARY_NAME/KEY/SECRET) is set, files are
// uploaded to Cloudinary and the secure URL is stored; otherwise local disk.

const cloudConfigured = Boolean(process.env.CLOUDINARY_URL || (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET));
if (cloudConfigured && !process.env.CLOUDINARY_URL) {
  cloudinary.config({ cloud_name: process.env.CLOUDINARY_CLOUD_NAME, api_key: process.env.CLOUDINARY_API_KEY, api_secret: process.env.CLOUDINARY_API_SECRET, secure: true });
}

async function uploadToCloud(filePath, folder) {
  const result = await cloudinary.uploader.upload(filePath, { folder: `neches-kitchen/${folder}`, resource_type: 'auto' });
  return result.secure_url;
}

async function recordUpload(req, kind, urlPath) {
  try {
    await pool.query(
      'INSERT INTO uploads(kind,filename,mime_type,size_bytes,url,uploaded_by) VALUES($1,$2,$3,$4,$5,$6)',
      [kind, req.file.filename, req.file.mimetype, req.file.size, urlPath, req.user?.sub || null]
    );
  } catch (err) {
    console.error('[uploads] metadata insert failed:', err.message);
  }
}

async function respond(req, res, kind, dir) {
  if (!req.file) throw badRequest('A file upload is required');
  let url = `/uploads/${dir}/${req.file.filename}`;
  if (cloudConfigured) {
    try {
      url = await uploadToCloud(req.file.path, dir);
      await fs.unlink(req.file.path).catch(() => {});
    } catch (err) {
      console.error('[uploads] cloudinary upload failed, using local file:', err.message);
    }
  }
  void recordUpload(req, kind, url);
  return res.status(201).json({ url, filename: req.file.filename, size: req.file.size, mimetype: req.file.mimetype, kind });
}

export async function uploadMenuImage(req, res) { return respond(req, res, 'menu-image', 'menu'); }
export async function uploadProfileImage(req, res) { return respond(req, res, 'profile-image', 'profile'); }
export async function uploadOutletImage(req, res) { return respond(req, res, 'outlet-image', 'outlet'); }
export async function uploadDocument(req, res) {
  if (!req.file) throw badRequest('A document file (field name: file) is required');
  return respond(req, res, 'document', 'docs');
}

export async function listUploads(_req, res) {
  const q = await pool.query('SELECT * FROM uploads ORDER BY created_at DESC LIMIT 200');
  return res.json(q.rows);
}
