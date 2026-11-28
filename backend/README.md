# DevTinder Backend

## API's List

### Auth - prefix (/api/v1/auth)
- POST /signup
- POST /signin
- POST /signout


### Users - prefix (/api/v1/auth)
- GET /me
- PATCH /edit


### Connections - prefix (/api/v1/connection)
- POST /req - for sending connection request
- GET /req - for viewing all the sent request which are in pending state i.e. not accepted or rejected yet
- POST /review - for accepting or rejecting receieved requests
- GET /review - for viewing received requests
- GET /view - for viewing all the connections
- GET /feed - for getting all users who are not connected to each other




### Chat - prefix (/api/v1/chat)
Only for logged in users with a completed profile. Chat works only between accepted connections.
- GET /conversations - all conversations with the other user, last message and unread count
- GET /:userId/messages?before=<messageId>&limit=30 - messages with a connection (oldest -> newest, use `nextCursor` as `before` for older ones)

#### Socket.IO events (same origin as the API, auth via the `token` cookie)
- emit `chat:send` `{ toUserId, text }` -> ack `{ success, message }`
- emit `chat:typing` `{ toUserId }`
- emit `chat:read` `{ userId }` -> ack `{ success, conversationId, readAt }`
- emit `chat:clear` `{ userId }` -> ack `{ success, conversationId, clearedAt }` - clears the chat only for you; once both users have cleared, messages older than both clears are deleted from the db
- emit `presence:list` -> ack `{ success, users: [{ userId, online, lastSeenAt }] }` - status of all your connections
- listen `chat:message`, `chat:typing` `{ userId }`, `chat:read` `{ conversationId, userId, readAt }`, `chat:cleared` `{ conversationId, clearedAt }` (your other tabs)
- listen `presence:online` `{ userId }`, `presence:offline` `{ userId, lastSeenAt }` - only sent to your connections

#### Encryption
Messages are encrypted with AES-256-GCM before being stored. Each conversation has its own key derived (HKDF-SHA256) from `CHAT_ENCRYPTION_KEY`.
Generate the key with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` and add it to `.env` - the server won't start without it, and losing/changing it makes existing messages unreadable.

### Payment - prefix (/api/v1/payment)
DevTinder is premium only. These routes need a logged in user but **not** premium, so unpaid and expired users can buy or renew.
- GET /plans - pricing cards: monthly ₹299, yearly ₹3229 (₹3588 with 10% off). Amounts are in paise.
- POST /order - `{ "plan": "monthly" | "yearly" }` -> `{ order: { orderId, amount, currency, keyId, plan, prefill } }` for Razorpay Checkout
- POST /verify - the Checkout success response `{ razorpay_order_id, razorpay_payment_id, razorpay_signature }` -> activates premium right away
- GET /order/:orderId - `{ order: { status: created | paid | failed, failureReason, ... }, premiumPlan, premiumExpiresAt }`, poll after Checkout
- GET /history - paid and failed payments, newest first
- POST /webhook - called by Razorpay, not the frontend. Handles `payment.captured` / `order.paid` (activate) and `payment.failed` (mark failed), verified with `RAZORPAY_WEBHOOK_SECRET`

Verify and the webhook can both arrive for the same payment; premium is only added once. Renewing early stacks the new period onto the current expiry.

#### Premium gating
Every connection and chat route, `PATCH /users/edit`, `PATCH /users/pic` and the socket handshake need an active plan. Otherwise they respond **402** with a `code`:
- `PREMIUM_REQUIRED` - never paid -> send the user to the pricing page
- `PREMIUM_EXPIRED` - the plan ran out -> send the user to the renew page

`GET /users/me` stays open and returns `premiumPlan` and `premiumExpiresAt`. Unpaid and expired users are hidden from the feed and can't receive requests.

#### Account lifecycle
- After verifying the email, a user has **7 days** to buy premium. A warning email goes out once a day for the last 3 days, then the account is deleted.
- After a paid plan expires, the user has **6 months** to renew. A warning email goes out once a day for the last 5 days, then the account is deleted.
- Deleting an account removes the user, their connections and requests, their chats and their profile pic. Payment records are kept.
- A job inside the server runs on startup and then every hour (single server only).

#### Env
`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` and `RAZORPAY_WEBHOOK_SECRET` are required, and the server won't start without them.
To set up the webhook, open the Razorpay dashboard -> Settings -> Webhooks and add `<backend url>/api/v1/payment/webhook` with the events `payment.captured`, `order.paid` and `payment.failed`, using the same secret as `RAZORPAY_WEBHOOK_SECRET`. Locally, expose the backend with a tunnel (ngrok / cloudflared).



## 🚀 Tech Stack

![MongoDB](https://img.shields.io/badge/MongoDB-%2347A248.svg?style=for-the-badge&logo=mongodb&logoColor=white) ![Express](https://img.shields.io/badge/Express-%23000000.svg?style=for-the-badge&logo=express&logoColor=white) ![Node.js](https://img.shields.io/badge/Node.js-%23339933.svg?style=for-the-badge&logo=node.js&logoColor=white) ![JWT](https://img.shields.io/badge/JWT-%23000000.svg?style=for-the-badge&logo=jsonwebtokens&logoColor=white)