import { io } from "socket.io-client";

// same host as the REST api (see httpReq), the `token` cookie authenticates the handshake
const SOCKET_URL = location.hostname === "localhost" ? "http://localhost:5000" : undefined

export const createSocket = () =>
  io(SOCKET_URL, {
    withCredentials: true,
    autoConnect: false,
  })

// a password change gets a new cookie in its response, but the server drops this tab's socket
// right away. the reconnect check (GET /users/me) has to wait for that response, otherwise it
// runs with the old, now invalid cookie and logs the user out
let reconnectHold = Promise.resolve()

export const holdSocketReconnect = (promise) => {
  reconnectHold = promise.catch(() => {})
  return promise
}

export const waitForSocketHold = () => reconnectHold
