// Names a spot from its coordinates. Free and keyless, and only allowed from the browser.

import { placeFromLookup } from "./distance";

// Null if the lookup fails; callers fall back to a general name.
export async function placeName(lat: number, lng: number): Promise<string | null> {
  try {
    const response = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`,
      { signal: AbortSignal.timeout(8000) },
    );
    if (!response.ok) return null;
    return placeFromLookup(await response.json());
  } catch {
    return null;
  }
}
