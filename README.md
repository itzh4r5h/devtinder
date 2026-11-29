<div align="center">

# 💻❤️ DevTinder

### Where devs connect.

Swipe right on your next pair-programming partner, co-founder or open-source collaborator.

<br />

![React](https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Redux](https://img.shields.io/badge/Redux_Toolkit-764ABC?style=for-the-badge&logo=redux&logoColor=white)
<br />
![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express_5-000000?style=for-the-badge&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=for-the-badge&logo=mongodb&logoColor=white)
![Socket.io](https://img.shields.io/badge/Socket.io-010101?style=for-the-badge&logo=socketdotio&logoColor=white)
![Razorpay](https://img.shields.io/badge/Razorpay-0C2451?style=for-the-badge&logo=razorpay&logoColor=white)

<br />

[Setup guide](#-setup-guide) ·
[Features](#-features) ·
[Security](#-security) ·
[Tech stack](#-tech-stack) ·
[Deployment](#-deploying-to-a-vps) ·
[API reference](#-api-reference)

</div>

<br />

---

## 📁 Project structure

```
devtinder/
├── backend/     Express 5 REST API + Socket.io server
│   └── src/
│       ├── config/          db connection, premium plans
│       ├── controllers/     auth, user, connection, chat, payment
│       ├── email-templates/ verification, otp and reminder emails
│       ├── jobs/            hourly account cleanup
│       ├── middlewares/     auth, premium gate, rate limits, errors
│       ├── models/          user, connection, conversation, message, payment
│       ├── routes/
│       ├── services/        razorpay
│       └── socket/          real-time chat and presence
│
└── frontend/    React 19 + Vite single page app
    └── src/
        ├── api/        axios + socket.io clients
        ├── components/ shared ui (shadcn based)
        ├── context/    socket provider
        ├── hooks/
        ├── lib/        routing, helpers
        ├── loaders/    react router data loaders
        ├── middlewares/ route guards (guest / protected / premium)
        ├── pages/      home, auth, feed, requests, connections + chat, profile, pricing, settings
        └── store/      redux slices + thunks
```

<br />

---

## 🚀 Setup guide

Follow the steps in order. When you finish, the app runs on **http://localhost:5173** and the API on **http://localhost:5000**.

<br />

### ✅ Step 1: Install the prerequisites

| Tool | Version | Why |
| :--- | :--- | :--- |
| **Node.js** | 22 or newer | runs the backend and the Vite dev server |
| **npm** | comes with Node | installs the packages |
| **MongoDB** | 7 or newer, or a free [Atlas](https://www.mongodb.com/atlas) cluster | the database |
| **Git** | any | clones the repo |

Check them with:

```bash
node -v
npm -v
```

<br />

### ✅ Step 2: Clone the repository

```bash
git clone https://github.com/itzh4r5h/devtinder.git
cd devtinder
```

<br />

### ✅ Step 3: Create the third-party accounts

The backend refuses to start until these keys are set, so collect them first. All four have a free tier.

| Service | What it's used for | Where to get the keys |
| :--- | :--- | :--- |
| **MongoDB Atlas** *(skip if local)* | database | Cluster → **Connect** → Drivers → copy the connection string |
| **ImageKit** | profile picture storage | Dashboard → **Developer options** → public and private key |
| **Resend** | verification, OTP and reminder emails | **API Keys** → create a key, and **Domains** → verify your sending domain |
| **Razorpay** | premium payments | Dashboard in **Test mode** → **Account & Settings** → **API Keys** → generate |

> [!NOTE]
> Emails are sent from `no-reply@devtinder.itzh4r5h.com` (see `backend/src/utils/sendEmail.js`). If you use your own domain, verify it in Resend and change that address.

<br />

### ✅ Step 4: Configure the backend

```bash
cd backend
npm install
```

Create **`backend/.env`**:

```env
# ── server ──────────────────────────────────────────────
PORT=5000
NODE_ENV=dev                          # dev | prod
FRONTEND_URL=http://localhost:5173    # exact origin of the frontend (CORS, socket, email links)
# TRUST_PROXY=1                       # only behind nginx / cloudflare, see deployment

# ── database ────────────────────────────────────────────
DB_CONNECTION_STRING_DEV=mongodb://127.0.0.1:27017/devtinder
DB_CONNECTION_STRING_PROD=            # used when NODE_ENV=prod

# ── auth ────────────────────────────────────────────────
JWT_SECRET=                           # long random string

# ── chat encryption ─────────────────────────────────────
CHAT_ENCRYPTION_KEY=                  # 64 hex characters, see below

# ── images (ImageKit) ───────────────────────────────────
IMAGEKIT_PUBLIC_KEY=
IMAGEKIT_PRIVATE_KEY=
UPLOADS_FOLDER=local                  # images go to devtinder/<folder>, e.g. prod

# ── email (Resend) ──────────────────────────────────────
RESEND_API_KEY=

# ── payments (Razorpay) ─────────────────────────────────
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=              # any string, the same one goes into the Razorpay webhook
```

Generate `JWT_SECRET` and `CHAT_ENCRYPTION_KEY`. Run this twice and paste one value into each:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

> [!WARNING]
> Keep `CHAT_ENCRYPTION_KEY` safe. If you lose or change it, every stored chat message becomes unreadable.

<br />

### ✅ Step 5: Start the backend

```bash
npm run dev
```

You should see the server listening on port **5000**. If it exits immediately, a required variable is missing and the error message names it.

<br />

### ✅ Step 6: Connect the Razorpay webhook

The webhook activates premium even when the browser closes right after paying, for example with UPI apps.

1. Expose your local backend with a tunnel:
   ```bash
   cloudflared tunnel --url http://localhost:5000
   # or
   ngrok http 5000
   ```
2. In the Razorpay dashboard, open **Account & Settings** → **Webhooks** → **Add new webhook**.
3. Set the URL to `<tunnel-url>/api/v1/payment/webhook`.
4. Use the same secret as `RAZORPAY_WEBHOOK_SECRET`.
5. Tick the events **`payment.captured`**, **`order.paid`** and **`payment.failed`**.

<br />

### ✅ Step 7: Start the frontend

Open a **second terminal**:

```bash
cd frontend
npm install
npm run dev
```

The frontend needs **no `.env`**. On `localhost` it talks to `http://localhost:5000` automatically, and in production it uses the same origin (`/api/v1`, `/socket.io`).

<br />

### ✅ Step 8: Try it out

1. Open **http://localhost:5173** and **sign up**.
2. Click the link in the verification email.
3. Pick a plan and pay with a Razorpay [test card or test UPI ID](https://razorpay.com/docs/payments/payments/test-card-details/).
4. Complete your profile (photo, role, tags) to unlock the feed and chat.
5. Sign up a second account in a private window, connect the two and start chatting.

🎉 **You're all set.**

<br />

### 🧰 Scripts

| Where | Command | What it does |
| :--- | :--- | :--- |
| `backend/` | `npm run dev` | start with auto-reload (nodemon) |
| `backend/` | `npm start` | start for production |
| `frontend/` | `npm run dev` | Vite dev server, also reachable on your LAN (`--host`) |
| `frontend/` | `npm run build` | production build into `frontend/dist` |
| `frontend/` | `npm run preview` | serve the production build locally |
| `frontend/` | `npm run lint` | run ESLint |

<br />

---

## ✨ Features

### 🔥 Discover
- **Swipe feed.** Drag or tap a card to mark a developer *interested* or *ignored*, with a refresh for more profiles.
- **Smart feed.** It never shows yourself, existing connections, people you already swiped, or accounts without an active plan.
- **Live feed cleanup.** If someone on your feed sends you a request, their card disappears right away. You answer them from Requests instead.

### 🤝 Connect
- **Requests.** Received and sent tabs. Accept or reject from a swipeable card, and cancel requests you sent.
- **Connections list.** Sorted by the latest message, with unread badges, typing indicators and online dots.
- **Live requests.** New requests show up instantly with a toast. A cancelled request disappears on its own, and you get a toast when someone accepts yours.
- **Disconnect** after a confirmation. This deletes the chat for both people, updates both sides live, and lets you find each other in the feed again later.

### 🔔 Notifications
- **Navbar badges.** Pending requests show on *Requests* and unread messages on *Connections*. On mobile, a dot on the menu button means something is new.
- **Unread count on each connection card.**
- **Always in sync.** Badges update live in every open tab, are counted once even when several events report the same change, and refresh after a reconnect so nothing missed while offline is lost.

### 💬 Real-time chat
- **Instant messaging** over Socket.io with optimistic sending, a retry option on failed messages and infinite scroll for older history.
- **Typing indicator** and **read receipts**.
- **Online presence and last seen** for your connections.
- **Clear chat for yourself.** The other person keeps their copy. Messages are deleted from the database once both people have cleared them.
- **Mobile-first layout.** Phones show either the list or the open chat, and desktop shows both side by side.
- **Unread count** in the navbar.

### 👤 Profile
- Profile picture upload with a preview before saving.
- Name, age, gender, role, experience, description, tech tags and GitHub, LinkedIn and X links.
- **Completion progress bar.** The feed and chat unlock at 100%.

### 👑 Premium (Razorpay)
- **Monthly** (₹299) and **Yearly** (₹3,229, 10% off) plans with one-time payments and no auto-renew.
- Checkout includes payment verification, background status polling and recovery if the popup is closed after paying.
- **Extending early adds time** on top of the current plan.
- Shows the plan and expiry in the navbar, with a billing history page in settings.
- Automatic redirects to **pricing** (never paid) or **renew** (expired) when a plan is needed.

### ⚙️ Account settings
- **Change password.** You stay signed in on this device, and every other session is signed out.
- **Change email** with a 6-character code sent to the new address. If you refresh the page, you continue where you left off.
- **Delete account** after confirming your password. Your profile, connections, requests, chats and photo are deleted.

### 🔐 Authentication
- Sign up, email verification link, resend with a cooldown, sign in and sign out.
- **Forgot password** with an emailed code. A successful reset also unlocks a locked sign-in.

### 🧹 Account lifecycle
- New accounts have **7 days** after verifying their email to buy a plan, with reminder emails on the last 3 days.
- Expired plans have **6 months** to renew, with reminder emails on the last 5 days.
- An hourly job deletes accounts that pass those deadlines. Payment records are kept.

<br />

---

## 🛡️ Security

| Area | What's in place |
| :--- | :--- |
| 🔑 **Passwords** | Hashed with **bcrypt** (12 rounds). Strong passwords are required: 8 to 20 characters with upper case, lower case, a number and a symbol. |
| 🍪 **Sessions** | A JWT in an **httpOnly** cookie with `sameSite: lax` (and `secure` in production), so JavaScript can't read the token. Sessions expire after 1 day. |
| 🔄 **Session revocation** | Changing the password signs out every other session and drops their chat sockets. |
| ✉️ **Email verification** | Single-use verification tokens are stored only as a **SHA-256 hash**. |
| 🔢 **One-time codes** | Reset and change-email codes are hashed, compared in **constant time**, expire after **10 minutes** and allow **5 attempts**. |
| 🚫 **Brute-force lockouts** | 5 wrong passwords lock **sign-in for 24 hours**. 5 wrong passwords in settings lock **change password, change email and delete account for 30 minutes**. |
| ⏱️ **Rate limiting** | **20 requests per 15 minutes** per IP on sign-up, sign-in and the verify, resend, forgot and reset routes, and per user on the account settings routes. Responses include `Retry-After`. |
| 🔒 **Encrypted chats** | Messages are stored encrypted with **AES-256-GCM**, using a separate key per conversation derived with **HKDF-SHA256**. |
| 💳 **Payments** | Checkout signatures and webhooks are verified with **HMAC-SHA256** in constant time. Premium is granted once per payment, even if verify and the webhook both arrive. |
| 🧱 **Access control** | The premium gate covers every feature route and the socket handshake (**402** with `PREMIUM_REQUIRED` or `PREMIUM_EXPIRED`). Chat requires a completed profile and an accepted connection. |
| 🧾 **Input validation** | **Joi** schemas on every request body, with the same rules repeated in the frontend for instant feedback. |
| 🖼️ **Uploads** | png, jpeg and webp only, **2 MB** maximum, one file per request, stored on ImageKit. |
| 🌐 **CORS** | Only `FRONTEND_URL` is allowed, with credentials. |
| 🔁 **Proxy aware** | `TRUST_PROXY` makes rate limits use the real client IP behind nginx or Cloudflare. |

<br />

---

## 🧱 Tech stack

<table>
<tr>
<td valign="top" width="50%">

### 🎨 Frontend

| | |
| :--- | :--- |
| **Framework** | React 19 |
| **Build tool** | Vite 8 |
| **Routing** | React Router 8 (data loaders, middleware) |
| **State** | Redux Toolkit |
| **Styling** | Tailwind CSS v4 + shadcn/ui |
| **Animation** | Motion |
| **Forms** | React Hook Form + Joi |
| **HTTP** | Axios |
| **Real-time** | Socket.io client |
| **Payments** | Razorpay Checkout |
| **Toasts** | React Toastify |

</td>
<td valign="top" width="50%">

### ⚙️ Backend

| | |
| :--- | :--- |
| **Runtime** | Node.js |
| **Framework** | Express 5 |
| **Database** | MongoDB + Mongoose 9 |
| **Real-time** | Socket.io |
| **Auth** | JSON Web Tokens + bcrypt |
| **Validation** | Joi + validator |
| **Uploads** | Multer → ImageKit |
| **Email** | Resend |
| **Payments** | Razorpay |
| **Rate limiting** | express-rate-limit |

</td>
</tr>
</table>

<br />

---

## 🌍 Deploying to a VPS

The frontend expects the API on the **same domain**, under `/api/v1` and `/socket.io`. Put nginx in front of both.

**1. Build the frontend** and copy `frontend/dist` to the server, for example `/var/www/devtinder`:

```bash
cd frontend && npm run build
```

**2. Run the backend** with `npm start`, using a process manager such as **pm2**, and production values in `.env`:

```env
NODE_ENV=prod
FRONTEND_URL=https://your-domain.com
UPLOADS_FOLDER=prod
TRUST_PROXY=1        # nginx only (or nginx + cloudflare with the real_ip lines below)
```

**3. Configure nginx:**

```nginx
server {
    listen 80;
    server_name your-domain.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl;
    http2 on;
    server_name your-domain.com;

    ssl_certificate     /etc/ssl/cloudflare/origin.pem;   # or Let's Encrypt
    ssl_certificate_key /etc/ssl/cloudflare/origin.key;

    # behind Cloudflare: real visitor IP (full list at https://www.cloudflare.com/ips/)
    # set_real_ip_from 173.245.48.0/20;  ...
    # real_ip_header CF-Connecting-IP;

    root /var/www/devtinder;
    index index.html;

    location /api/ {
        proxy_pass http://127.0.0.1:5000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location /socket.io/ {
        proxy_pass http://127.0.0.1:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_read_timeout 3600s;
    }

    location /assets/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
        try_files $uri =404;
    }

    location / {
        try_files $uri $uri/ /index.html;
        add_header Cache-Control "no-cache";
    }
}
```

**4. Point the Razorpay webhook** at `https://your-domain.com/api/v1/payment/webhook`.

> [!TIP]
> On Cloudflare, use the **Full (strict)** SSL mode with a Cloudflare Origin Certificate on nginx. Leave port 5000 closed in the firewall, because nginx reaches it on `127.0.0.1`.

<br />

---

## 📚 API reference

All routes are prefixed with **`/api/v1`**. Authentication uses the `token` cookie.

<details>
<summary><b>🔐 Auth</b>: <code>/auth</code></summary>

<br />

| Method | Route | Description |
| :--- | :--- | :--- |
| `POST` | `/signup` | create an account and send the verification email |
| `POST` | `/verify-email` | verify with the emailed token, which also signs you in |
| `POST` | `/resend-verification` | send the verification email again |
| `POST` | `/signin` | sign in |
| `POST` | `/signout` | sign out |
| `POST` | `/forgot-password` | email a reset code |
| `POST` | `/reset-password` | reset with the code |
| `PATCH` | `/change-password` | `{ currentPassword, newPassword }` |
| `POST` | `/change-email` | `{ newEmail, password }`, sends a code to the new address |
| `POST` | `/change-email/resend` | send the code again |
| `POST` | `/change-email/verify` | `{ otp }` |
| `DELETE` | `/change-email` | cancel the change |

</details>

<details>
<summary><b>👤 Users</b>: <code>/users</code></summary>

<br />

| Method | Route | Description |
| :--- | :--- | :--- |
| `GET` | `/me` | the signed-in user, including plan and email-change state |
| `PATCH` | `/edit` | update the profile *(premium)* |
| `PATCH` | `/pic` | upload the profile picture, multipart field `pic` *(premium)* |
| `DELETE` | `/me` | `{ password }`, deletes the account |

</details>

<details>
<summary><b>🤝 Connections</b>: <code>/connection</code> <i>(premium)</i></summary>

<br />

| Method | Route | Description |
| :--- | :--- | :--- |
| `GET` | `/feed` | profiles to swipe |
| `POST` | `/req` | send a request (interested or ignored) |
| `GET` | `/req` | pending requests you sent |
| `POST` | `/review` | accept or reject a received request |
| `GET` | `/review` | received requests |
| `GET` | `/view` | your connections, each with its `unread` message count |
| `GET` | `/notifications` | badge counts: `{ pendingRequests, unreadMessages, unreadByUser }` |
| `DELETE` | `/:connection_id` | disconnect. Deletes the connection and the chat for both users |

</details>

<details>
<summary><b>💬 Chat</b>: <code>/chat</code> + Socket.io <i>(premium, completed profile)</i></summary>

<br />

| Method | Route | Description |
| :--- | :--- | :--- |
| `GET` | `/conversations` | conversations with the last message and unread count |
| `GET` | `/:userId/messages?before=<id>&limit=30` | messages, oldest to newest. Pass `nextCursor` as `before` for older ones |

**Socket events.** These use the same origin as the API and authenticate with the cookie.

| Direction | Event | Payload / ack |
| :--- | :--- | :--- |
| emit | `chat:send` | `{ toUserId, text }` → `{ success, message }` |
| emit | `chat:typing` | `{ toUserId }` |
| emit | `chat:read` | `{ userId }` → `{ success, conversationId, readAt }` |
| emit | `chat:clear` | `{ userId }` → `{ success, conversationId, clearedAt }` |
| emit | `presence:list` | `{}` → `{ success, users: [{ userId, online, lastSeenAt }] }` |
| listen | `chat:message` · `chat:typing` · `chat:read` · `chat:cleared` | new messages, typing, read receipts, clears from your other tabs |
| listen | `presence:online` · `presence:offline` | `{ userId, lastSeenAt? }`, sent only to your connections |
| listen | `request:received` | `{ connectionId, user }`, someone sent you a request |
| listen | `request:cancelled` | `{ connectionId }`, the sender cancelled it |
| listen | `request:reviewed` | `{ connectionId, status }`, you accepted or rejected a request (all your tabs) |
| listen | `request:accepted` | `{ connectionId, user }`, someone accepted the request you sent |
| listen | `connection:removed` | `{ connectionId, conversationId, userId }`, sent to both users when either one disconnects |

</details>

<details>
<summary><b>💳 Payment</b>: <code>/payment</code> <i>(signed in, premium not required)</i></summary>

<br />

| Method | Route | Description |
| :--- | :--- | :--- |
| `GET` | `/plans` | plans and prices (amounts in paise) |
| `POST` | `/order` | `{ plan: "monthly" \| "yearly" }`, creates a Razorpay order |
| `POST` | `/verify` | Checkout success response, activates premium |
| `GET` | `/order/:orderId` | order status, for polling |
| `DELETE` | `/order/:orderId` | cancel an abandoned, unpaid order |
| `GET` | `/history` | paid and failed payments, newest first |
| `POST` | `/webhook` | called by Razorpay, verified with `RAZORPAY_WEBHOOK_SECRET` |

**Premium errors.** Gated routes and the socket handshake return **402** with a `code`:
- `PREMIUM_REQUIRED`: the user never paid, so send them to `/pricing`.
- `PREMIUM_EXPIRED`: the plan ran out, so send them to `/renew`.

</details>

<br />

---

<div align="center">

Made for developers with ❤️ by **Harsh**

</div>
