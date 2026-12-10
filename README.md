# SurplusLink – Modular Backend

This is the modular Express/MongoDB backend for **SurplusLink – Smart Community Surplus Resource Redistribution Platform**.

## Technology

- Node.js and Express
- MongoDB and Mongoose
- JWT authentication
- bcrypt password hashing
- Helmet and CORS
- express-rate-limit

## Folder structure

```text
Backend/
├── config/
│   └── db.js
├── controllers/
│   ├── userControllers.js
│   ├── resourceControllers.js
│   ├── requestControllers.js
│   └── reportControllers.js
├── middlewares/
│   ├── AuthMiddleware.js
│   └── ratelimiter.js
├── models/
│   ├── userSchema.js
│   ├── resourceSchema.js
│   ├── requestSchema.js
│   └── reportSchema.js
├── Routes/
│   ├── userRoutes.js
│   ├── resourceRoutes.js
│   ├── requestRoutes.js
│   ├── adminRoutes.js
│   ├── volunteerRoutes.js
│   └── reportRoutes.js
├── .env.example
├── .gitignore
├── app.js
├── server.js
├── package.json
└── README.md
```

## Setup

1. Install Node.js and make sure MongoDB is running or you have a MongoDB Atlas connection string.
2. Open a terminal inside the `Backend` folder.
3. Install dependencies:

```bash
npm install
```

4. Create a file named `.env` by copying `.env.example`.
5. Add your own MongoDB connection string and a long private JWT secret to `.env`:

```env
MONGO_URI=your_mongodb_connection_string
secret_key=your_long_random_secret
PORT=3000
```

6. Start the backend:

```bash
npm start
```

The server connects to MongoDB first and starts listening only after the database connection succeeds. The base URL is `http://localhost:3000` unless you set another `PORT`.

## Admin account setup

Public registration accepts only `Donor`, `Receiver`, and `Volunteer`. It ignores client-supplied `isVerified` and `isActive` values and sets new accounts to unverified and active. Create the first Admin manually in MongoDB; do not expose a public Admin registration option.

To generate a bcrypt hash for an Admin password from the Backend folder, run:

```bash
node -e "require('bcrypt').hash('YOUR_STRONG_PASSWORD', 10).then(console.log)"
```

In MongoDB Compass, insert a document into the `users` collection with the required user fields. Set `password` to the generated bcrypt hash, `role` to `Admin`, `isVerified` to `true`, and `isActive` to `true`. Use unique email and phone values. Do not store a plain-text password.

## Authentication

For protected endpoints, send the token returned by `/login` in the request header:

```http
Authorization: Bearer YOUR_JWT_TOKEN
```

The JWT payload contains the user's id, role, and email. Authentication middleware verifies the token, looks up the user by `email`, checks that the account is active, and attaches the user document to `req.user`.

Register and Login are limited to 5 requests per 5 minutes per client.

## API endpoint inventory (all 24 original operations)

All paths below are mounted at the backend root; no `/api` prefix is added.

| # | Method | Endpoint | Route file | Access |
|---:|---|---|---|---|
| 1 | POST | `/register` | `Routes/userRoutes.js` | Public (Donor/Receiver/Volunteer only) |
| 2 | POST | `/login` | `Routes/userRoutes.js` | Public |
| 3 | GET | `/resources` | `Routes/resourceRoutes.js` | Authenticated; Admin sees all, others see verified active available resources |
| 4 | POST | `/resources` | `Routes/resourceRoutes.js` | Verified Donor |
| 5 | GET | `/resources/donor/:donorId` | `Routes/resourceRoutes.js` | Donor (own id) or Admin |
| 6 | GET | `/resources/:id` | `Routes/resourceRoutes.js` | Authenticated; owner/Admin or verified resource |
| 7 | PATCH | `/resources/:id` | `Routes/resourceRoutes.js` | Owning Donor; Available resources only |
| 8 | DELETE | `/resources/:id` | `Routes/resourceRoutes.js` | Owning Donor or Admin; Reserved resources cannot be deleted |
| 9 | POST | `/requests` | `Routes/requestRoutes.js` | Receiver |
| 10 | GET | `/requests/donor/:donorId` | `Routes/requestRoutes.js` | Donor (own id) or Admin |
| 11 | GET | `/requests/receiver/:receiverId` | `Routes/requestRoutes.js` | Receiver (own id) or Admin |
| 12 | PATCH | `/requests/:id/:status` | `Routes/requestRoutes.js` | Donor; status is `Accepted` or `Rejected` |
| 13 | DELETE | `/requests/:id` | `Routes/requestRoutes.js` | Request-owning Receiver; Pending requests only |
| 14 | GET | `/requests/:id` | `Routes/requestRoutes.js` | Request participant or Admin |
| 15 | GET | `/requests/volunteer/:volunteerId` | `Routes/requestRoutes.js` | Volunteer (own id) or Admin |
| 16 | PATCH | `/admin/users/:id/verify` | `Routes/adminRoutes.js` | Admin |
| 17 | PATCH | `/admin/users/:id/active` | `Routes/adminRoutes.js` | Admin |
| 18 | PATCH | `/admin/resources/:id/verify` | `Routes/adminRoutes.js` | Admin |
| 19 | PATCH | `/admin/requests/:id/assign/:volunteerId` | `Routes/adminRoutes.js` | Admin; verified active Volunteer and Accepted request |
| 20 | GET | `/admin/reports` | `Routes/adminRoutes.js` | Admin |
| 21 | PATCH | `/admin/reports/:id` | `Routes/adminRoutes.js` | Admin |
| 22 | PATCH | `/volunteer/requests/:id/pickup` | `Routes/volunteerRoutes.js` | Assigned Volunteer |
| 23 | PATCH | `/volunteer/requests/:id/delivery` | `Routes/volunteerRoutes.js` | Assigned Volunteer; after pickup |
| 24 | POST | `/reports` | `Routes/reportRoutes.js` | Receiver |

## Main workflow

1. A Donor, Receiver, or Volunteer registers and logs in.
2. Admin verifies the Donor account.
3. A verified Donor adds a resource. New resources default to `Pending` verification.
4. Admin verifies or rejects the resource.
5. Receivers can view verified, active, available resources and send requests.
6. The Donor accepts or rejects a pending request. On acceptance, the resource becomes `Reserved` and other pending requests for that resource are rejected.
7. Admin assigns an active, verified Volunteer to an accepted request.
8. The assigned Volunteer marks pickup and then delivery. Delivery completes the request and resource.
9. Receivers can report a resource; Admin reviews and updates report status.

## Important notes

- The four Mongoose schemas are carried over from the uploaded project.
- `profile`, `notifications`, `impact`, and other future APIs described in the project notes are not implemented here because they were not present in the original `index.js` endpoint set.
- CORS is enabled for frontend-to-backend development requests. Restrict allowed origins before deploying to production.
- This package does not contain `.env`, `node_modules`, `.git`, or real database credentials.
- Before production, configure a strong secret, restrict CORS origins, use HTTPS, and review deployment-specific rate-limit settings.
