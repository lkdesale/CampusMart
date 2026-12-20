const request = require('supertest');
const mongoose = require('mongoose');
const sharp = require('sharp');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.JWT_SECRET = 'test-secret';

const app = require('../app');
const Listing = require('../models/Listing');
const listingImageController = require('../controllers/listingImageController');

let mongo;
let tokenA;
let tokenB;
let userAId;
let userBId;
let listingId;
let imageUrl;

const listingBody = { title: 'Used Cycle', description: 'Good condition', price: 2500, category: 'cycles', condition: 'good' };
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l2cAAAAASUVORK5CYII=', 'base64');

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await Listing.init(); // make sure the text index exists before searching
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe('auth', () => {
  it('registers a user and returns a token', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: 'Asha', email: 'asha@test.com', password: 'secret1' });
    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.password).toBeUndefined();
    tokenA = res.body.token;
    userAId = res.body.user.id;
  });

  it('rejects a duplicate email with 409', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: 'Asha', email: 'asha@test.com', password: 'secret1' });
    expect(res.status).toBe(409);
  });

  it('rejects an invalid email with 400', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: 'X', email: 'nope', password: 'secret1' });
    expect(res.status).toBe(400);
  });

  it('logs in with the right password and rejects the wrong one', async () => {
    const ok = await request(app).post('/api/auth/login').send({ email: 'asha@test.com', password: 'secret1' });
    expect(ok.status).toBe(200);
    const bad = await request(app).post('/api/auth/login').send({ email: 'asha@test.com', password: 'wrong' });
    expect(bad.status).toBe(401);
  });

  it('registers a second user', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: 'Ravi', email: 'ravi@test.com', password: 'secret2' });
    tokenB = res.body.token;
    userBId = res.body.user.id;
    expect(tokenB).toBeDefined();
  });
});

describe('listings', () => {
  it('requires authentication to upload a product photo', async () => {
    const res = await request(app)
      .post('/api/listing-images')
      .set('Content-Type', 'image/png')
      .send(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    expect(res.status).toBe(401);
  });

  it('rejects invalid photo data', async () => {
    const res = await request(app)
      .post('/api/listing-images')
      .set('Authorization', `Bearer ${tokenA}`)
      .set('Content-Type', 'image/png')
      .send(Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), Buffer.from('not a complete PNG')]));
    expect(res.status).toBe(400);
  });

  it('normalizes and serves an uploaded photo', async () => {
    const source = await sharp(png).withMetadata({ orientation: 6 }).png().toBuffer();
    const uploaded = await request(app)
      .post('/api/listing-images')
      .set('Authorization', `Bearer ${tokenA}`)
      .set('Content-Type', 'image/png')
      .send(source);

    expect(uploaded.status).toBe(201);
    imageUrl = uploaded.body.imageUrl;
    const pendingId = new mongoose.Types.ObjectId(imageUrl.split('/').pop());
    const pendingFile = await mongoose.connection.db
      .collection('listingImages.files')
      .findOne({ _id: pendingId });
    expect(pendingFile.metadata.expiresAt).toBeInstanceOf(Date);

    const image = await request(app).get(imageUrl);
    expect(image.status).toBe(200);
    expect(image.headers['content-type']).toMatch(/^image\/png/);
    const metadata = await sharp(image.body).metadata();
    expect(metadata.format).toBe('png');
    expect(metadata.orientation).toBeUndefined();
    expect(metadata.exif).toBeUndefined();
  });

  it('creates a listing with the uploaded photo', async () => {
    const res = await request(app)
      .post('/api/listings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        ...listingBody,
        imageUrl,
        specifications: 'Frame: steel',
        seller: userBId,
      });
    expect(res.status).toBe(201);
    expect(res.body.listing.seller).toBe(userAId);
    expect(res.body.listing.specifications).toBe('Frame: steel');
    listingId = res.body.listing._id;

    const imageId = new mongoose.Types.ObjectId(imageUrl.split('/').pop());
    const file = await mongoose.connection.db
      .collection('listingImages.files')
      .findOne({ _id: imageId });
    expect(file.metadata.expiresAt).toBeUndefined();
    expect(file.metadata.pending).toBe(false);
  });

  it('prevents another seller from attaching an uploaded photo', async () => {
    const res = await request(app)
      .post('/api/listings')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ ...listingBody, imageUrl });
    expect(res.status).toBe(403);
  });

  it('prevents deleting a referenced photo and enforces photo ownership', async () => {
    const forbidden = await request(app)
      .delete(imageUrl)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(forbidden.status).toBe(403);

    const referenced = await request(app)
      .delete(imageUrl)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(referenced.status).toBe(409);
  });

  it('lets the uploading seller delete an unused photo', async () => {
    const uploaded = await request(app)
      .post('/api/listing-images')
      .set('Authorization', `Bearer ${tokenB}`)
      .set('Content-Type', 'image/png')
      .send(png);
    expect(uploaded.status).toBe(201);

    const removed = await request(app)
      .delete(uploaded.body.imageUrl)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(removed.status).toBe(403);

    const deleted = await request(app)
      .delete(uploaded.body.imageUrl)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(deleted.status).toBe(200);
    expect((await request(app).get(uploaded.body.imageUrl)).status).toBe(404);
  });

  it('blocks creating a listing without a token', async () => {
    const res = await request(app).post('/api/listings').send(listingBody);
    expect(res.status).toBe(401);
  });

  it('validates listing input', async () => {
    const res = await request(app).post('/api/listings').set('Authorization', `Bearer ${tokenA}`).send({ title: '', price: -5 });
    expect(res.status).toBe(400);
  });

  it('accepts packaged demo photos and rejects unlisted or traversing asset paths', async () => {
    const accepted = await request(app)
      .post('/api/listings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        ...listingBody,
        title: 'Packaged product photo',
        imageUrl: '/assets/products/scientific-calculator-fx-991ex.jpg',
      });
    expect(accepted.status).toBe(201);
    expect(accepted.body.listing.imageUrl).toBe('/assets/products/scientific-calculator-fx-991ex.jpg');
    expect((await request(app)
      .delete(`/api/listings/${accepted.body.listing._id}`)
      .set('Authorization', `Bearer ${tokenA}`)).status).toBe(200);

    const unlisted = await request(app)
      .post('/api/listings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ ...listingBody, imageUrl: '/assets/products/unlisted.jpg' });
    expect(unlisted.status).toBe(400);

    const traversal = await request(app)
      .post('/api/listings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ ...listingBody, imageUrl: '/assets/products/../../server/seed.js' });
    expect(traversal.status).toBe(400);
  });

  it('searches and filters listings', async () => {
    const hit = await request(app).get('/api/listings?q=cycle&category=cycles&maxPrice=3000');
    expect(hit.body.listings).toHaveLength(1);
    expect(hit.body.listings[0].seller.name).toBe('Asha');
    const miss = await request(app).get('/api/listings?category=books');
    expect(miss.body.listings).toHaveLength(0);
  });

  it('hides seller contact details from anonymous visitors only', async () => {
    const anon = await request(app).get(`/api/listings/${listingId}`);
    expect(anon.body.listing.seller.name).toBe('Asha');
    expect(anon.body.listing.seller._id).toBe(userAId);
    expect(anon.body.listing.seller.email).toBeUndefined();
    const authed = await request(app).get(`/api/listings/${listingId}`).set('Authorization', `Bearer ${tokenB}`);
    expect(authed.body.listing.seller.email).toBe('asha@test.com');
  });

  it('lets the owner update specifications without changing listing ownership', async () => {
    const updated = await request(app)
      .put(`/api/listings/${listingId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        specifications: 'Seven-speed drivetrain',
        seller: userBId,
      });
    expect(updated.status).toBe(200);
    expect(updated.body.listing.seller).toBe(userAId);
    expect(updated.body.listing.specifications).toBe('Seven-speed drivetrain');

    const invalid = await request(app)
      .put(`/api/listings/${listingId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ specifications: 'x'.repeat(2001) });
    expect(invalid.status).toBe(400);

    const detail = await request(app).get(`/api/listings/${listingId}`);
    expect(detail.body.listing.specifications).toBe('Seven-speed drivetrain');
    expect(detail.body.listing.seller.email).toBeUndefined();
  });

  it("stops another user from editing or deleting someone else's listing", async () => {
    const put = await request(app).put(`/api/listings/${listingId}`).set('Authorization', `Bearer ${tokenB}`).send({ price: 1 });
    expect(put.status).toBe(403);
    const del = await request(app).delete(`/api/listings/${listingId}`).set('Authorization', `Bearer ${tokenB}`);
    expect(del.status).toBe(403);
  });

  it('returns 400 for a malformed id and 404 for a missing one', async () => {
    expect((await request(app).get('/api/listings/not-an-id')).status).toBe(400);
    expect((await request(app).get(`/api/listings/${new mongoose.Types.ObjectId()}`)).status).toBe(404);
  });

  it('lets the owner mark a listing as sold, which removes it from browse', async () => {
    const res = await request(app).put(`/api/listings/${listingId}`).set('Authorization', `Bearer ${tokenA}`).send({ status: 'sold' });
    expect(res.status).toBe(200);
    const browse = await request(app).get('/api/listings');
    expect(browse.body.listings).toHaveLength(0);
    await request(app).put(`/api/listings/${listingId}`).set('Authorization', `Bearer ${tokenA}`).send({ status: 'available' });
  });

});

describe('wishlist', () => {
  it('adds and removes a listing', async () => {
    const add = await request(app).post(`/api/wishlist/${listingId}`).set('Authorization', `Bearer ${tokenB}`);
    expect(add.body.wishlist).toHaveLength(1);
    const again = await request(app).post(`/api/wishlist/${listingId}`).set('Authorization', `Bearer ${tokenB}`);
    expect(again.body.wishlist).toHaveLength(1); // no duplicates
    const list = await request(app).get('/api/wishlist').set('Authorization', `Bearer ${tokenB}`);
    expect(list.body.listings[0].title).toBe('Used Cycle');
    const remove = await request(app).delete(`/api/wishlist/${listingId}`).set('Authorization', `Bearer ${tokenB}`);
    expect(remove.body.wishlist).toHaveLength(0);
  });

  it('returns 404 when wishlisting a listing that does not exist', async () => {
    const res = await request(app).post(`/api/wishlist/${new mongoose.Types.ObjectId()}`).set('Authorization', `Bearer ${tokenB}`);
    expect(res.status).toBe(404);
  });
});

describe('uploaded photo lifecycle', () => {
  it('retains shared images and schedules cleanup after replacement or deletion', async () => {
    const shared = await request(app)
      .post('/api/listings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ ...listingBody, title: 'Shared Cycle Photo', imageUrl });
    expect(shared.status).toBe(201);

    const replaced = await request(app)
      .put(`/api/listings/${listingId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ imageUrl: 'https://example.com/updated-cycle.jpg' });
    expect(replaced.status).toBe(200);

    const imageId = new mongoose.Types.ObjectId(imageUrl.split('/').pop());
    let file = await mongoose.connection.db
      .collection('listingImages.files')
      .findOne({ _id: imageId });
    expect(file.metadata.expiresAt).toBeUndefined();

    await mongoose.connection.db.collection('listingImages.files').updateOne(
      { _id: imageId },
      { $set: { 'metadata.expiresAt': new Date(Date.now() - 1000) } }
    );
    await listingImageController.cleanupExpiredImages();
    file = await mongoose.connection.db
      .collection('listingImages.files')
      .findOne({ _id: imageId });
    expect(file.metadata.expiresAt).toBeUndefined();
    expect((await request(app).get(imageUrl)).status).toBe(200);

    const deleted = await request(app)
      .delete(`/api/listings/${shared.body.listing._id}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(deleted.status).toBe(200);

    file = await mongoose.connection.db
      .collection('listingImages.files')
      .findOne({ _id: imageId });
    expect(file.metadata.expiresAt).toBeInstanceOf(Date);
    expect((await request(app).get(imageUrl)).status).toBe(200);

    await mongoose.connection.db.collection('listingImages.files').updateOne(
      { _id: imageId },
      { $set: { 'metadata.expiresAt': new Date(Date.now() - 1000) } }
    );
    await listingImageController.cleanupExpiredImages();
    expect(await mongoose.connection.db.collection('listingImages.files').findOne({ _id: imageId })).toBeNull();
    expect(await mongoose.connection.db.collection('listingImages.chunks').countDocuments({ files_id: imageId })).toBe(0);
    expect((await request(app).get(imageUrl)).status).toBe(404);

    const deletedOriginal = await request(app)
      .delete(`/api/listings/${listingId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(deletedOriginal.status).toBe(200);

    const replacementPhoto = await request(app)
      .post('/api/listing-images')
      .set('Authorization', `Bearer ${tokenA}`)
      .set('Content-Type', 'image/png')
      .send(png);
    const replaceable = await request(app)
      .post('/api/listings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ ...listingBody, title: 'Replaceable Photo', imageUrl: replacementPhoto.body.imageUrl });
    expect(replaceable.status).toBe(201);

    const updated = await request(app)
      .put(`/api/listings/${replaceable.body.listing._id}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ imageUrl: '' });
    expect(updated.status).toBe(200);

    const replacedId = new mongoose.Types.ObjectId(replacementPhoto.body.imageUrl.split('/').pop());
    const replacedFile = await mongoose.connection.db
      .collection('listingImages.files')
      .findOne({ _id: replacedId });
    expect(replacedFile.metadata.expiresAt).toBeInstanceOf(Date);

    const deletedReplaceable = await request(app)
      .delete(`/api/listings/${replaceable.body.listing._id}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(deletedReplaceable.status).toBe(200);
  });
});
