import type { DataMode } from "@/data/types";

/**
 * Map provider and data mode settings. Everything here is replaceable through
 * VITE_* variables in a .env file; see the README. No provider is approved yet:
 * the defaults use OpenStreetMap's free, keyless raster tiles for the preview only.
 */
const env = import.meta.env;

const text = (v: unknown): string | undefined =>
  typeof v === "string" && v.trim() !== "" ? v.trim() : undefined;

export const basemap = {
  tileUrl: text(env["VITE_BASEMAP_TILE_URL"]) ?? "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
  /** Required credit for the tiles. Keep it accurate when changing provider. */
  attribution:
    text(env["VITE_BASEMAP_ATTRIBUTION"]) ??
    '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  maxZoom: Number(text(env["VITE_BASEMAP_MAX_ZOOM"]) ?? 19) || 19,
};

export type BasemapConfig = typeof basemap;

export const defaultMode: DataMode = text(env["VITE_DATA_MODE"]) === "verified" ? "verified" : "demo";

/** Where the map opens when there are no markers and no pilot boundary to fit. */
export const fallbackView = { lat: 44.6488, lng: -63.5752, zoom: 13 };
