import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";

import type { BasemapConfig } from "@/config/map-config";
import { displayTitle, stageLabel } from "@/data/records";
import type { DevelopmentRecord, PilotBoundary } from "@/data/types";

interface Props {
  records: DevelopmentRecord[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  basemap: BasemapConfig;
  boundary: PilotBoundary | null;
  fallbackView: { lat: number; lng: number; zoom: number };
}

const LETTER = { proposal: "P", active: "A", unclassified: "?" } as const;

function markerIcon(record: DevelopmentRecord): L.DivIcon {
  const key = record.classification ?? "unclassified";
  return L.divIcon({
    className: "hdm-marker-wrap",
    html: `<span class="hdm-marker hdm-marker--${key}"><span>${LETTER[key]}</span></span>`,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
  });
}

export default function MapView({
  records,
  selectedId,
  onSelect,
  basemap,
  boundary,
  fallbackView,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const markersRef = useRef(new Map<string, L.Marker>());
  const onSelectRef = useRef(onSelect);
  const selectedRef = useRef(selectedId);
  const [basemapFailed, setBasemapFailed] = useState(false);

  onSelectRef.current = onSelect;
  selectedRef.current = selectedId;

  // Create the map once (FR-001 pan, FR-002 zoom).
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const map = L.map(el, { zoomControl: true, keyboard: true }).setView(
      [fallbackView.lat, fallbackView.lng],
      fallbackView.zoom,
    );
    mapRef.current = map;
    layerRef.current = L.layerGroup().addTo(map);

    const keepSelectedVisible = () => {
      const id = selectedRef.current;
      const marker = id ? markersRef.current.get(id) : undefined;
      if (marker && !map.getBounds().pad(-0.15).contains(marker.getLatLng())) {
        map.panTo(marker.getLatLng());
      }
    };
    const observer = new ResizeObserver(() => {
      map.invalidateSize();
      keepSelectedVisible();
    });
    observer.observe(el);

    return () => {
      observer.disconnect();
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
      markersRef.current.clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Basemap tiles from the configured provider, with a failure notice.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    let loaded = 0;
    setBasemapFailed(false);
    const tiles = L.tileLayer(basemap.tileUrl, {
      attribution: basemap.attribution,
      maxZoom: basemap.maxZoom,
    });
    tiles.on("tileload", () => {
      loaded += 1;
      setBasemapFailed(false);
    });
    tiles.on("tileerror", () => {
      if (loaded === 0) setBasemapFailed(true);
    });
    tiles.addTo(map);
    return () => {
      tiles.remove();
    };
  }, [basemap.tileUrl, basemap.attribution, basemap.maxZoom]);

  // Markers and the initial view for the current record set.
  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;
    layer.clearLayers();
    markersRef.current.clear();

    for (const record of records) {
      const label = `${displayTitle(record)}. ${stageLabel(record.classification)}. Show site details.`;
      const marker = L.marker([record.coordinates.lat, record.coordinates.lng], {
        icon: markerIcon(record),
        keyboard: true,
        title: displayTitle(record),
      });
      marker.on("click", () => onSelectRef.current(record.id));
      marker.addTo(layer);
      const el = marker.getElement();
      if (el) {
        el.setAttribute("aria-label", label);
        el.setAttribute("data-site-id", record.id);
        el.setAttribute("aria-pressed", String(record.id === selectedRef.current));
      }
      markersRef.current.set(record.id, marker);
    }

    if (boundary) {
      map.fitBounds([
        [boundary.south, boundary.west],
        [boundary.north, boundary.east],
      ]);
    } else if (records.length > 0) {
      map.fitBounds(
        L.latLngBounds(records.map((r) => [r.coordinates.lat, r.coordinates.lng] as [number, number])),
        { padding: [60, 60], maxZoom: 16 },
      );
    } else {
      map.setView([fallbackView.lat, fallbackView.lng], fallbackView.zoom);
    }
  }, [records, boundary, fallbackView.lat, fallbackView.lng, fallbackView.zoom]);

  // Reflect the selection on the markers and bring the selected site into view.
  useEffect(() => {
    const map = mapRef.current;
    for (const [id, marker] of markersRef.current) {
      const selected = id === selectedId;
      marker.getElement()?.setAttribute("aria-pressed", String(selected));
      marker.setZIndexOffset(selected ? 1000 : 0);
      if (selected && map && !map.getBounds().pad(-0.15).contains(marker.getLatLng())) {
        map.panTo(marker.getLatLng());
      }
    }
  }, [selectedId, records]);

  return (
    <div className="relative size-full">
      <div
        ref={containerRef}
        role="region"
        aria-label="Map of development sites. Drag to pan, scroll or use the plus and minus buttons to zoom."
        className="size-full bg-muted"
      />
      {basemapFailed && (
        <div
          role="status"
          className="pointer-events-none absolute left-1/2 top-3 z-[1000] w-[min(92%,26rem)] -translate-x-1/2 rounded-lg border border-notice-border bg-notice p-3 text-sm text-notice-foreground shadow-md"
        >
          <p className="font-semibold">Background map unavailable</p>
          <p className="mt-0.5">
            The street map could not be loaded. Markers, the site list and site details still work.
          </p>
        </div>
      )}
    </div>
  );
}
