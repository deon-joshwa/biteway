const mongoose = require('mongoose');

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SIZE = 2 * 1024 * 1024; // 2MB

function bucket() {
  return new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: 'images' });
}

async function storeImage({ buffer, contentType, filename }) {
  const gridfs = bucket();
  const uploadStream = gridfs.openUploadStream(filename || 'image', { contentType });
  await new Promise((resolve, reject) => {
    uploadStream.on('error', reject);
    uploadStream.on('finish', resolve);
    uploadStream.end(buffer);
  });
  const id = uploadStream.id;
  return {
    id: String(id),
    url: `/api/uploads/${id}`,
    contentType,
    size: buffer.length,
  };
}

async function fetchAndStoreImageFromUrl(url) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout
  
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; BiteWay/1.0)',
      },
    });
    clearTimeout(timeoutId);
    
    if (!response.ok) {
      throw new Error(`Failed to fetch image: ${response.status} ${response.statusText}`);
    }
    
    const contentType = response.headers.get('content-type');
    if (!contentType || !ALLOWED_TYPES.includes(contentType)) {
      throw new Error(`Invalid image type: ${contentType}. Must be JPEG, PNG, or WebP.`);
    }
    
    const contentLength = response.headers.get('content-length');
    if (contentLength && Number(contentLength) > MAX_SIZE) {
      throw new Error(`Image too large: ${contentLength} bytes. Maximum is ${MAX_SIZE} bytes.`);
    }
    
    const buffer = Buffer.from(await response.arrayBuffer());
    
    if (buffer.length > MAX_SIZE) {
      throw new Error(`Image too large: ${buffer.length} bytes. Maximum is ${MAX_SIZE} bytes.`);
    }
    
    // Extract filename from URL or generate one
    let filename = 'fetched-image';
    try {
      const urlObj = new URL(url);
      const pathname = urlObj.pathname;
      const lastSlash = pathname.lastIndexOf('/');
      if (lastSlash !== -1 && lastSlash < pathname.length - 1) {
        filename = pathname.substring(lastSlash + 1);
        // Remove query parameters
        const queryIdx = filename.indexOf('?');
        if (queryIdx !== -1) filename = filename.substring(0, queryIdx);
      }
    } catch {
      // Ignore URL parsing errors, use default filename
    }
    
    // Ensure filename has an extension
    if (!filename.includes('.')) {
      const extMap = {
        'image/jpeg': '.jpg',
        'image/png': '.png',
        'image/webp': '.webp',
      };
      filename += extMap[contentType] || '.jpg';
    }
    
    return storeImage({ buffer, contentType, filename });
  } finally {
    clearTimeout(timeoutId);
  }
}

module.exports = { storeImage, findImage, openDownloadStream, fetchAndStoreImageFromUrl };

async function findImage(id) {
  const files = await bucket().find({ _id: new mongoose.Types.ObjectId(id) }).toArray();
  return files[0] || null;
}

function openDownloadStream(id) {
  return bucket().openDownloadStream(new mongoose.Types.ObjectId(id));
}

module.exports = { storeImage, findImage, openDownloadStream };
