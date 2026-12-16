import { describe, expect, it } from "vitest";

import demoFile from "@/data/demo-developments.json";
import verifiedFile from "@/data/verified-developments.json";
import {
  AVAILABILITY_NOTICE,
  PROPOSAL_NOTICE,
  formatCheckDate,
  loadDemo,
  loadVerified,
} from "@/data/records";

// Test fixtures only: example.org stands in for a record page. Not real HRM data.
const complete = {
  id: "t-1",
  approved: true,
  coordinates: { lat: 44.65, lng: -63.59 },
  location: "Corner of Test Street and Fixture Lane",
  reportedStatus: "Application under review",
  lastChecked: "2027-02-03",
  sourceUrl: "https://example.org/records/t-1",
};
const file = (records: unknown[], pilotBoundary: unknown = null) => ({ pilotBoundary, records });
const ids = (f: unknown) => loadVerified(f).records.map((r) => r.id);

describe("verified records (DR-001 to DR-005)", () => {
  it("shows a complete, approved record", () => {
    expect(ids(file([complete]))).toEqual(["t-1"]);
  });

  it.each(["coordinates", "location", "reportedStatus", "lastChecked", "sourceUrl"])(
    "excludes a record missing %s",
    (field) => {
      const { [field as keyof typeof complete]: _omit, ...rest } = complete;
      expect(ids(file([rest]))).toEqual([]);
    },
  );

  it("excludes records that are withheld or not approved by a second teammate", () => {
    const { approved: _a, ...unapproved } = complete;
    expect(ids(file([{ ...complete, withheld: true }, unapproved]))).toEqual([]);
  });

  it("excludes a link to a general homepage rather than a specific record", () => {
    expect(ids(file([{ ...complete, sourceUrl: "https://example.org/" }]))).toEqual([]);
  });

  it("excludes records outside the pilot boundary", () => {
    const boundary = { name: "Test area", south: 44.64, north: 44.66, west: -63.6, east: -63.58 };
    const outside = { ...complete, id: "t-2", coordinates: { lat: 44.7, lng: -63.59 } };
    expect(ids(file([complete, outside], boundary))).toEqual(["t-1"]);
  });

  it("counts a repeated project once", () => {
    expect(ids(file([complete, complete]))).toEqual(["t-1"]);
  });

  it("keeps HRM's status wording verbatim and separate from the team classification", () => {
    const [r] = loadVerified(file([{ ...complete, classification: "proposal" }])).records;
    expect(r?.reportedStatus).toBe("Application under review");
    expect(r?.classification).toBe("proposal");
  });

  it("leaves out optional details the source does not support (FR-008)", () => {
    const [r] = loadVerified(file([{ ...complete, name: "  ", address: "" }])).records;
    expect(r && "name" in r).toBe(false);
    expect(r && "address" in r).toBe(false);
    expect(r && "description" in r).toBe(false);
  });

  it("has no demo fallback: an empty verified file yields no records", () => {
    expect(loadVerified(file([])).records).toEqual([]);
  });
});

describe("demo records", () => {
  it("never carry a source link or a check date, even if the file supplies them", () => {
    const [r] = loadDemo(file([{ ...complete, sourceUrl: "https://example.org/x" }]));
    expect(r?.isSample).toBe(true);
    expect(r?.sourceUrl).toBeNull();
    expect(r?.lastChecked).toBeNull();
  });

  it("stay out of the verified data file", () => {
    const demoIds = new Set(loadDemo(demoFile).map((r) => r.id));
    expect(demoIds.size).toBeGreaterThan(0);
    expect(loadVerified(verifiedFile).records.some((r) => demoIds.has(r.id))).toBe(false);
  });
});

describe("panel wording", () => {
  it("uses the required notices (FR-009, FR-010)", () => {
    expect(PROPOSAL_NOTICE).toBe("This proposal may change or may not proceed.");
    expect(AVAILABILITY_NOTICE).toBe(
      "A marker does not confirm that units are available to rent or buy.",
    );
  });

  it("shows the team's check date as written, without a time-zone shift (FR-006)", () => {
    expect(formatCheckDate("2027-02-03")).toBe("February 3, 2027");
  });
});
