import type {
  Classification,
  DevelopmentRecord,
  ExcludedRecord,
  PilotBoundary,
} from "./types";

type Raw = Record<string, unknown>;

const isObject = (v: unknown): v is Raw => typeof v === "object" && v !== null && !Array.isArray(v);

const text = (v: unknown): string | undefined =>
  typeof v === "string" && v.trim() !== "" ? v.trim() : undefined;

const coordinate = (v: unknown, limit: number): number | undefined =>
  typeof v === "number" && Number.isFinite(v) && Math.abs(v) <= limit ? v : undefined;

/** A real calendar date written as YYYY-MM-DD. */
export function isIsoDate(v: unknown): v is string {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

/** An http(s) link to a specific page, not a bare site homepage (FR-007). */
export function isSpecificRecordUrl(v: unknown): v is string {
  if (typeof v !== "string") return false;
  try {
    const url = new URL(v);
    if (url.protocol !== "https:" && url.protocol !== "http:") return false;
    return url.pathname.replace(/\/+$/, "") !== "" || url.search !== "";
  } catch {
    return false;
  }
}

function classification(v: unknown): Classification | undefined {
  return v === "proposal" || v === "active" ? v : undefined;
}

function optionalDetails(raw: Raw): Pick<DevelopmentRecord, "name" | "address" | "description"> {
  const out: Pick<DevelopmentRecord, "name" | "address" | "description"> = {};
  const name = text(raw["name"]);
  const address = text(raw["address"]);
  const description = text(raw["description"]);
  if (name) out.name = name;
  if (address) out.address = address;
  if (description) out.description = description;
  return out;
}

export function parseBoundary(v: unknown): PilotBoundary | null {
  if (!isObject(v)) return null;
  const name = text(v["name"]);
  const south = coordinate(v["south"], 90);
  const north = coordinate(v["north"], 90);
  const west = coordinate(v["west"], 180);
  const east = coordinate(v["east"], 180);
  if (!name || south === undefined || north === undefined || west === undefined || east === undefined)
    return null;
  if (south >= north || west >= east) return null;
  return { name, south, west, north, east };
}

export function isInside(b: PilotBoundary, lat: number, lng: number): boolean {
  return lat >= b.south && lat <= b.north && lng >= b.west && lng <= b.east;
}

export interface VerifiedData {
  boundary: PilotBoundary | null;
  records: DevelopmentRecord[];
  /** Records left off the map, with the reason. For the team; never shown to users. */
  excluded: ExcludedRecord[];
}

/**
 * Loads the team's verified data file. A record appears only when it has all four
 * required fields (DR-001), is marked approved by a second teammate (DR-005), is not
 * withheld (DR-003, DR-004) and sits inside the pilot boundary when one is set.
 * A project that appears twice is counted once (DR-001).
 */
export function loadVerified(file: unknown): VerifiedData {
  const root = isObject(file) ? file : {};
  const boundary = parseBoundary(root["pilotBoundary"]);
  const rawRecords = Array.isArray(root["records"]) ? root["records"] : [];
  const records: DevelopmentRecord[] = [];
  const excluded: ExcludedRecord[] = [];
  const seen = new Set<string>();

  rawRecords.forEach((item: unknown, index: number) => {
    const raw = isObject(item) ? item : {};
    const id = text(raw["id"]) ?? `(record ${index + 1})`;
    const skip = (reason: string) => excluded.push({ id, reason });

    if (!text(raw["id"])) return skip("missing id");
    if (seen.has(id)) return skip("duplicate id; counted once");
    if (raw["withheld"] === true) return skip("withheld by the team");
    if (raw["approved"] !== true) return skip("not approved by a second teammate");

    const coords = isObject(raw["coordinates"]) ? raw["coordinates"] : {};
    const lat = coordinate(coords["lat"], 90);
    const lng = coordinate(coords["lng"], 180);
    const location = text(raw["location"]);
    const reportedStatus = text(raw["reportedStatus"]);
    const lastChecked = raw["lastChecked"];
    const sourceUrl = raw["sourceUrl"];

    if (lat === undefined || lng === undefined) return skip("missing or invalid coordinates");
    if (!location) return skip("missing site location");
    if (!reportedStatus) return skip("missing reported status");
    if (!isIsoDate(lastChecked)) return skip("missing or invalid last-checked date");
    if (!isSpecificRecordUrl(sourceUrl)) return skip("missing or non-specific HRM record link");
    if (boundary && !isInside(boundary, lat, lng)) return skip("outside the pilot boundary");

    seen.add(id);
    const cls = classification(raw["classification"]);
    records.push({
      id,
      coordinates: { lat, lng },
      location,
      reportedStatus,
      lastChecked,
      sourceUrl,
      ...optionalDetails(raw),
      ...(cls ? { classification: cls } : {}),
      isSample: false,
    });
  });

  return { boundary, records, excluded };
}

/**
 * Loads fictional sample records. A sample never carries a source link or a check
 * date, even if the file supplies one, so nothing fictional can look verified.
 */
export function loadDemo(file: unknown): DevelopmentRecord[] {
  const root = isObject(file) ? file : {};
  const rawRecords = Array.isArray(root["records"]) ? root["records"] : [];
  const records: DevelopmentRecord[] = [];
  for (const item of rawRecords) {
    if (!isObject(item)) continue;
    const id = text(item["id"]);
    const coords = isObject(item["coordinates"]) ? item["coordinates"] : {};
    const lat = coordinate(coords["lat"], 90);
    const lng = coordinate(coords["lng"], 180);
    const location = text(item["location"]);
    const reportedStatus = text(item["reportedStatus"]);
    if (!id || lat === undefined || lng === undefined || !location || !reportedStatus) continue;
    const cls = classification(item["classification"]);
    records.push({
      id,
      coordinates: { lat, lng },
      location,
      reportedStatus,
      lastChecked: null,
      sourceUrl: null,
      ...optionalDetails(item),
      ...(cls ? { classification: cls } : {}),
      isSample: true,
    });
  }
  return records;
}

/** Formats a YYYY-MM-DD check date without shifting it across time zones. */
export function formatCheckDate(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-CA", {
    timeZone: "UTC",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export const PROPOSAL_NOTICE = "This proposal may change or may not proceed.";
export const AVAILABILITY_NOTICE =
  "A marker does not confirm that units are available to rent or buy.";

export function stageLabel(c: Classification | undefined): string {
  if (c === "proposal") return "Proposal";
  if (c === "active") return "Active development";
  return "Stage not classified";
}

export function displayTitle(r: DevelopmentRecord): string {
  return r.name ?? r.address ?? r.location;
}
