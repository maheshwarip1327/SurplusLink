# SurplusLink – Production Backend

Express.js + MongoDB/Mongoose + Socket.IO backend for **SurplusLink – Smart Community Surplus Resource Redistribution Platform**.

## Technology
- Node.js & Express 5
- MongoDB & Mongoose 9
- Socket.IO (JWT-authenticated notifications & live GPS tracking)
- JWT authentication (`secret_key`) & `bcrypt` password hashing
- Helmet, env-driven CORS, `express-rate-limit`, NoSQL key sanitization
- `multer` (magic-byte validated image uploads with local persistent disk or Cloudinary)
- `nodemailer` (optional SMTP password reset emails)

## Setup & Environment Variables
1. Open a terminal inside `SurplusLink_Backend`.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Copy `.env.example` to `.env` and configure:
   - `PORT=5000`
   - `MONGO_URI=<your_mongodb_atlas_or_local_uri>`
   - `secret_key=<long_random_jwt_secret>`
   - `CORS_ORIGIN=https://your-frontend.onrender.com,http://localhost:5173`
   - `NODE_ENV=production` (on Render) or `development` (locally)
   - Optional SMTP: `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`, `FRONTEND_URL`
   - Optional Persistent Images: `UPLOAD_DIR` (Render Persistent Disk) or `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
4. Start the server:
   - Development: `npm run dev`
   - Production: `npm start` (`node server.js`)

## API Endpoints (`/api/*`)

### Auth & Profile (`/api/users`)
- `POST /api/users/register` — Public signup (`Donor`, `Receiver`, `Volunteer`)
- `POST /api/users/login` — Email/password login returning `{ Token, user }`
- `POST /api/users/refresh-token` — Issue refreshed 7-day JWT
- `POST /api/users/forgot-password` — Generate expiring SHA-256 hashed reset token & email via SMTP
- `POST /api/users/reset-password` — Reset password using raw reset token
- `GET /api/users/me` (`/profile`) — Get authenticated user profile
- `PATCH /api/users/me` (`/profile`) — Update profile fields & location coordinates
- `PATCH /api/users/profile/image` — Upload validated profile image (`multipart/form-data`, `image`)
- `PATCH /api/users/change-password` — Change password with current password check

### Resources (`/api/resources`)
- `GET /api/resources` — List resources (supports `search`, `category`, `district`, `city`, `area`, `expiringBefore`, `lat`, `lng`, `maxDistanceKm`, `sort=nearest|expiry`, `page`, `limit`)
- `GET /api/resources/match` — Rank matching verified donors/resources
- `POST /api/resources` — Verified Donor adds resource
- `GET /api/resources/donor/:donorId` — Donor's own listings
- `GET /api/resources/:id` — Single resource details
- `PATCH /api/resources/:id` — Update available unreserved resource
- `PATCH /api/resources/:id/image` — Upload validated resource image
- `PATCH /api/resources/:id/deactivate` — Deactivate unreserved resource & cancel pending requests
- `DELETE /api/resources/:id` — Soft-archive if historical requests/reports exist; otherwise delete

### Requests (`/api/requests`)
- `POST /api/requests` — Receiver submits request (partial-unique index prevents concurrent duplicates)
- `POST /api/requests/match` — Automatic donor matching & optional donor notification
- `GET /api/requests/donor/:donorId` — Donor requests
- `GET /api/requests/receiver/:receiverId` — Receiver requests
- `GET /api/requests/volunteer/:volunteerId` — Volunteer assigned requests
- `GET /api/requests/:id` — Request details (participant or Admin)
- `PATCH /api/requests/:id/:status` — Donor `Accepted` or `Rejected` (atomic partial allocation & restoration)
- `PATCH /api/requests/:id/cancel` — Receiver cancellation (restores reserved stock)
- `DELETE /api/requests/:id` — Delete `Pending` request
- `GET /api/requests/:id/tracking` — Participant-only live GPS snapshot

### Volunteer (`/api/volunteer`)
- `PATCH /api/volunteer/availability` — Toggle volunteer `isAvailable`
- `PATCH /api/volunteer/requests/:id/pickup` — Mark `Picked Up` (atomic idempotent)
- `PATCH /api/volunteer/requests/:id/delivery` — Mark `Delivered` & update inventory
- `PATCH /api/volunteer/requests/:id/location` — Update volunteer live GPS coordinates

### Admin (`/api/admin`)
- `GET /api/admin/users` — List/search/filter/paginate users
- `GET /api/admin/users/:id` — Get user details
- `PATCH /api/admin/users/:id/verify` — Verify/unverify user (audited)
- `PATCH /api/admin/users/:id/active` — Activate/deactivate user with cascading cleanup (audited)
- `PATCH /api/admin/users/:id/availability` — Manage volunteer availability & capacity (audited)
- `PATCH /api/admin/resources/:id/verify` — Verify/reject resource (audited)
- `PATCH /api/admin/requests/:id/assign/:volunteerId` — Atomic capacity-safe volunteer assignment/reassignment (audited)
- `GET /api/admin/reports` — List/filter/paginate reports
- `PATCH /api/admin/reports/:id` — Review/resolve/reject reports with notes (audited)
- `GET /api/admin/audit-logs` — Paginated admin audit trail

### Notifications, Reports & Health
- `GET /api/notifications` — Paginated notifications (supports `unreadOnly=true`, `since=<ISO>`)
- `PATCH /api/notifications/:id/read`, `PATCH /api/notifications/read-all`
- `POST /api/reports` — Receiver reports a resource
- `GET /api/health`, `GET /api/health/ready` — Liveness & MongoDB readiness checks

## Testing & Backup
- Run automated E2E suite (uses dedicated `SurplusLink_Test` DB):
  ```bash
  npm test
  ```
- Backup & recovery procedures: see [BACKUP_AND_RECOVERY.md](file:///e:/SurplusLink/SurplusLink_Backend/BACKUP_AND_RECOVERY.md).
