# SHAPECARE API contract (what the frontend expects)

Base path: `/api`. JSON in/out. Protected routes need `Authorization: Bearer <jwt>`.
Errors: HTTP 4xx/5xx with `{ "message": "human readable text" }`. A 401 logs the user out.
Lists are returned as plain arrays. `_id` is the MongoDB id.

## Auth
| Method | Path | Body | Response |
|---|---|---|---|
| POST | /auth/login | `{username,password}` | `{token, user:{name,username,role}}` |
| POST | /auth/register | `{name, username, password}` | `{token, user}` (same shape as login) |
| GET | /auth/me | – | `{user}` |

- Demo admin (seeded): `admin` / `Admin@123`
- `/auth/register` is public but **always creates `role: "staff"`** — ignore any `role` in the body. Validation: name ≥ 2 chars; username 3–20 of `[a-zA-Z0-9_]`, unique, case-insensitive (409 `Username is already taken`); password ≥ 8 chars with a letter and a number. Hash with bcrypt.
- Roles: `admin` and `staff`. **Admin-only:** `POST /doctors`, `PUT /doctors/:id`, `POST /beds` (403 for staff). Everything else needs any logged-in user.
- Every route except `/auth/login` and `/auth/register` requires a valid JWT.

## Dashboard
GET /dashboard/stats → `{patients, appointments, todayAppointments, doctors, admitted, availableBeds, occupiedBeds}`

## Patients
- GET /patients?search= (name / phone / UHID, case-insensitive; newest first)
- POST /patients `{name, age, gender, phone, email?, bloodGroup?, address?}` → patient incl. generated `uhid` (e.g. `SC-2026-0001`)
- GET /patients/:id · PUT /patients/:id
- Patient: `{_id, uhid, name, age, gender, phone, email, bloodGroup, address, createdAt}`

## Doctors
- GET /doctors?department=&active=true
- POST /doctors · PUT /doctors/:id — `{name, department, speciality?, phone, email?, consultationFee, isActive}`

## Appointments
- GET /appointments?status=&date=YYYY-MM-DD → `[{_id, patient:{_id,uhid,name,age,gender,phone}, doctor:{_id,name,department}, department, date:'YYYY-MM-DD', time:'HH:mm', reason, status}]`
- POST /appointments `{patient, doctor, department, date, time, reason?}` (reject double-booking same doctor/date/time with 409)
- PATCH /appointments/:id/status `{status}` — `Scheduled | Completed | Cancelled | No-show`

## Beds & admissions
- GET /beds → `[{_id, bedNumber, ward, type, chargePerDay, status:'Available'|'Occupied', currentPatient:{_id,uhid,name}|null}]`
- POST /beds `{bedNumber, ward, type, chargePerDay}` (bedNumber unique)
- GET /admissions?status=Admitted|Discharged&patient= → `[{_id, patient, doctor, bed:{_id,bedNumber,ward,type,chargePerDay}, admittedAt, dischargedAt, status, reason, dischargeSummary, daysStayed, estimatedRoomCharge}]`
  - `daysStayed` = ceil(days between admittedAt and now/dischargedAt), min 1
  - `estimatedRoomCharge` = daysStayed × bed.chargePerDay
- POST /admissions `{patient, doctor, bed, reason}` — **atomically** mark the bed Occupied only if it is currently Available (409 otherwise); reject if the patient is already admitted.
- POST /admissions/:id/discharge `{dischargeDate, summary, allowPending}`
  - Without `allowPending: true`, reject (400) when the admission has no bill or any pending balance.
  - On success: status Discharged, store date + summary, set the bed back to Available.

## Billing
- GET /bills?status=Unpaid|Partial|Paid&admission=&patient= → `[{_id, billNo, patient, admission, items:[{type,description,amount}], totalAmount, paidAmount, pendingAmount, status, payments:[{amount,method,paidAt}], createdAt}]`
- POST /bills `{patient, admission|null, items:[{type,description,amount}], paidAmount, paymentMethod}`
  - Server computes `totalAmount`, `pendingAmount`, `status`. `paidAmount` ≤ total. Item `type`: `Consultation | Room/Bed | Other`.
- POST /bills/:id/payments `{amount, method}` → updated bill (amount ≤ pendingAmount)
