# CampusMart

A student marketplace where people on a campus buy and sell second-hand items: textbooks, cycles, calculators, hostel furniture and more. Built with the MERN stack for the Frigga Cloud Labs Software Developer Intern assessment.

**Problem it solves:** students constantly throw away or undersell things they no longer need while juniors pay full price for the same items. CampusMart gives them one searchable place to trade.

## Features

- Register and log in with email and password (JWT authentication)
- Browse listings with search, category and condition filters, price range, sorting and pagination
- Post, edit and delete your own listings (ownership is enforced on the server)
- Mark a listing as sold, which removes it from public browsing
- Wishlist: save and remove listings
- Seller contact details (email, phone) are only visible to logged-in users
- Validation on every input, consistent JSON error responses, and friendly error messages in the UI

## Technology Stack

CampusMart is developed using the MERN stack.

| Technology | Purpose |
|---|---|
| MongoDB | Database |
| Express.js | Backend framework |
| React.js | Frontend library |
| Node.js | Backend runtime |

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
git clone https://github.com/lkdesale/CampusMart.git
cd CampusMart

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

Open http://localhost:5173. If you ran the seed script, you can log in using any of the six demo seller accounts below.

| Seller | Email |
|---|---|
| Aarav Sharma | aarav@campusmart.dev |
| Priya Patel | priya@campusmart.dev |
| Rohan Mehta | rohan@campusmart.dev |
| Ananya Desai | ananya@campusmart.dev |
| Ishaan Verma | ishaan@campusmart.dev |
| Sneha Kulkarni | sneha@campusmart.dev |

Password for newly created demo accounts: `demo123`.

| Seller | Email |
|---|---|
| Aarav Sharma | aarav@campusmart.dev |
| Priya Patel | priya@campusmart.dev |
| Rohan Mehta | rohan@campusmart.dev |
| Ananya Desai | ananya@campusmart.dev |
| Ishaan Verma | ishaan@campusmart.dev |
| Sneha Kulkarni | sneha@campusmart.dev |

Password for newly created demo accounts: `demo123`.

### Running the tests

```bash
cd server && npm test
```

The tests start an in-memory MongoDB (it downloads a MongoDB binary the first time, so you need internet access once). They cover registration, login, validation, authorization (403 for non-owners), search and filters, the sold status, and the wishlist.

## Project Demo

Watch the CampusMart application demonstration:

[▶ Watch CampusMart Demo](https://drive.google.com/file/d/1RfOav6k_3ggo-zL7t4Hsr7jJmiV0omHu/view?usp=drivesdk)

## Screenshots

### Homepage
<img width="1600" height="817" alt="image" src="https://github.com/user-attachments/assets/67945a0e-47c7-47cf-b432-e8021bd3c49f" />

### Login Details
<img width="1600" height="822" alt="image" src="https://github.com/user-attachments/assets/90463521-4e38-4061-ae36-43d430fbd7b6" />
<img width="1600" height="815" alt="image" src="https://github.com/user-attachments/assets/3d29888b-53df-4b64-9506-cbb8fb312231" />

### Listing Details
<img width="1600" height="946" alt="image" src="https://github.com/user-attachments/assets/51a1b89e-40a2-4ef7-b5f6-4c24f578f43f" />
<img width="1600" height="940" alt="image" src="https://github.com/user-attachments/assets/c78bb3b8-3778-4cad-b44a-e04d9bae215f" />
<img width="1600" height="808" alt="image" src="https://github.com/user-attachments/assets/4fbc6271-f627-418c-8c7c-6ec94189ec6d" />
<img width="1600" height="920" alt="image" src="https://github.com/user-attachments/assets/8b140bb1-2aa8-43e9-a5cc-ab473db25788" />


### Sell an Item
<img width="1600" height="939" alt="image" src="https://github.com/user-attachments/assets/cac562e1-a692-49ae-b659-9a7469aa53fb" />
<img width="1600" height="906" alt="image" src="https://github.com/user-attachments/assets/4bdb2495-aade-4eae-bfcc-97b739b6a667" />


### Wishlist
<img width="1790" height="912" alt="image" src="https://github.com/user-attachments/assets/7cda165e-ad3d-4405-bfce-69645af07805" />


## AI development experience (Code0)

I used the CodeZero VS Code extension as an AI-assisted development tool while building CampusMart. It helped me understand code, work on frontend components, and troubleshoot development issues. I reviewed the suggestions and made corrections whenever needed to ensure they worked with the existing application. Through this experience, I learned to use AI assistance carefully and verify the generated code rather than relying on it blindly.

### Specific tasks where Code0 was used

- Assisted in developing and refining React components for the CampusMart marketplace interface.
- Helped identify and troubleshoot frontend errors and JSX issues during development.
- Assisted in improving the responsive CSS styling and overall user interface.
- Helped review and refine API integration between the React frontend and Express backend.
- Assisted in understanding and improving existing code while maintaining the application's functionality.

## Known limitations

- Product images are currently added using image URLs; direct file uploads are not supported.
- In-app messaging is not available. Buyers can contact sellers through their provided email or phone number.
- Password reset and email verification features are not currently implemented.
- JWT authentication uses a 7-day token expiry and does not currently support refresh tokens.
