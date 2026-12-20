# CampusMart

A student marketplace where people on a campus buy and sell second-hand items: textbooks, cycles, calculators, hostel furniture and more. Built with the MERN stack for the Frigga Cloud Labs Software Developer Intern assessment.

**Problem it solves:** students constantly throw away or undersell things they no longer need while juniors pay full price for the same items. CampusMart gives them one searchable place to trade.

## Features

- Register and log in with email and password (JWT authentication, bcrypt-hashed passwords)
- Browse listings with search, category and condition filters, price range, sorting and pagination
- Post, edit and delete your own listings (ownership is enforced on the server)
- Mark a listing as sold, which removes it from public browsing
- Wishlist: save and remove listings
- Seller contact details (email, phone) are only visible to logged-in users
- Validation on every input, consistent JSON error responses, and friendly error messages in the UI



## Technology Stack

CampusMart is developed using the MERN stack.

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | React.js | Building the user interface |
| Backend | Node.js and Express.js | Server and REST API development |
| Database | MongoDB | Storing users and marketplace listings |
| Development | Vite | Running the React frontend |

## Application architecture

```
Browser (React + Vite)  --/api/*-->  Express API  --Mongoose-->  MongoDB
   AuthContext keeps JWT              routes -> validation
   Axios adds Bearer token            -> auth middleware
                                      -> controllers -> models
                                      -> central error handler
```

```
campusmart/
├── server/
│   ├── app.js              Express app (routes + middleware), used by tests
│   ├── server.js           Loads env, connects to MongoDB, starts listening
│   ├── seed.js             Demo data
│   ├── config/db.js
│   ├── models/             User.js, Listing.js
│   ├── routes/             auth, listings, wishlist
│   ├── controllers/        business logic for each route
│   ├── middleware/         auth (protect/optionalAuth), validate, errorHandler, asyncHandler
│   └── tests/api.test.js
├── client/
│   └── src/
│       ├── api.js          Axios instance, helpers, shared constants
│       ├── context/        AuthContext (session + wishlist state)
│       ├── components/     Navbar, ListingCard, ProtectedRoute
│       └── pages/          Home, Login, Register, ListingDetail, ListingForm, MyListings, Wishlist
└── docs/CODE0_LOG.md       Notes on how Code0 was used
```

### API summary

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | no | Create account, returns token |
| POST | `/api/auth/login` | no | Log in, returns token |
| GET | `/api/auth/me` | yes | Current user |
| GET | `/api/listings` | no | Search, filter, sort, paginate |
| GET | `/api/listings/mine` | yes | Your listings |
| GET | `/api/listings/:id` | optional | One listing (seller contact only if logged in) |
| POST | `/api/listings` | yes | Create listing |
| PUT | `/api/listings/:id` | owner | Update listing or mark sold |
| DELETE | `/api/listings/:id` | owner | Delete listing |
| GET / POST / DELETE | `/api/wishlist[/:id]` | yes | List, add, remove saved items |

## Setup and installation

Requirements: Node.js 18+ and a MongoDB database (local install or a free MongoDB Atlas cluster).

```bash
git clone <your-repo-url>
cd campusmart

# Backend
cd server
npm install
cp .env.example .env        # then edit MONGO_URI and JWT_SECRET
npm run seed                # optional: demo user and sample listings

# Frontend (new terminal)
cd client
npm install
```

## Running the application

```bash
# Terminal 1: API on http://localhost:5000
cd server && npm run dev

# Terminal 2: React app on http://localhost:5173
cd client && npm run dev
```

Open http://localhost:5173. If you ran the seed script, log in with `demo@campusmart.dev` / `demo123`.

### Running the tests

```bash
cd server && npm test
```

The tests start an in-memory MongoDB (it downloads a MongoDB binary the first time, so you need internet access once). They cover registration, login, validation, authorization (403 for non-owners), search and filters, the sold status, and the wishlist.

## Screenshots

> TODO: add 3 to 5 screenshots (home with filters, listing detail, sell form, wishlist) in a `docs/screenshots/` folder and link them here, or add a short demo video link.

## AI development experience (Code0)

> TODO: write 3 to 4 honest sentences in your own words: how you used Code0, what it was good at, where it was wrong or needed correcting, and what you learned. Details go in `docs/CODE0_LOG.md`.

### Specific tasks where Code0 was used

> TODO: list the 3 to 5 activities from `docs/CODE0_LOG.md` here (one line each).

## Known limitations

- Listing images are URLs only (no file upload)
- No in-app chat; buyers contact sellers by email or phone
- No password reset or email verification
- No refresh tokens; the JWT lasts 7 days
