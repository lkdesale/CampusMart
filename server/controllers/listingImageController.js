const crypto = require('crypto');
const mongoose = require('mongoose');
const sharp = require('sharp');
const asyncHandler = require('../middleware/asyncHandler');

const BUCKET_NAME = 'listingImages';
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_IMAGE_PIXELS = 40_000_000;
const MAX_PENDING_IMAGES = 10;
const UNCLAIMED_IMAGE_TTL_MS = 24 * 60 * 60 * 1000;
const CLEANUP_LOCK_STALE_MS = 5 * 60 * 1000;
const CLEANUP_INTERVAL_MS = 15 * 60 * 1000;
const FORMATS = {
  jpeg: { contentType: 'image/jpeg', extension: 'jpg' },
  png: { contentType: 'image/png', extension: 'png' },
  webp: { contentType: 'image/webp', extension: 'webp' },
};

let expiryIndexPromise;
let cleanupTimer;

function getBucket() {
  return new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
    bucketName: BUCKET_NAME,
  });
}

function getFiles() {
  return mongoose.connection.db.collection(`${BUCKET_NAME}.files`);
}

function getImageId(imageUrl) {
  const match = /^\/api\/listing-images\/([a-f\d]{24})$/i.exec(imageUrl || '');
  return match ? new mongoose.Types.ObjectId(match[1]) : null;
}

function ensureExpiryIndex() {
  if (!expiryIndexPromise) {
    expiryIndexPromise = getFiles()
      .createIndex({ 'metadata.expiresAt': 1 })
      .catch((err) => {
        expiryIndexPromise = null;
        throw err;
      });
  }
  return expiryIndexPromise;
}

async function normalizeImage(buffer, requestContentType, res) {
  let metadata;
  try {
    metadata = await sharp(buffer, { limitInputPixels: MAX_IMAGE_PIXELS }).metadata();
  } catch {
    res.status(400);
    throw new Error('The uploaded file is not a valid image');
  }

  const format = FORMATS[metadata.format];
  if (!format || requestContentType !== format.contentType) {
    res.status(400);
    throw new Error('Upload a valid JPEG, PNG, or WebP image');
  }

  let output;
  try {
    const image = sharp(buffer, { limitInputPixels: MAX_IMAGE_PIXELS }).rotate();
    if (metadata.format === 'jpeg') output = await image.jpeg({ quality: 85 }).toBuffer();
    if (metadata.format === 'png') output = await image.png({ compressionLevel: 8 }).toBuffer();
    if (metadata.format === 'webp') output = await image.webp({ quality: 85 }).toBuffer();
  } catch {
    res.status(400);
    throw new Error('The uploaded file could not be decoded as an image');
  }

  if (output.length > MAX_IMAGE_BYTES) {
    res.status(413);
    throw new Error('Processed product photos must be 5 MB or smaller');
  }

  return { buffer: output, ...format };
}

async function acquireCleanupLock(id, ownerId, additionalFilter = {}) {
  const staleBefore = new Date(Date.now() - CLEANUP_LOCK_STALE_MS);
  const result = await getFiles().updateOne(
    {
      _id: id,
      'metadata.ownerId': ownerId,
      ...additionalFilter,
      $or: [
        { 'metadata.cleanupToken': { $exists: false } },
        { 'metadata.cleanupStartedAt': { $lte: staleBefore } },
      ],
    },
    {
      $set: {
        'metadata.cleanupToken': crypto.randomBytes(16).toString('hex'),
        'metadata.cleanupStartedAt': new Date(),
      },
    }
  );
  if (result.matchedCount !== 1) return null;

  const file = await getFiles().findOne({ _id: id });
  return file?.metadata?.cleanupToken || null;
}

async function releaseCleanupLock(id, token) {
  await getFiles().updateOne(
    { _id: id, 'metadata.cleanupToken': token },
    { $unset: { 'metadata.cleanupToken': '', 'metadata.cleanupStartedAt': '' } }
  );
}

async function cleanupExpiredImages() {
  await ensureExpiryIndex();
  const now = new Date();
  const expiredFiles = await getFiles()
    .find({ 'metadata.expiresAt': { $lte: now } })
    .limit(100)
    .toArray();
  const Listing = require('../models/Listing');

  for (const file of expiredFiles) {
    const token = await acquireCleanupLock(
      file._id,
      file.metadata.ownerId,
      { 'metadata.expiresAt': { $lte: now } }
    );
    if (!token) continue;

    const imageUrl = `/api/listing-images/${file._id.toString()}`;
    try {
      if (await Listing.exists({ imageUrl })) {
        await getFiles().updateOne(
          { _id: file._id, 'metadata.cleanupToken': token },
          {
            $unset: {
              'metadata.expiresAt': '',
              'metadata.cleanupToken': '',
              'metadata.cleanupStartedAt': '',
            },
          }
        );
        continue;
      }

      await getBucket().delete(file._id);
    } catch (err) {
      await releaseCleanupLock(file._id, token);
      throw err;
    }
  }

  exports.cleanupExpiredImages = cleanupExpiredImages;
}

function startCleanupWorker() {
  if (cleanupTimer) return;

  const sweep = () => {
    cleanupExpiredImages().catch((err) => {
      console.error('Unable to clean up expired product photos:', err);
    });
  };
  sweep();
  cleanupTimer = setInterval(sweep, CLEANUP_INTERVAL_MS);
  cleanupTimer.unref();
}

exports.claimForListing = async (imageUrl, ownerId, res) => {
  const id = getImageId(imageUrl);
  if (!id) return null;

  const file = await getFiles().findOne({ _id: id });
  if (!file) {
    res.status(404);
    throw new Error('Uploaded photo not found');
  }
  if (file.metadata?.ownerId?.toString() !== ownerId.toString()) {
    res.status(403);
    throw new Error('You can only use photos you uploaded');
  }
  if (file.metadata?.normalized !== true) {
    res.status(410);
    throw new Error('This photo needs to be uploaded again');
  }
  if (file.metadata?.expiresAt && file.metadata.expiresAt <= new Date()) {
    res.status(410);
    throw new Error('This uploaded photo has expired');
  }

  const result = await getFiles().updateOne(
    {
      _id: id,
      'metadata.ownerId': ownerId,
      'metadata.normalized': true,
      'metadata.cleanupToken': { $exists: false },
      $or: [
        { 'metadata.expiresAt': { $exists: false } },
        { 'metadata.expiresAt': { $gt: new Date() } },
      ],
    },
    {
      $set: { 'metadata.pending': false },
      $unset: { 'metadata.expiresAt': '' },
    }
  );
  if (result.matchedCount !== 1) {
    res.status(409);
    throw new Error('Uploaded photo is being cleaned up; upload it again');
  }
  return id;
};

exports.scheduleCleanup = async (imageUrl, ownerId) => {
  const id = getImageId(imageUrl);
  if (!id) return;

  const Listing = require('../models/Listing');
  const token = await acquireCleanupLock(id, ownerId);
  if (!token) return;

  try {
    if (await Listing.exists({ imageUrl })) {
      await releaseCleanupLock(id, token);
      return;
    }

    await getFiles().updateOne(
      { _id: id, 'metadata.cleanupToken': token },
      {
        $set: {
          'metadata.expiresAt': new Date(Date.now() + UNCLAIMED_IMAGE_TTL_MS),
          'metadata.pending': false,
        },
        $unset: { 'metadata.cleanupToken': '', 'metadata.cleanupStartedAt': '' },
      }
    );
  } catch (err) {
    await releaseCleanupLock(id, token);
    throw err;
  }
};

exports.upload = asyncHandler(async (req, res) => {
  const buffer = req.body;
  const requestContentType = req.get('Content-Type')?.split(';')[0].trim().toLowerCase();

  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    res.status(400);
    throw new Error('Choose a product photo to upload');
  }
  if (buffer.length > MAX_IMAGE_BYTES) {
    res.status(413);
    throw new Error('Product photos must be 5 MB or smaller');
  }

  const normalized = await normalizeImage(buffer, requestContentType, res);
  await cleanupExpiredImages();
  const pendingCount = await getFiles().countDocuments({
    'metadata.ownerId': req.user._id,
    'metadata.pending': true,
  });
  if (pendingCount >= MAX_PENDING_IMAGES) {
    res.status(429);
    throw new Error('Finish or remove pending photo uploads before adding more');
  }

  const bucket = getBucket();
  const uploadStream = bucket.openUploadStream(
    `listing.${normalized.extension}`,
    {
      metadata: {
        contentType: normalized.contentType,
        expiresAt: new Date(Date.now() + UNCLAIMED_IMAGE_TTL_MS),
        normalized: true,
        ownerId: req.user._id,
        pending: true,
      },
    }
  );

  await new Promise((resolve, reject) => {
    uploadStream.once('error', reject);
    uploadStream.once('finish', resolve);
    uploadStream.end(normalized.buffer);
  });

  startCleanupWorker();
  res.status(201).json({
    imageUrl: `/api/listing-images/${uploadStream.id.toString()}`,
  });
});

exports.getImage = asyncHandler(async (req, res, next) => {
  const id = /^[a-f\d]{24}$/i.test(req.params.id)
    ? new mongoose.Types.ObjectId(req.params.id)
    : null;
  if (!id) {
    res.status(400);
    throw new Error('Invalid image ID');
  }

  const file = await getFiles().findOne({ _id: id });
  if (!file) {
    res.status(404);
    throw new Error('Image not found');
  }
  if (file.metadata?.normalized !== true || !Object.values(FORMATS).some(
    (format) => format.contentType === file.metadata?.contentType
  )) {
    res.status(410);
    throw new Error('This photo is no longer available');
  }
  if (file.metadata.expiresAt && file.metadata.expiresAt <= new Date()) {
    res.status(410);
    throw new Error('This photo has expired');
  }

  res.set({
    'Content-Type': file.metadata.contentType,
    'Cache-Control': 'public, max-age=31536000, immutable',
    'X-Content-Type-Options': 'nosniff',
  });

  const downloadStream = getBucket().openDownloadStream(id);
  downloadStream.once('error', next);
  downloadStream.pipe(res);
});

exports.remove = asyncHandler(async (req, res) => {
  const id = /^[a-f\d]{24}$/i.test(req.params.id)
    ? new mongoose.Types.ObjectId(req.params.id)
    : null;
  if (!id) {
    res.status(400);
    throw new Error('Invalid image ID');
  }

  const file = await getFiles().findOne({ _id: id });
  if (!file) {
    res.status(404);
    throw new Error('Image not found');
  }
  if (file.metadata?.ownerId?.toString() !== req.user._id.toString()) {
    res.status(403);
    throw new Error('You can only remove your own uploaded photos');
  }

  const token = await acquireCleanupLock(id, req.user._id);
  if (!token) {
    res.status(409);
    throw new Error('Photo is already being cleaned up');
  }

  const imageUrl = `/api/listing-images/${id.toString()}`;
  const Listing = require('../models/Listing');
  if (await Listing.exists({ imageUrl })) {
    await releaseCleanupLock(id, token);
    res.status(409);
    throw new Error('Remove the photo from its listing before deleting it');
  }

  try {
    await getBucket().delete(id);
  } catch (err) {
    await releaseCleanupLock(id, token);
    throw err;
  }
  res.json({ message: 'Image deleted' });
});

mongoose.connection.on('connected', startCleanupWorker);
if (mongoose.connection.readyState === 1) startCleanupWorker();
