# User Authentication System

Signup and login app built with **React, Express, MongoDB, JWT and bcrypt**.

A user registers, the password is hashed with bcrypt before it is saved, the user logs in with
email and password, the server returns a JWT, the dashboard route only opens with a valid token,
the dashboard shows the logged in user's own information, and logout removes the token.
The token also expires after a set time, so an old token stops working.

## Live demo

- Frontend: <https://mern-auth-system-rho.vercel.app>
- Backend API: <https://mern-auth-api-xrnm.onrender.com>

The backend runs on Render's free plan, so the first request after a quiet period can take
about 50 seconds while the instance wakes up.

## Folder structure

```
mern-auth/
├── server/                     Express + MongoDB backend
│   ├── server.js               starts Express, connects to MongoDB
│   ├── models/User.js          the user schema (name, email, password)
│   ├── routes/authRoutes.js    register, login, logout
│   ├── routes/userRoutes.js    GET /api/users/me (dashboard data)
│   ├── middleware/authMiddleware.js   checks the JWT
│   ├── .env                    your settings (MongoDB URI, JWT secret)
│   └── package.json
└── client/                     React frontend (Vite)
    ├── src/App.jsx             all four screens and the routes: /, /register, /login, /dashboard
    ├── src/index.css           the styles for those screens
    ├── src/main.jsx            mounts React
    ├── index.html              page shell
    ├── .env                    backend URL (server_api for the dev proxy, VITE_API_URL for a build)
    └── package.json
```

The frontend is one file of screens, `client/src/App.jsx`:

| Screen | Route | What it does |
|---|---|---|
| Home | `/` | hero, a sample workspace preview, and links to sign in or create an account |
| Create account | `/register` | name, email, password, confirm password -> `POST /api/auth/register` |
| Sign in | `/login` | email and password -> `POST /api/auth/login`, stores the JWT in localStorage |
| Dashboard | `/dashboard` | protected; sends the token to `GET /api/auth/me` and shows email, account ID, member since |

## What each requirement does

| Requirement | Where |
|---|---|
| User registration | `POST /api/auth/register` in `server/routes/authRoutes.js` |
| Hash passwords with bcrypt | `bcrypt.hash(password, 10)` before `User.create` |
| Login with email and password | `POST /api/auth/login`, compares with `bcrypt.compare` |
| Generate JWT after login | `jwt.sign({ id: user._id }, JWT_SECRET, { expiresIn })` |
| Protect dashboard routes | `middleware/authMiddleware.js` runs before `GET /api/auth/me` and `GET /api/users/me` |
| Logout | `POST /api/auth/logout` + the client deletes the token from localStorage |
| User information on dashboard | `GET /api/auth/me` returns the user, the `Dashboard` screen in `App.jsx` displays it |
| Bonus: token expiration | `expiresIn` on the token; an expired token gets `401 Token expired` |
| Bonus: authorization | the dashboard only returns the user whose id is inside the token |

## 1. Get a free MongoDB database (MongoDB Atlas)

1. Sign up at <https://www.mongodb.com/cloud/atlas/register> (free, no card needed).
2. Create a free **M0** cluster.
3. **Database Access** → add a database user with a username and password.
4. **Network Access** → Add IP Address → *Allow access from anywhere* (`0.0.0.0/0`)
   (fine for a college project; restrict it later).
5. **Clusters** → **Connect** → **Drivers** → copy the connection string. It looks like:

   ```
   mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```

   Put your username and password in it, and add a database name before the `?`, for example
   `.../authdb?retryWrites=true&w=majority`.

## 2. Run the backend

```bash
cd server
npm install
```

Open `server/.env` and fill in your values:

```
MONGODB_URI=mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/authdb?retryWrites=true&w=majority
JWT_SECRET=any_long_random_string_you_make_up
JWT_EXPIRES_IN=1h
PORT=5000
CLIENT_URL=http://localhost:5173
```

`CLIENT_URL` is the only browser origin allowed to call the API. Add your deployed
frontend URL there too, separated by a comma, when you host it.

Then start it:

```bash
npm run dev      # restarts automatically when you edit a file (nodemon)
# or
npm start
```

You should see:

```
Connected to MongoDB
Server running on http://localhost:5000
```

## 3. Run the frontend

In a second terminal:

```bash
cd client
npm install
npm run dev
```

Open <http://localhost:5173>. The client reads the backend address from `client/.env`
(`VITE_API_URL=http://localhost:5000`), so change it there if your backend runs elsewhere.

## API

| Method | Endpoint | Body / Header | Result |
|---|---|---|---|
| POST | `/api/auth/register` | `{ name, email, password }` | `201` with the new user, `409` if the email is taken |
| POST | `/api/auth/login` | `{ email, password }` | `200` with `{ token, user }` |
| POST | `/api/auth/logout` | `Authorization: Bearer <token>` | `200` message |
| GET | `/api/auth/me` | `Authorization: Bearer <token>` | `200` with `{ user: { id, email, createdAt } }`, or `401` (the dashboard calls this) |
| GET | `/api/users/me` | `Authorization: Bearer <token>` | `200` with the full user document, or `401` |

Try it with curl:

```bash
# register
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test User","email":"test@example.com","password":"MySecret123"}'

# login (copy the token from the response)
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"MySecret123"}'

# dashboard with the token
curl http://localhost:5000/api/auth/me -H "Authorization: Bearer <paste token here>"

# dashboard without a token -> 401 No token provided
curl http://localhost:5000/api/auth/me
```

## Notes

- **Passwords are never stored in plain text.** The database holds a bcrypt hash like
  `$2b$10$...`. Even you cannot read the original password from it.
- **Logout:** a JWT cannot be "deleted" on the server because the server does not keep sessions.
  So logout calls `/api/auth/logout` and then the browser deletes the token; after that the
  dashboard can no longer be opened. The old token would still be accepted by the server until it
  expires, which is why `JWT_EXPIRES_IN` is kept short. (Making logout invalidate the token
  immediately on the server would need a stored token blacklist, which is outside this assignment.)
- **Expiration:** set `JWT_EXPIRES_IN=30s` in `server/.env`, log in, wait 30 seconds and reload
  the dashboard. The server answers `401 Token expired, please log in again` and the app sends you
  back to the login page with that message.
- `server/.env` is in `.gitignore` because it holds your database password and JWT secret. Do not
  commit it.
