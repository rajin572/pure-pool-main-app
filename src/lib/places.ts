import { GOOGLE_MAPS_API_KEY } from "@/config/env";

/**
 * Google Places API (New) over plain fetch: address autocomplete for the pool location step.
 * Every call fails soft (returns []/null): without a key or on any error the plain inputs keep working.
 * Autocomplete + Place Details share one session token (billed as one session), renewed after each pick.
 */
export const PLACES_ENABLED = GOOGLE_MAPS_API_KEY.length > 0;

const BASE = "https://places.googleapis.com/v1";

export interface PlaceSuggestion {
  placeId: string;
  /** street line, e.g. "Calle Larga 12" */
  main: string;
  /** rest of the address, e.g. "Marbella, Spain" */
  secondary: string;
}

export interface PlaceDetails {
  lat: number;
  lng: number;
  /** street (+ number), "" when Google has no street for the place */
  street: string;
  postalCode: string;
  /** locality (falls back to the province) */
  city: string;
  formattedAddress: string;
}

/** Session tokens must be URL-safe and at most 36 characters (a v4 UUID). */
export const newSessionToken = () =>
  "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16);
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });

/**
 * Restricted (not just biased) to Spain: the company only serves pools there, so a suggestion outside Spain
 * could never be a valid pool address.
 */
export async function autocompleteAddress(input: string, sessionToken: string, signal?: AbortSignal): Promise<PlaceSuggestion[]> {
  if (!PLACES_ENABLED || input.trim().length < 3) return [];
  try {
    const res = await fetch(`${BASE}/places:autocomplete`, {
      method: "POST",
      signal,
      headers: { "Content-Type": "application/json", "X-Goog-Api-Key": GOOGLE_MAPS_API_KEY },
      body: JSON.stringify({ input: input.trim(), sessionToken, includedRegionCodes: ["es"] }),
    });
    if (!res.ok) return [];
    const json = (await res.json()) as {
      suggestions?: {
        placePrediction?: {
          placeId?: string;
          text?: { text?: string };
          structuredFormat?: { mainText?: { text?: string }; secondaryText?: { text?: string } };
        };
      }[];
    };
    const out: PlaceSuggestion[] = [];
    for (const s of json.suggestions ?? []) {
      const p = s.placePrediction;
      if (!p?.placeId) continue;
      const main = p.structuredFormat?.mainText?.text ?? p.text?.text ?? "";
      if (!main) continue;
      out.push({ placeId: p.placeId, main, secondary: p.structuredFormat?.secondaryText?.text ?? "" });
    }
    return out;
  } catch {
    return [];
  }
}

interface Component {
  longText?: string;
  types?: string[];
}

export async function getPlaceDetails(placeId: string, sessionToken: string): Promise<PlaceDetails | null> {
  if (!PLACES_ENABLED) return null;
  try {
    const res = await fetch(`${BASE}/places/${encodeURIComponent(placeId)}?sessionToken=${encodeURIComponent(sessionToken)}`, {
      headers: { "X-Goog-Api-Key": GOOGLE_MAPS_API_KEY, "X-Goog-FieldMask": "location,addressComponents,formattedAddress" },
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      location?: { latitude?: number; longitude?: number };
      addressComponents?: Component[];
      formattedAddress?: string;
    };
    const lat = json.location?.latitude;
    const lng = json.location?.longitude;
    if (typeof lat !== "number" || typeof lng !== "number") return null;
    const part = (type: string) => json.addressComponents?.find((c) => c.types?.includes(type))?.longText ?? "";
    const route = part("route");
    const number = part("street_number");
    return {
      lat,
      lng,
      street: route ? (number ? `${route}, ${number}` : route) : "",
      postalCode: part("postal_code"),
      city: part("locality") || part("postal_town") || part("administrative_area_level_2"),
      formattedAddress: json.formattedAddress ?? "",
    };
  } catch {
    return null;
  }
}
