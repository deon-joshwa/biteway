const mongoose = require('mongoose');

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

async function findImage(id) {
  const files = await bucket().find({ _id: new mongoose.Types.ObjectId(id) }).toArray();
  return files[0] || null;
}

function openDownloadStream(id) {
  return bucket().openDownloadStream(new mongoose.Types.ObjectId(id));
}

module.exports = { storeImage, findImage, openDownloadStream };
