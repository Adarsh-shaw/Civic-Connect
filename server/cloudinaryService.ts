import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

const ALLOWED_MIME_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const MAX_BYTES = 8 * 1024 * 1024; // 8 MB

export const UPLOADS_DIR = path.resolve(process.cwd(), 'data', 'uploads');

export interface UploadResult {
  imageUrl: string;
  storageMode: 'cloudinary' | 'local-demo';
  cloudinaryPublicId?: string;
  notice?: string;
}

function ensureUploadsDir() {
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

function isCloudinaryConfigured(): boolean {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME?.trim() &&
      process.env.CLOUDINARY_API_KEY?.trim() &&
      process.env.CLOUDINARY_API_SECRET?.trim()
  );
}

export function getCloudinaryStatus() {
  return {
    configured: isCloudinaryConfigured(),
    cloudName: process.env.CLOUDINARY_CLOUD_NAME?.trim() ? 'Configured' : 'Not configured (Local demo storage active)',
  };
}

export async function uploadComplaintImage(dataUrl: string): Promise<UploadResult> {
  const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match) {
    throw new Error('Invalid image format. Upload a JPEG, PNG, or WebP photograph.');
  }

  const mimeType = match[1].toLowerCase();
  const ext = ALLOWED_MIME_TYPES[mimeType];
  if (!ext) {
    throw new Error('Unsupported image type. Allowed formats: JPEG, PNG, WebP.');
  }

  const base64Data = match[2];
  const byteLength = Buffer.byteLength(base64Data, 'base64');
  if (byteLength > MAX_BYTES) {
    throw new Error('Image exceeds the 8 MB upload limit.');
  }

  if (isCloudinaryConfigured()) {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME!.trim();
    const apiKey = process.env.CLOUDINARY_API_KEY!.trim();
    const apiSecret = process.env.CLOUDINARY_API_SECRET!.trim();
    const timestamp = Math.floor(Date.now() / 1000);
    const folder = 'civic_connect/complaints';

    const paramsToSign = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
    const signature = crypto.createHash('sha1').update(paramsToSign).digest('hex');

    const form = new URLSearchParams();
    form.append('file', dataUrl);
    form.append('api_key', apiKey);
    form.append('timestamp', String(timestamp));
    form.append('folder', folder);
    form.append('signature', signature);

    const response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
    });

    if (!response.ok) {
      const errBody = await response.text();
      throw new Error(`Cloudinary upload failed (${response.status}): ${errBody.slice(0, 180)}`);
    }

    const payload = (await response.json()) as { secure_url?: string; public_id?: string };
    if (!payload.secure_url) {
      throw new Error('Cloudinary response did not include a secure image URL.');
    }

    // Apply automatic format and quality delivery optimization
    const optimizedUrl = payload.secure_url.replace('/upload/', '/upload/f_auto,q_auto,w_1200/');

    return {
      imageUrl: optimizedUrl,
      storageMode: 'cloudinary',
      cloudinaryPublicId: payload.public_id,
    };
  }

  // Local demo storage fallback (writes safely confined inside data/uploads/)
  ensureUploadsDir();
  const filename = `${crypto.randomUUID()}.${ext}`;
  const targetPath = path.resolve(UPLOADS_DIR, filename);
  if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
    throw new Error('Invalid upload target path.');
  }

  fs.writeFileSync(targetPath, Buffer.from(base64Data, 'base64'));
  return {
    imageUrl: `/api/uploads/${filename}`,
    storageMode: 'local-demo',
    notice: 'Cloudinary credentials not set — stored in local demonstration media storage.',
  };
}

export function resolveSafeUploadPath(requestedFilename: string): string | null {
  if (!/^[a-f0-9-]+\.(jpg|png|webp)$/i.test(requestedFilename)) {
    return null;
  }
  const resolved = path.resolve(UPLOADS_DIR, requestedFilename);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
    return null;
  }
  return resolved;
}
