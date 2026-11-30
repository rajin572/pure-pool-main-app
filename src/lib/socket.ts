import { io, type Socket } from "socket.io-client";
import { SOCKET_URL } from "@/config/env";
import { getAuthToken } from "@/utils/authStorage";

/**
 * One shared Socket.IO connection (the same server as the REST API).
 *  - Auth: the access JWT is read through the `auth` callback, so every (re)connect carries the CURRENT token.
 *  - The server re-verifies every client -> server packet and DISCONNECTS the socket once the handshake token's `exp`
 *    has passed (and rejects a handshake with an expired token with "Unauthorized"). Neither case reconnects on its
 *    own, so both end in `reauthenticate()`: refresh the session (via the registered refresher) and connect again.
 *  - baseApi calls `reconnectSocket()` after every successful token refresh, `disconnectSocket()` when the session ends.
 *  - Failures are logged quietly (dev only); the app keeps working without the socket (polling fallback in the chat).
 */
let socket: Socket | null = null;
/** true between connectSocket() and disconnectSocket() (= a session exists) */
let wanted = false;
/** token of the current/last handshake */
let handshakeToken: string | null = null;
let authReads = 0;
let reauthRun: Promise<void> | null = null;
let autoReauths = 0;
let lastAutoReauth = 0;
let refresher: (() => Promise<unknown>) | null = null;
const listeners = new Set<() => void>();

const log = (...a: unknown[]) => {
  if (__DEV__) console.debug("[socket]", ...a);
};
const emitStatus = () => listeners.forEach((l) => l());

/** `exp` (ms) of a JWT, null when it cannot be read */
const expiresAt = (token: string | null): number | null => {
  try {
    const part = token?.split(".")[1];
    if (!part) return null;
    const b64 = part.replace(/-/g, "+").replace(/_/g, "/");
    const exp = (JSON.parse(atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4))) as { exp?: number }).exp;
    return exp ? exp * 1000 : null;
  } catch {
    return null;
  }
};

/** Registered by the signed-in layout: refreshes the access token when it has expired (an authenticated call does it). */
export const setSocketTokenRefresher = (fn: (() => Promise<unknown>) | null) => {
  refresher = fn;
};

/** Re-authenticate with the current token: drop the connection and connect again. */
const forceReconnect = () => {
  if (!socket || !wanted) return;
  socket.disconnect();
  socket.connect();
};

/** Refresh the session if needed, then reconnect with the fresh token (one run at a time). */
export const reauthenticate = (): Promise<void> => {
  reauthRun ??= (async () => {
    const before = authReads;
    try {
      await refresher?.();
    } catch {
      /* baseApi ends the session when the refresh fails */
    }
    // a token refresh already reconnected (reconnectSocket) -> nothing left to do
    if (wanted && authReads === before && (await getAuthToken())) forceReconnect();
  })().finally(() => {
    reauthRun = null;
  });
  return reauthRun;
};

const create = (): Socket => {
  const s = io(SOCKET_URL, {
    autoConnect: false,
    transports: ["websocket", "polling"],
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 15000,
    timeout: 10000,
    auth: (cb) => {
      authReads += 1;
      getAuthToken()
        .then((token) => {
          handshakeToken = token;
          cb({ token });
        })
        .catch(() => cb({}));
    },
  });

  s.on("connect", () => {
    autoReauths = 0;
    log("connected");
    emitStatus();
  });
  s.on("disconnect", (reason) => {
    log("disconnected:", reason);
    emitStatus();
    // the server dropped us (token expired / revoked): socket.io does not retry this reason by itself
    if (reason === "io server disconnect") autoReauth();
  });
  s.on("connect_error", (err) => {
    log("connect_error:", err.message);
    // handshake refused ("Unauthorized"): socket.io stops retrying; refresh the token and connect again
    if (err.message === "Unauthorized") autoReauth();
  });
  return s;
};

/** Bounded automatic re-authentication (3 tries, 5 s apart) so a suspended account cannot cause a loop. */
const autoReauth = () => {
  if (!wanted || autoReauths >= 3 || Date.now() - lastAutoReauth < 5000) return;
  autoReauths += 1;
  lastAutoReauth = Date.now();
  reauthenticate().catch(() => undefined);
};

export const getSocket = (): Socket => (socket ??= create());

/** Start (or resume) the shared connection. Safe to call repeatedly. */
export const connectSocket = (): Socket => {
  wanted = true;
  const s = getSocket();
  if (!s.connected) s.connect();
  return s;
};

/** Sign-out / session end: close the connection and stop retrying. */
export const disconnectSocket = () => {
  wanted = false;
  autoReauths = 0;
  if (socket) {
    socket.disconnect();
    log("closed");
  }
};

/** After a token refresh (baseApi): reconnect so the connection carries the new access token. No-op without a session. */
export const reconnectSocket = () => {
  if (wanted) forceReconnect();
};

/** App returned to the foreground: make sure the connection is alive. */
export const ensureSocketConnected = () => {
  if (wanted && socket && !socket.connected) {
    autoReauths = 0;
    socket.connect();
  }
};

export const isSocketConnected = () => !!socket?.connected;

/** For useSyncExternalStore: notified on every connect / disconnect. */
export const subscribeSocketStatus = (cb: () => void) => {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
};

/** Resolves true once the socket is connected (false after `ms`). */
const waitConnected = (ms: number): Promise<boolean> =>
  new Promise((resolve) => {
    const s = socket;
    if (!wanted || !s) return resolve(false);
    if (s.connected) return resolve(true);
    const done = (ok: boolean) => {
      clearTimeout(timer);
      s.off("connect", onConnect);
      resolve(ok);
    };
    const onConnect = () => done(true);
    const timer = setTimeout(() => done(false), ms);
    s.on("connect", onConnect);
    s.connect();
  });

type JoinResult = "joined" | "denied" | "timeout";
const emitJoin = (id: string): Promise<JoinResult> =>
  new Promise((resolve) => {
    // a dropped / rejected packet never gets its ack -> timeout
    socket?.timeout(6000).emit("conversation:join", id, (err: unknown, res?: { success?: boolean }) => {
      resolve(err ? "timeout" : res?.success ? "joined" : "denied");
    });
  });

/**
 * Join `conversation:<id>`. Makes sure the connection is alive and its token not expired first; when the server
 * does not answer (token rejected -> it disconnects), re-authenticates once and retries.
 */
export const joinConversation = async (id: string): Promise<boolean> => {
  if (!wanted) return false;
  const exp = expiresAt(handshakeToken);
  if (socket?.connected && exp && exp <= Date.now() + 2000) await reauthenticate();
  if (!(await waitConnected(8000))) return false;
  let result = await emitJoin(id);
  if (result === "timeout") {
    await reauthenticate();
    if (!(await waitConnected(8000))) return false;
    result = await emitJoin(id);
  }
  return result === "joined";
};

export const leaveConversation = (id: string) => {
  if (socket?.connected) socket.emit("conversation:leave", id);
};
