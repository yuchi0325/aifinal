"use client";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect } from "react";
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from "react-leaflet";
import type { Day } from "@/lib/types";
import { DAY_COLORS } from "@/lib/ui";

function icon(n: number, color: string, active: boolean) {
  return L.divIcon({
    className: "",
    html: `<div style="background:${color};width:${active ? 36 : 28}px;height:${active ? 36 : 28}px;border-radius:9999px;border:3px solid white;box-shadow:0 2px 6px rgba(0,0,0,.3);color:white;font-weight:700;display:grid;place-items:center;font-size:13px">${n}</div>`,
    iconSize: [active ? 36 : 28, active ? 36 : 28],
    iconAnchor: [active ? 18 : 14, active ? 18 : 14],
  });
}

function Fit({ points }: { points: [number, number][] }) {
  const map = useMap();
  useEffect(() => {
    if (points.length) map.fitBounds(L.latLngBounds(points), { padding: [40, 40], maxZoom: 15 });
  }, [map, JSON.stringify(points)]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

export default function TripMap({ days, activeDay, selected, onSelect }: {
  days: Day[]; activeDay: number | "all"; selected: string | null; onSelect: (id: string) => void;
}) {
  const shown = activeDay === "all" ? days : days.filter((d) => d.day === activeDay);
  const points = shown.flatMap((d) => d.stops.map((s) => [s.lat, s.lng] as [number, number]));
  return (
    <MapContainer center={[35.0, 135.76]} zoom={12} scrollWheelZoom className="h-full w-full rounded-[1.5rem]">
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <Fit points={points} />
      {shown.map((d) => {
        const color = DAY_COLORS[(d.day - 1) % DAY_COLORS.length];
        return (
          <div key={d.day}>
            <Polyline positions={d.stops.map((s) => [s.lat, s.lng])} pathOptions={{ color, weight: 4, dashArray: "8 8", opacity: 0.8 }} />
            {d.stops.map((s, i) => (
              <Marker key={s.attraction_id} position={[s.lat, s.lng]} icon={icon(i + 1, color, selected === s.attraction_id)}
                eventHandlers={{ click: () => onSelect(s.attraction_id) }}>
                <Popup>
                  <b>第{d.day}天 #{i + 1} {s.name}</b><br />{s.start}–{s.end}<br />{s.area}
                </Popup>
              </Marker>
            ))}
          </div>
        );
      })}
    </MapContainer>
  );
}
