/**
 * Public runtime config (see .env.example). EXPO_PUBLIC_* values are bundled into the app: never put secrets here.
 *   EXPO_PUBLIC_API_URL    backend API base including /api/v1, e.g. http://192.168.1.10:5000/api/v1
 *   EXPO_PUBLIC_ASSET_URL  backend origin for relative upload paths (/uploads/...); defaults to the API origin
 */
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:5000/api/v1").replace(/\/+$/, "");

export const ASSET_URL = (process.env.EXPO_PUBLIC_ASSET_URL ?? API_URL.replace(/\/api\/v\d+$/, "")).replace(/\/+$/, "");

/**
 * Stripe publishable key (pk_...), from the same Stripe account as the backend. Empty = card payment off.
 * Never the secret key.
 */
export const STRIPE_PUBLISHABLE_KEY = process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? "";

/**
 * Socket.IO origin: the API origin without /api/v1 (the socket server runs on the same host:port).
 *   EXPO_PUBLIC_SOCKET_URL  optional override
 */
export const SOCKET_URL = (process.env.EXPO_PUBLIC_SOCKET_URL ?? API_URL.replace(/\/api\/v\d+$/, "")).replace(/\/+$/, "");

/**
 * Google Maps Platform key with Places API (New) enabled (restrict it in Google Cloud). Empty = no address
 * autocomplete: the plain address inputs keep working. Public config only, it is bundled into the app.
 */
export const GOOGLE_MAPS_API_KEY = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY ?? "";
