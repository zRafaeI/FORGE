"use client";

import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";
import { decodePath } from "@/lib/logic/geo";

/** Mapa do percurso (Leaflet + mapa da CARTO/OpenStreetMap), no tom claro ou escuro do app. */
export function RunMap({ path, className }: { path: string; className?: string }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let map: import("leaflet").Map | null = null;
    let alive = true;
    (async () => {
      const L = (await import("leaflet")).default;
      if (!alive || !el.current) return;
      const pts = decodePath(path).map((p) => [p.lat, p.lng] as [number, number]);
      if (pts.length < 2) return;
      const dark = !document.documentElement.dataset.theme?.includes("light");
      const accent = getComputedStyle(document.documentElement).getPropertyValue("--color-accent").trim() || "#0CD56F";
      map = L.map(el.current, { zoomControl: false, attributionControl: true, scrollWheelZoom: false });
      L.tileLayer(`https://{s}.basemaps.cartocdn.com/${dark ? "dark_all" : "light_all"}/{z}/{x}/{y}{r}.png`, {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
        subdomains: "abcd",
        maxZoom: 19,
      }).addTo(map);
      L.polyline(pts, { color: accent, weight: 10, opacity: 0.25, lineCap: "round" }).addTo(map);
      const line = L.polyline(pts, { color: accent, weight: 4, opacity: 1, lineCap: "round", lineJoin: "round" }).addTo(map);
      L.circleMarker(pts[0], { radius: 6, color: "#fff", weight: 3, fillColor: "#011510", fillOpacity: 1 }).addTo(map);
      L.circleMarker(pts[pts.length - 1], { radius: 7, color: "#fff", weight: 3, fillColor: accent, fillOpacity: 1 }).addTo(map);
      map.fitBounds(line.getBounds(), { padding: [24, 24] });
    })();
    return () => {
      alive = false;
      map?.remove();
    };
  }, [path]);
  return <div ref={el} className={className} role="img" aria-label="Mapa do percurso da corrida" />;
}
