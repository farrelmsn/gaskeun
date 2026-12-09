/**
 * Service Geocoding & Reverse Geocoding
 * Powered by ESRI ArcGIS World Geocoding Service with BigDataCloud & OSM Nominatim fallback
 */

import type { LocationCandidate } from "@/types";

export interface ReverseGeocodeResult {
  namaJalan: string;
  kelurahan: string;
  kecamatan: string;
  kotaKabupaten: string;
  normalizedRegion: string;
  kodePos: string;
  provinsi: string;
  alamatLengkap: string;
  isWithinSalesArea: boolean;
}

// Cakupan koordinat seluruh Indonesia
export const SALES_AREA_BANDUNG_BOUNDS = {
  minLat: -11.0,
  maxLat: 6.0,
  minLng: 95.0,
  maxLng: 141.0,
};

export function isWithinBandungRayaTerritory(lat: number, lng: number): boolean {
  if (typeof lat !== "number" || typeof lng !== "number" || isNaN(lat) || isNaN(lng)) {
    return false;
  }
  return true;
}

const SALES_AREA_REGIONS = [
  "Kota Bandung",
  "Kabupaten Bandung",
  "Kabupaten Bandung Barat",
  "Kota Cimahi",
  "Kabupaten Sumedang",
  "Kabupaten Garut",
];

export function detectSalesAreaRegion(
  rawCity: string,
  rawDisplayName: string
): { normalizedRegion: string; kotaKabupaten: string; isWithinSalesArea: boolean } {
  const combined = `${rawCity} ${rawDisplayName}`.toLowerCase();

  if (combined.includes("cimahi")) {
    return {
      normalizedRegion: "Kota Cimahi",
      kotaKabupaten: "Kota Cimahi",
      isWithinSalesArea: true,
    };
  }
  if (
    combined.includes("bandung barat") ||
    combined.includes("padalarang") ||
    combined.includes("lembang") ||
    combined.includes("ngamprah")
  ) {
    return {
      normalizedRegion: "Kabupaten Bandung Barat",
      kotaKabupaten: "Kabupaten Bandung Barat",
      isWithinSalesArea: true,
    };
  }
  if (
    combined.includes("kabupaten bandung") ||
    combined.includes("kab. bandung") ||
    combined.includes("soreang") ||
    combined.includes("baleendah") ||
    combined.includes("dayeuhkolot") ||
    combined.includes("ciparay") ||
    combined.includes("majalaya")
  ) {
    return {
      normalizedRegion: "Kabupaten Bandung",
      kotaKabupaten: "Kabupaten Bandung",
      isWithinSalesArea: true,
    };
  }
  if (combined.includes("sumedang") || combined.includes("jatinangor")) {
    return {
      normalizedRegion: "Kabupaten Sumedang",
      kotaKabupaten: "Kabupaten Sumedang",
      isWithinSalesArea: true,
    };
  }
  if (combined.includes("garut") || combined.includes("tarogong")) {
    return {
      normalizedRegion: "Kabupaten Garut",
      kotaKabupaten: "Kabupaten Garut",
      isWithinSalesArea: true,
    };
  }
  if (combined.includes("bandung")) {
    return {
      normalizedRegion: "Kota Bandung",
      kotaKabupaten: "Kota Bandung",
      isWithinSalesArea: true,
    };
  }

  return {
    normalizedRegion: rawCity || "Wilayah Operasional",
    kotaKabupaten: rawCity || "Wilayah Operasional",
    isWithinSalesArea: true,
  };
}

export function cleanIndoAddress(raw: string): string {
  let s = raw;
  s = s.replace(/\([^)]*\)/g, " ");
  s = s.replace(/rt[\s.]*\d+/gi, " ").replace(/rw[\s.]*\d+/gi, " ");
  s = s.replace(/blok[\s.]*[a-z0-9]+/gi, " ");
  s = s.replace(/no[\s.]*\d+[a-z]?\b/gi, " ");
  return s.replace(/\s+/g, " ").trim();
}

/**
 * Reverse geocode (lat, lng) into structured Indonesian address fields
 * Primary: ESRI ArcGIS World Geocoding (high reliability, CORS friendly, zero rate-limit 429)
 * Fallback: BigDataCloud & OpenStreetMap Nominatim
 */
export async function reverseGeocodeCoordinates(
  lat: number,
  lng: number
): Promise<ReverseGeocodeResult> {
  const inGeoBox = isWithinBandungRayaTerritory(lat, lng);

  let road = "";
  let houseNo = "";
  let kelurahan = "";
  let kecamatan = "";
  let rawCity = "";
  let kodePos = "";
  let provinsi = "Jawa Barat";
  let poiName = "";

  // 1. Primary: ESRI ArcGIS World Geocoding Service (fast, enterprise-grade, no 429)
  try {
    const arcUrl = `https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/reverseGeocode?location=${lng},${lat}&f=json`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4500);
    const res = await fetch(arcUrl, { signal: controller.signal });
    clearTimeout(timeout);

    if (res.ok) {
      const data = await res.json();
      const a = data?.address || {};
      road = a.Address || a.ShortLabel || "";
      kelurahan = a.Neighborhood || "";
      kecamatan = a.City || a.District || "";
      rawCity = a.Subregion || a.MetroArea || "Kota Bandung";
      kodePos = a.Postal || "";
      provinsi = a.Region || "Jawa Barat";
      poiName = a.PlaceName || "";
    }
  } catch {
    // continue to fallbacks
  }

  // 2. Fallback: BigDataCloud Client Geocoding API
  if (!rawCity || (!road && !kelurahan)) {
    try {
      const bUrl = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=id`;
      const bRes = await fetch(bUrl);
      if (bRes.ok) {
        const b = await bRes.json();
        if (!kelurahan) kelurahan = b.locality || "";
        if (!rawCity) rawCity = b.city || "";
        if (!provinsi) provinsi = b.principalSubdivision || "Jawa Barat";
        if (!kecamatan && b.localityInfo?.administrative) {
          const adm = b.localityInfo.administrative;
          const kecObj = adm.find((item: any) => item.order === 9 || item.order === 10);
          if (kecObj) kecamatan = kecObj.name;
        }
      }
    } catch {
      // continue
    }
  }

  // 3. Fallback: OpenStreetMap Nominatim
  if (!road && !kelurahan) {
    try {
      const url = new URL("https://nominatim.openstreetmap.org/reverse");
      url.searchParams.set("format", "json");
      url.searchParams.set("lat", String(lat));
      url.searchParams.set("lon", String(lng));
      url.searchParams.set("zoom", "18");
      url.searchParams.set("addressdetails", "1");
      url.searchParams.set("accept-language", "id");

      const nController = new AbortController();
      const nTimeout = setTimeout(() => nController.abort(), 4000);
      const res = await fetch(url.toString(), { signal: nController.signal });
      clearTimeout(nTimeout);

      if (res.ok) {
        const data = await res.json();
        const addr = data?.address || {};
        road =
          addr.road ||
          addr.pedestrian ||
          addr.residential ||
          addr.amenity ||
          addr.building ||
          road;
        houseNo = addr.house_number ? `No. ${addr.house_number}` : "";
        if (!kecamatan) {
          kecamatan =
            addr.district ||
            addr.city_district ||
            addr.subdistrict ||
            addr.municipality ||
            addr.town ||
            "";
        }
        if (!kelurahan) {
          kelurahan =
            addr.village ||
            addr.suburb ||
            addr.neighbourhood ||
            addr.quarter ||
            "";
        }
        if (!rawCity) {
          rawCity = addr.city || addr.county || addr.regency || "Kota Bandung";
        }
        kodePos = addr.postcode || kodePos;
        provinsi = addr.state || provinsi;
      }
    } catch {
      // continue
    }
  }

  const regionInfo = detectSalesAreaRegion(rawCity, rawCity);
  const streetPart = [road, houseNo].filter(Boolean).join(" ").trim();
  const baseStreet = streetPart || poiName || (kelurahan ? `Jl. ${kelurahan}` : "");
  const namaJalan = baseStreet
    ? (baseStreet.toLowerCase().startsWith("jl") || baseStreet.toLowerCase().startsWith("jalan")
        ? baseStreet
        : `Jl. ${baseStreet}`)
    : `Titik Koordinat (${lat.toFixed(5)}, ${lng.toFixed(5)})`;

  const formattedParts = [
    namaJalan,
    kelurahan && !namaJalan.toLowerCase().includes(kelurahan.toLowerCase())
      ? `Kel. ${kelurahan}`
      : "",
    kecamatan ? `Kec. ${kecamatan}` : "",
    regionInfo.kotaKabupaten,
    kodePos,
  ].filter(Boolean);

  const alamatLengkap = formattedParts.join(", ");

  return {
    namaJalan,
    kelurahan: kelurahan || "",
    kecamatan: kecamatan || "",
    kotaKabupaten: regionInfo.kotaKabupaten,
    normalizedRegion: regionInfo.normalizedRegion,
    kodePos: kodePos || "40111",
    provinsi,
    alamatLengkap,
    isWithinSalesArea: regionInfo.isWithinSalesArea && inGeoBox,
  };
}

export function generateAddressVariants(params: {
  companyName?: string;
  address: string;
  kelurahan?: string;
  kecamatan?: string;
  kotaKab?: string;
  provinsi?: string;
  kodePos?: string;
}): string[] {
  const {
    companyName = "",
    address = "",
    kelurahan = "",
    kecamatan = "",
    kotaKab = "Kota Bandung",
    provinsi = "Jawa Barat",
    kodePos = "",
  } = params;

  const variants: string[] = [];
  const seen = new Set<string>();

  const addQuery = (...parts: (string | undefined)[]) => {
    const cleaned = parts
      .map((p) => (p || "").trim())
      .filter(Boolean)
      .join(", ")
      .replace(/\s{2,}/g, " ")
      .trim();

    if (cleaned.length >= 3 && !seen.has(cleaned.toLowerCase())) {
      seen.add(cleaned.toLowerCase());
      variants.push(cleaned);
    }
  };

  const cleanedAddress = cleanIndoAddress(address);

  if (address) {
    addQuery(address, kotaKab, provinsi);
  }
  if (cleanedAddress && cleanedAddress !== address) {
    addQuery(cleanedAddress, kotaKab, provinsi);
  }
  if (cleanedAddress && kecamatan) {
    addQuery(cleanedAddress, kecamatan, kotaKab);
  }
  if (companyName) {
    addQuery(companyName, kotaKab);
  }
  if (cleanedAddress) {
    addQuery(cleanedAddress);
  }
  if (kelurahan || kecamatan) {
    addQuery(kelurahan, kecamatan, kotaKab);
  }
  if (kecamatan) {
    addQuery(kecamatan, kotaKab);
  }
  if (kotaKab) {
    addQuery(kotaKab, provinsi);
  }

  return variants;
}

export async function searchLocationCandidates(params: {
  companyName?: string;
  address: string;
  kelurahan?: string;
  kecamatan?: string;
  kotaKab?: string;
  provinsi?: string;
  kodePos?: string;
  maxCandidates?: number;
}): Promise<LocationCandidate[]> {
  const maxCandidates = params.maxCandidates || 5;
  const queries = generateAddressVariants(params);
  const seenCoordinates = new Set<string>();
  const candidates: LocationCandidate[] = [];

  // 1. Try ESRI ArcGIS findAddressCandidates first (fast, biased to Bandung area, no 429)
  for (const query of queries.slice(0, 3)) {
    try {
      const arcUrl = `https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates?SingleLine=${encodeURIComponent(
        query
      )}&location=107.6191,-6.9175&distance=65000&f=json&maxLocations=${maxCandidates}`;

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4000);
      const res = await fetch(arcUrl, { signal: controller.signal });
      clearTimeout(timeout);

      if (res.ok) {
        const data = await res.json();
        const items = data?.candidates || [];
        for (const item of items) {
          const lat = Number(item.location?.y);
          const lon = Number(item.location?.x);
          if (isNaN(lat) || isNaN(lon)) continue;
          if (!isWithinBandungRayaTerritory(lat, lon)) continue;

          const key = `${lat.toFixed(5)},${lon.toFixed(5)}`;
          if (seenCoordinates.has(key)) continue;
          seenCoordinates.add(key);

          candidates.push({
            display_name: item.address,
            latitude: lat,
            longitude: lon,
            query_used: query,
          });
        }
      }
      if (candidates.length > 0) {
        return candidates.slice(0, maxCandidates);
      }
    } catch {
      // try next variant
    }
  }

  // 2. Fallback to OpenStreetMap Nominatim
  for (const query of queries) {
    try {
      const url = new URL("https://nominatim.openstreetmap.org/search");
      url.searchParams.set("q", query);
      url.searchParams.set("format", "json");
      url.searchParams.set("countrycodes", "id");
      url.searchParams.set("accept-language", "id");
      url.searchParams.set("addressdetails", "1");
      url.searchParams.set("limit", String(maxCandidates));

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);
      const res = await fetch(url.toString(), { signal: controller.signal });
      clearTimeout(timeoutId);

      if (!res.ok) continue;

      const data = await res.json();
      if (!Array.isArray(data) || data.length === 0) continue;

      for (const item of data) {
        const lat = parseFloat(item.lat);
        const lon = parseFloat(item.lon);
        if (isNaN(lat) || isNaN(lon)) continue;
        if (!isWithinBandungRayaTerritory(lat, lon)) continue;

        const key = `${lat.toFixed(5)},${lon.toFixed(5)}`;
        if (seenCoordinates.has(key)) continue;
        seenCoordinates.add(key);

        candidates.push({
          display_name: item.display_name,
          latitude: lat,
          longitude: lon,
          query_used: query,
        });
      }

      if (candidates.length > 0) {
        break;
      }
    } catch {
      continue;
    }
  }

  return candidates.slice(0, maxCandidates);
}

export function getGoogleMapsRouteUrl(lat: number, lon: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat.toFixed(7)},${lon.toFixed(7)}&travelmode=driving`;
}

export const INDONESIA_CENTER_COORDS = {
  lat: -2.5489,
  lng: 118.0149,
};
