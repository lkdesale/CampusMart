const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.JWT_SECRET = 'test-secret';

const app = require('../app');
const Listing = require('../models/Listing');

let mongo;
let tokenA;
let tokenB;
let listingId;

const listingBody = { title: 'Used Cycle', description: 'Good condition', price: 2500, category: 'cycles', condition: 'good' };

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
    expect(tokenB).toBeDefined();
  });
});

describe('listings', () => {
  it('blocks creating a listing without a token', async () => {
    const res = await request(app).post('/api/listings').send(listingBody);
    expect(res.status).toBe(401);
  });

  it('validates listing input', async () => {
    const res = await request(app).post('/api/listings').set('Authorization', `Bearer ${tokenA}`).send({ title: '', price: -5 });
    expect(res.status).toBe(400);
  });

  it('creates a listing', async () => {
    const res = await request(app).post('/api/listings').set('Authorization', `Bearer ${tokenA}`).send(listingBody);
    expect(res.status).toBe(201);
    listingId = res.body.listing._id;
  });

  it('searches and filters listings', async () => {
    const hit = await request(app).get('/api/listings?q=cycle&category=cycles&maxPrice=3000');
    expect(hit.body.listings).toHaveLength(1);
    const miss = await request(app).get('/api/listings?category=books');
    expect(miss.body.listings).toHaveLength(0);
  });

  it('hides seller contact details from anonymous visitors only', async () => {
    const anon = await request(app).get(`/api/listings/${listingId}`);
    expect(anon.body.listing.seller.email).toBeUndefined();
    const authed = await request(app).get(`/api/listings/${listingId}`).set('Authorization', `Bearer ${tokenB}`);
    expect(authed.body.listing.seller.email).toBe('asha@test.com');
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
