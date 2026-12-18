<div align="center">

<img src="docs/architecture.svg" alt="SHAPECARE: patient journey and architecture" width="100%" />

<br />

# SHAPECARE

**A simple, working Hospital Management System: from patient registration to discharge.**

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-18+-339933?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb&logoColor=white)
![JWT](https://img.shields.io/badge/Auth-JWT-FB015B?logo=jsonwebtokens&logoColor=white)

[Live Demo](#-live-demo) · [Features](#-features) · [Run Locally](#-run-it-locally) · [API](#-api-overview) · [Deploy](#-deployment) · [Troubleshooting](#-troubleshooting)

</div>

---

## About

SHAPECARE takes a patient through the basic hospital workflow in one place:

> **Register** → **Book appointment** → **Admit & allocate a bed** → **Bill** → **Discharge**

It was built for the CodeShape Software Solutions internship assignment. The React frontend talks to a Node/Express REST API, which stores everything in MongoDB Atlas. The rules that matter (no double-booked doctors, no double-allocated beds, no discharge with an unpaid bill) are enforced **on the server and in the database**, not just in the UI.

## 🌐 Live Demo

| | Link |
|---|---|
| Frontend (Vercel) | `https://YOUR-APP.vercel.app` |
| Backend API (Render) | `https://YOUR-API.onrender.com` |
| Health check | `https://YOUR-API.onrender.com/api/health` |

> **Note:** the backend runs on Render's free tier, which sleeps when idle. The first request after a quiet period can take about a minute. Wait a moment and retry.

**Logging in:** anyone can create a **staff** account from the *Sign up* page. Admin credentials are not published here. They are shared with the reviewers separately.

## ✨ Features

| Module | What it does |
|---|---|
| **Authentication** | Sign up and sign in with JWT. Passwords are hashed with bcrypt. Two roles: `admin` and `staff`. |
| **Patients** | Register a patient and get a unique **UHID** (e.g. `SC-2026-0001`). Search, view and edit records. |
| **Doctors** | Doctor directory with department, speciality, consultation fee and active status. Only an admin can add or edit doctors. |
| **Appointments** | Book a doctor for a date and time slot. Double booking is rejected. View all appointments and update their status (Scheduled, Completed, Cancelled, No-show). |
| **Beds & Admission** | Live bed board by ward. Admit a patient to an available bed, and the bed is claimed atomically. Only an admin can add beds. |
| **Billing** | Itemised bills with a generated bill number (`BILL-2026-0001`). Totals are computed by the server. Record partial or full payments. Status shows **Paid** or **Pending**. |
| **Discharge** | Discharge is blocked until the bill is settled. On discharge the bed is released back to *Available*. |
| **Dashboard** | At-a-glance counts: patients, appointments (including today's), active doctors, admitted patients, and occupied and free beds. |

## 🧰 Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite 5, React Router 6, lucide-react icons, plain CSS |
| Backend | Node.js 18+ (ESM), Express 4, Mongoose 8 |
| Database | MongoDB Atlas (free M0 cluster) |
| Security | bcryptjs, jsonwebtoken, helmet, cors allow-list, express-rate-limit |
| Hosting | Vercel (frontend), Render (backend) |

## 🛡️ Business Rules That Are Enforced

- **Unique IDs.** UHIDs and bill numbers come from an atomic counter, so two simultaneous registrations never get the same number.
- **No double booking.** A unique partial index on *doctor + date + time* (for scheduled appointments) makes the database itself reject a clash.
- **No double bed allocation.** A bed is claimed with a single atomic update that only succeeds if it is still *Available*. If the admission then fails, the bed is rolled back.
- **One active admission** per patient and per bed (unique partial indexes).
- **Server-side billing.** The server calculates totals. Payments cannot exceed the amount due, even with two payments arriving at the same time.
- **Discharge needs a settled bill.** No bill, or a pending balance, blocks discharge unless it is explicitly overridden.
- **Safe roles.** Public signup always creates `staff`. The role is re-read from the database on every request, and the client can never choose it.
- **Input safety.** IDs and query parameters are type-checked (NoSQL-injection guard), and search text is regex-escaped.
- **Indian Standard Time.** "Today" and "now" are always calculated in IST (`Asia/Kolkata`).

## 🚀 Run It Locally

**You need:** [Node.js 18+](https://nodejs.org), [Git](https://git-scm.com), and a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster. Atlas setup takes about 5 minutes and is explained in [`backend/ATLAS_SETUP.md`](backend/ATLAS_SETUP.md).

### 1. Clone

```bash
git clone https://github.com/YOUR-USERNAME/shapecare.git
cd shapecare
```

### 2. Start the backend

```bash
cd backend
npm install
cp .env.example .env        # Windows (PowerShell): copy .env.example .env
```

Open `backend/.env` and fill in at least `MONGODB_URI` and `JWT_SECRET`. Generate a secret with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Also change `ADMIN_PASSWORD` from the default before you start. Then run:

```bash
npm run dev
```

You should see the server connect to MongoDB and listen on **http://localhost:5000**. Check `http://localhost:5000/api/health`.

On first start the app creates the admin account (only if none exists) and fills empty `doctors` and `beds` collections with starter data so it is usable straight away. No patient data is ever seeded.

### 3. Start the frontend

Open a **second terminal**:

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173**. In development, Vite proxies `/api` to `localhost:5000`, so `VITE_API_URL` stays empty.

### 4. See your data in MongoDB Compass (optional)

Open [MongoDB Compass](https://www.mongodb.com/products/compass), connect with the same `MONGODB_URI` you put in `.env`, and open the **`shapecare`** database. Registered patients appear in the `patients` collection. Compass doesn't auto-refresh, so click the refresh icon after making changes in the app.

> ⚠️ Never edit or delete the `counters` collection. It is what keeps UHIDs and bill numbers unique.

## ⚙️ Environment Variables

### Backend (`backend/.env`)

| Variable | Required | Description |
|---|:---:|---|
| `MONGODB_URI` | ✅ | Atlas connection string, including the `/shapecare` database name |
| `JWT_SECRET` | ✅ | Long random string (32+ characters) used to sign tokens |
| `CLIENT_URL` | ✅ | Allowed frontend origin(s), comma-separated, **no trailing slash** |
| `PORT` | | Default `5000` |
| `NODE_ENV` | | `development` or `production` |
| `JWT_EXPIRES_IN` | | Token lifetime, default `7d` |
| `ADMIN_NAME` | | Name of the auto-created admin |
| `ADMIN_USERNAME` | | Username of the auto-created admin |
| `ADMIN_PASSWORD` | | Password of the auto-created admin. **Change the default.** |
| `SEED_REFERENCE_DATA` | | `true` (default) seeds starter doctors and beds into empty collections |

### Frontend (`frontend/.env`)

| Variable | Required | Description |
|---|:---:|---|
| `VITE_API_URL` | production only | Backend URL **including `/api`**, e.g. `https://YOUR-API.onrender.com/api`. Leave empty locally. |

## 🔌 API Overview

Base path: `/api`. Every route except `signup`/`login` and the health check needs `Authorization: Bearer <token>`. Full field-level details are in [`API_CONTRACT.md`](API_CONTRACT.md).

| Area | Endpoints |
|---|---|
| Health | `GET /api/health` |
| Auth | `POST /auth/register` · `POST /auth/login` · `GET /auth/me` |
| Dashboard | `GET /dashboard/stats` |
| Patients | `GET /patients` · `POST /patients` · `GET /patients/:id` · `PUT /patients/:id` |
| Doctors | `GET /doctors` · `POST /doctors` 🔒 · `PUT /doctors/:id` 🔒 |
| Appointments | `GET /appointments` · `POST /appointments` · `PATCH /appointments/:id/status` |
| Beds | `GET /beds` · `POST /beds` 🔒 |
| Admissions | `GET /admissions` · `POST /admissions` · `POST /admissions/:id/discharge` |
| Billing | `GET /bills` · `POST /bills` · `POST /bills/:id/payments` |

🔒 = admin only.

## ☁️ Deployment

The backend and frontend are deployed separately. **Deploy the backend first**, because the frontend needs its URL.

### Database: MongoDB Atlas

In Atlas, go to **Network Access** and allow `0.0.0.0/0`. Render's outgoing IP addresses change, so a fixed IP won't work on the free plan.

### Backend on Render (Web Service)

| Setting | Value |
|---|---|
| Root Directory | `backend` |
| Build Command | `npm install` |
| Start Command | `npm start` |
| Health Check Path | `/api/health` |

Add the environment variables from the table above. Set `NODE_ENV=production`, and set `CLIENT_URL` to your Vercel URL with no trailing slash. You will know the Vercel URL after the next step, so come back and update `CLIENT_URL` once you have it.

### Frontend on Vercel

| Setting | Value |
|---|---|
| Root Directory | `frontend` |
| Framework Preset | Vite |
| Build Command | `npm run build` |
| Output Directory | `dist` |
| Environment Variable | `VITE_API_URL=https://YOUR-API.onrender.com/api` |

`frontend/vercel.json` already rewrites all routes to `index.html`, so refreshing on a page such as `/patients` works.

> **Important:** Vite bakes environment variables in at **build time**. If you change `VITE_API_URL`, you must **redeploy** the frontend for it to take effect.

## 🗂️ Project Structure

```text
shapecare/
├── docs/
│   └── architecture.svg        # the figure at the top of this README
├── API_CONTRACT.md             # field-level API reference
├── frontend/
│   ├── vercel.json             # SPA rewrite for Vercel
│   └── src/
│       ├── api/client.js       # fetch wrapper (token, errors, API base URL)
│       ├── context/            # auth and toast providers
│       ├── components/         # layout, shared UI, patient picker
│       └── pages/              # Login, Signup, Dashboard, Patients, Doctors,
│                               # Appointments, Beds, Billing, Discharge
└── backend/
    ├── server.js               # connect → init models → seed → listen
    ├── ATLAS_SETUP.md          # step-by-step Atlas guide
    └── src/
        ├── app.js              # middleware and route mounting
        ├── models/             # User, Patient, Doctor, Appointment, Bed,
        │                       # Admission, Bill, Counter
        ├── controllers/        # business logic per module
        ├── routes/             # Express routers
        ├── middleware/         # auth (protect, requireRole), error handler
        └── utils/              # validators, IST dates, seeders
```

## 🩺 Troubleshooting

| Symptom | Cause and fix |
|---|---|
| **"Route not found: POST /auth/login"** on the live site | `VITE_API_URL` is missing the `/api` suffix. Set it to `https://YOUR-API.onrender.com/api` on Vercel and **redeploy**. |
| **"Cannot reach the SHAPECARE server"** or a CORS error | The Render service is asleep (wait about a minute and retry), or `CLIENT_URL` doesn't exactly match your Vercel URL (check for a trailing slash or `http` vs `https`). |
| Backend crashes at startup | Check `MONGODB_URI` and `JWT_SECRET`. Make sure the Atlas user and password are right and Network Access allows your IP (`0.0.0.0/0` on Render). |
| Can't sign in as `admin` | `admin` is a reserved name, so signup only creates **staff** accounts. The admin is created from `ADMIN_*` on first start, only if no admin exists yet. To fix it, either change a user's `role` to `admin` in Compass and sign in again, or delete the old admin document, set `ADMIN_*`, and restart so it is re-seeded. |
| Changes in Compass don't show | Compass doesn't auto-refresh. Click the refresh icon. |
| Port 5000 already in use | Change `PORT` in `backend/.env` and update the proxy target in `frontend/vite.config.js`. |


## 🗺️ Roadmap

- Prescriptions and medical history per patient
- Printable bill and discharge summary (PDF)
- Doctor-wise availability calendar
- Automated test suite and CI
- Audit log of who changed what

## 👤 Author

**Prashant Kr. Maurya**
M.Tech CSE, IIT Patna

[GitHub](https://github.com/YOUR-USERNAME) · [LinkedIn](https://www.linkedin.com/in/YOUR-PROFILE)


---

<div align="center">

If you found this project useful, consider giving it a ⭐

</div>
