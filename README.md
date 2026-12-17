# SHAPECARE backend

Express + MongoDB (Mongoose) REST API for the SHAPECARE hospital management system.
Setup of the database is in **ATLAS_SETUP.md**. This file covers running it, the API, and viewing data in **MongoDB Compass**.

## Run it
```bash
cd backend
npm install
npm run dev        # auto-restarts on file changes (nodemon)
```
On startup you should see:
```
✅ MongoDB connected (database: shapecare)
✅ Models ready: Admission, Appointment, Bed, Bill, Counter, Doctor, Patient, User
✅ Seeded 10 starter doctors        <- first start only
✅ Seeded 17 starter beds           <- first start only
🚀 SHAPECARE API running on http://localhost:5000
```
Health check: <http://localhost:5000/api/health>

## See your data in MongoDB Compass
1. Install **MongoDB Compass** (free): <https://www.mongodb.com/try/download/compass>
2. Open it → **Add new connection** → paste the **same connection string** you put in `backend/.env` as `MONGODB_URI` (it starts with `mongodb+srv://`) → **Save & Connect**.
3. In the left sidebar open the **`shapecare`** database. You will see these collections:

| Collection | What is in it |
|---|---|
| **patients** | every registered patient, with the generated `uhid` (e.g. `SC-2026-0001`) |
| doctors | doctors and their departments / fees |
| appointments | bookings (`date`, `time`, `status`) |
| beds | beds and whether they are `Available` / `Occupied` |
| admissions | admit / discharge records, discharge summary |
| bills | bills with `items`, `paidAmount`, `pendingAmount`, `payments` |
| users | login accounts (passwords are bcrypt hashes) |
| counters | the running numbers behind UHIDs and bill numbers |

4. Click **patients** → **Documents** tab. Register a patient in the app, then press the **refresh** button in Compass (it does not update by itself) and the new patient appears.

Useful things to type in Compass's **Filter** box (Documents tab):
```js
{ uhid: "SC-2026-0001" }                                  // one patient by UHID
{ name: { $regex: "rahul", $options: "i" } }              // search by name
{ gender: "Female", age: { $gte: 18 } }                   // combine conditions
```
Set **Sort** to `{ createdAt: -1 }` to see the newest first. **Export Data** (top bar) saves the collection as CSV or JSON, handy for the submission.

> ⚠️ Look, but don't edit by hand. In particular **never delete or edit `counters`**: if it is cleared, the next UHID would restart at `0001` and collide with an existing patient.
>
> To confirm the safety indexes exist, open `appointments` → **Indexes** tab: you should see a *unique, partial* index on `doctor, date, time`. `admissions` has two (patient and bed), and `patients` has a unique `uhid`.

## API overview
All routes are under `/api`. Everything except login/register needs `Authorization: Bearer <token>`. Errors are always `{ "message": "..." }`. Full field-level detail is in `../API_CONTRACT.md`.

| Area | Endpoints |
|---|---|
| Auth | `POST /auth/register` · `POST /auth/login` · `GET /auth/me` |
| Dashboard | `GET /dashboard/stats` |
| Patients | `GET /patients?search=` · `POST /patients` · `GET/PUT /patients/:id` |
| Doctors | `GET /doctors?department=&active=true` · `POST /doctors` 🔒 · `PUT /doctors/:id` 🔒 |
| Appointments | `GET /appointments?status=&date=` · `POST /appointments` · `PATCH /appointments/:id/status` |
| Beds | `GET /beds` · `POST /beds` 🔒 |
| Admissions | `GET /admissions?status=&patient=` · `POST /admissions` · `POST /admissions/:id/discharge` |
| Billing | `GET /bills?status=&admission=&patient=` · `POST /bills` · `POST /bills/:id/payments` |

🔒 = admin only. New sign-ups are always `staff`.

## Business rules the server enforces (not just the UI)
- **UHID**: `SC-<year>-<running number>`, generated from an atomic counter, so two simultaneous registrations can never share one.
- **No double booking**: a doctor can have only one *scheduled* appointment per date + time (checked in code and by a unique index). A patient can't be in two appointments at the same time either.
- **No double bed allocation**: a bed is claimed with one atomic update that only succeeds while it is `Available`. A patient can't be admitted twice, and if an admission fails the bed is released again.
- **Discharge needs a settled bill**: no bill, or any pending amount, blocks discharge unless staff explicitly confirm with `allowPending: true`. Discharging frees the bed.
- **Money is computed by the server**: bill total, pending and status are never taken from the browser. Simultaneous payments can't overpay a bill.
- **Safe input**: every id and filter is type-checked (blocks NoSQL-injection such as `{"$ne": null}`), regex search is escaped, passwords are bcrypt-hashed, login is rate-limited, CORS only allows `CLIENT_URL`.
- "Today" and "now" use **Indian Standard Time**, not the server's clock.

## Starter data
On first start, empty `doctors` and `beds` collections get 10 doctors and 17 beds so the app is usable straight away. No patient data is ever seeded. Turn this off with `SEED_REFERENCE_DATA=false`. If you delete those collections in Compass, they are re-created on the next restart.

## Project layout
```
backend/
  server.js                 start-up: connect → build indexes → seed → listen
  src/
    app.js                  middleware + routes
    config/                 env validation, database connection, allowed values
    models/                 one Mongoose schema per collection
    controllers/            the logic for each module
    routes/                 URL → controller (+ auth / admin checks)
    middleware/             JWT check, role check, error handler
    utils/                  validators, dates (IST), seeding
```
