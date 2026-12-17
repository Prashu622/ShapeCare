# Connect SHAPECARE to MongoDB Atlas (free)

You will do four things: **create a cluster → create a database user → allow network access → paste the connection string into `.env`**. About 10 minutes.

## 1. Create the free cluster
1. Go to <https://www.mongodb.com/cloud/atlas/register> and sign up (Google sign-in works).
2. Create a project (any name, e.g. `shapecare`), then **Create a deployment / Build a Database**.
3. Choose **M0 – Free**. Provider **AWS**, region **Mumbai (ap-south-1)** (closest to you). Name it `Cluster0` and click **Create**.

## 2. Create a database user
**Database Access → Add New Database User**
- Authentication: **Password**
- Username: `shapecare_user`
- Password: click **Autogenerate Secure Password** and **copy it now** (you can't see it again).
  - Prefer letters and numbers only. If your password contains characters like `@ : / ? # %`, it must be URL-encoded inside the connection string.
- Built-in role: **Read and write to any database**
- Click **Add User**.

## 3. Allow network access
**Network Access → Add IP Address**
- For local development you can pick **Add Current IP Address**.
- For deployment (Render has no fixed IP) choose **Allow Access From Anywhere** (`0.0.0.0/0`). The database is still protected by the username and password. Do this now to avoid problems later.

## 4. Get the connection string
**Database → Connect → Drivers → Node.js**. Copy the string. It looks like this:

```
mongodb+srv://shapecare_user:<db_password>@cluster0.abcde.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0
```

Edit it in two places:
1. Replace `<db_password>` with your real password (no `<` `>` brackets).
2. Add the database name **`shapecare`** right after `.mongodb.net/` and before the `?`:

```
mongodb+srv://shapecare_user:YourPassword123@cluster0.abcde.mongodb.net/shapecare?retryWrites=true&w=majority&appName=Cluster0
```

## 5. Create `backend/.env`
In VS Code, inside the `backend` folder, copy `.env.example` to a new file named exactly `.env` and fill in:

```
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://<db_username>:<db_password>@cluster0.n8o7ltj.mongodb.net/
JWT_SECRET=<generate it, see below>
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
ADMIN_NAME=Administrator
ADMIN_USERNAME=shapecare_user
ADMIN_PASSWORD=@Prashant_4
```

Generate `JWT_SECRET` by running this in any terminal and pasting the output:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

> `.env` is already in `.gitignore`. **Never commit it or paste it anywhere public.**

## 6. Run it
Open **two terminals** in VS Code.

**Terminal 1 – backend**
```bash
cd backend
npm install
npm run dev
```
You should see:
```
✅ MongoDB connected (database: shapecare)
✅ Admin account created (username: "admin")
🚀 SHAPECARE API running on http://localhost:5000  (development)
```

**Terminal 2 – frontend**
```bash
cd frontend
npm run dev
```

Quick check: open <http://localhost:5000/api/health> in the browser. You should see `"database":"connected"`.

## 7. Prove it works
1. Open <http://localhost:5173> and sign in with **admin / Admin@123**. It should open the dashboard (empty pages are expected for now).
2. Sign out → **Create an account** → register a user. You are logged in as **staff**.
3. Refresh the page. You stay logged in.
4. In Atlas: **Database → Browse Collections → shapecare → users**. You'll see both users. The `password` field is a long `$2a$10$…` hash, never plain text.

## Troubleshooting
| Message | Fix |
|---|---|
| `Missing required environment variable(s)` | The `.env` file is missing, misnamed (`.env.txt`?), or not inside `backend/`. |
| `bad auth : authentication failed` | Wrong password or username in `MONGODB_URI`. Re-check, or reset the password under Database Access. |
| `Server selection timed out` / `ENOTFOUND` | IP not allowed: add it under Network Access, wait ~1 minute, retry. |
| `querySrv ECONNREFUSED` | Your network/ISP blocks SRV DNS lookups. Switch your DNS to `8.8.8.8` (Google), or use a mobile hotspot, then retry. |
| Password has `@` or `#` | URL-encode it (`@` → `%40`, `#` → `%23`) or just reset to a letters-and-numbers password. |
| Login shows "Cannot reach the SHAPECARE server" | The backend (Terminal 1) isn't running. |
| Port 5000 already in use | On macOS, AirPlay uses 5000. Set `PORT=5001` in `.env` **and** change the proxy target in `frontend/vite.config.js` to `http://localhost:5001`. |
