import { ClientOnly, createFileRoute } from "@tanstack/react-router";
import { List, X } from "lucide-react";
import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";

import { DetailsPanel } from "@/components/DetailsPanel";
import { SiteList, StageLegend } from "@/components/SiteList";
import { basemap, defaultMode, fallbackView } from "@/config/map-config";
import { demoRecords, verifiedData } from "@/data";
import type { DataMode } from "@/data/types";

const MapView = lazy(() => import("@/components/map/MapView"));

const TITLE = "Halifax Development Map: explore housing developments by neighbourhood";
const DESCRIPTION =
  "A pilot map of current and proposed housing developments in one Halifax neighbourhood, with the status Halifax Regional Municipality reports and a link to each original record.";

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>): { mode?: DataMode; site?: string } => {
    const mode = search["mode"];
    const site = search["site"];
    return {
      ...(mode === "demo" || mode === "verified" ? { mode } : {}),
      ...(typeof site === "string" && site !== "" ? { site } : {}),
    };
  },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

const MODES: { value: DataMode; label: string }[] = [
  { value: "demo", label: "Demo" },
  { value: "verified", label: "Verified" },
];

function Index() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const mode: DataMode = search.mode ?? defaultMode;

  // Demo and verified records never mix: verified mode has no demo fallback.
  const records = mode === "demo" ? demoRecords : verifiedData.records;
  const boundary = mode === "verified" ? verifiedData.boundary : null;
  const selected = records.find((r) => r.id === search.site) ?? null;
  const selectedId = selected?.id ?? null;

  const [listOpen, setListOpen] = useState(false); // small screens only
  const headingRef = useRef<HTMLHeadingElement>(null);
  const moveFocus = useRef(false);

  const select = useCallback(
    (id: string) => {
      moveFocus.current = true;
      void navigate({ to: ".", search: { mode, site: id }, replace: true });
    },
    [navigate, mode],
  );
  const closeDetails = useCallback(() => {
    setListOpen(false);
    void navigate({ to: ".", search: { mode }, replace: true });
  }, [navigate, mode]);
  const switchMode = (next: DataMode) => {
    setListOpen(false);
    void navigate({ to: ".", search: { mode: next }, replace: true });
  };

  useEffect(() => {
    if (selectedId && moveFocus.current) {
      moveFocus.current = false;
      headingRef.current?.focus();
    }
  }, [selectedId]);

  const panelOpenOnSmall = selected !== null || listOpen;

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background text-foreground">
      <header className="grid h-12 shrink-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-border bg-primary px-3 text-primary-foreground sm:px-4">
        <h1 className="truncate font-display text-base font-semibold tracking-tight sm:text-lg">
          Halifax Development Map
          <span className="ml-2 hidden font-mono text-[11px] font-normal uppercase tracking-wider opacity-80 sm:inline">
            Pilot preview
          </span>
        </h1>
        <div
          role="group"
          aria-label="Data shown on the map"
          className="flex shrink-0 items-center gap-0.5 rounded-md bg-primary-foreground/15 p-0.5"
        >
          {MODES.map((m) => (
            <button
              key={m.value}
              type="button"
              aria-pressed={mode === m.value}
              onClick={() => switchMode(m.value)}
              className={`rounded px-2.5 py-1 text-xs font-semibold ${
                mode === m.value
                  ? "bg-primary-foreground text-primary underline underline-offset-2"
                  : "text-primary-foreground hover:bg-primary-foreground/15"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </header>

      {mode === "demo" && (
        <p
          role="note"
          className="demo-stripes shrink-0 border-b border-notice-border bg-demo px-3 py-1.5 text-center text-sm font-semibold text-demo-foreground"
        >
          Demo data — not verified Halifax developments
        </p>
      )}

      <main className="flex min-h-0 flex-1 flex-col md:flex-row">
        <aside
          aria-label="Sites and details"
          onKeyDown={(e) => {
            if (e.key === "Escape" && panelOpenOnSmall) closeDetails();
          }}
          className={`min-h-0 shrink-0 flex-col border-border bg-background max-md:order-last max-md:max-h-[55dvh] max-md:rounded-t-xl max-md:border-t max-md:shadow-[0_-6px_20px_-8px_oklch(0.2_0.03_255/0.35)] md:flex md:w-[380px] md:border-r ${
            panelOpenOnSmall ? "flex" : "hidden"
          }`}
        >
          {selected && (
            <div className="min-h-0 overflow-y-auto md:max-h-[62%] md:shrink-0 md:border-b md:border-border">
              {/* key: a new site replaces every detail of the previous one (FR-003) */}
              <DetailsPanel
                key={selected.id}
                record={selected}
                headingRef={headingRef}
                onClose={closeDetails}
              />
            </div>
          )}

          <nav
            aria-labelledby="site-list-heading"
            className={`min-h-0 flex-1 flex-col md:flex ${selected ? "hidden" : "flex"}`}
          >
            <div className="grid shrink-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-b border-border px-4 py-2">
              <h2 id="site-list-heading" className="font-display text-sm font-semibold">
                {mode === "demo" ? "Sample sites" : "Sites"}{" "}
                <span className="font-mono text-xs font-normal text-muted-foreground">
                  ({records.length})
                </span>
              </h2>
              <button
                type="button"
                onClick={() => setListOpen(false)}
                aria-label="Close site list"
                className="grid size-8 place-items-center rounded-md border border-border bg-card hover:bg-accent md:hidden"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto">
              {records.length > 0 ? (
                <>
                  <SiteList records={records} selectedId={selectedId} onSelect={select} />
                  <div className="border-t border-border">
                    <StageLegend />
                  </div>
                </>
              ) : (
                <EmptyState mode={mode} />
              )}
            </div>
          </nav>
        </aside>

        <section aria-label="Map" className="relative min-h-0 flex-1">
          <ClientOnly fallback={<MapPlaceholder />}>
            <Suspense fallback={<MapPlaceholder />}>
              <MapView
                records={records}
                selectedId={selectedId}
                onSelect={select}
                basemap={basemap}
                boundary={boundary}
                fallbackView={fallbackView}
              />
            </Suspense>
          </ClientOnly>

          {records.length === 0 && (
            <div className="pointer-events-none absolute inset-x-0 top-3 z-[900] mx-auto w-[min(92%,24rem)] rounded-lg border border-border bg-card p-3 text-center text-sm shadow-md md:hidden">
              <EmptyState mode={mode} compact />
            </div>
          )}

          {!panelOpenOnSmall && records.length > 0 && (
            <button
              type="button"
              onClick={() => setListOpen(true)}
              className="absolute bottom-6 left-1/2 z-[900] inline-flex min-h-11 -translate-x-1/2 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-lg md:hidden"
            >
              <List className="size-4" aria-hidden="true" />
              Site list ({records.length})
            </button>
          )}
        </section>
      </main>
    </div>
  );
}

function MapPlaceholder() {
  return (
    <div className="grid size-full place-items-center bg-muted text-sm text-muted-foreground">
      Loading map…
    </div>
  );
}

function EmptyState({ mode, compact }: { mode: DataMode; compact?: boolean }) {
  return (
    <div className={compact ? "" : "px-4 py-6"}>
      <p className="font-semibold">
        {mode === "verified" ? "No verified records loaded" : "No sample records found"}
      </p>
      <p className="mt-1 text-sm text-muted-foreground">
        {mode === "verified"
          ? "The team has not added any approved developments yet, so the map shows no markers. Demo markers are never shown here."
          : "The demo data file has no usable sample records."}
      </p>
    </div>
  );
}
