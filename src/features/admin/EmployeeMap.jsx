import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import icon from "leaflet/dist/images/marker-icon.png";
import shadow from "leaflet/dist/images/marker-shadow.png";
import { OFFICE } from "../../utils/geo";

function personIcon(p) {
  const element = document.createElement("span");
  element.className = "map-person-icon";
  element.style.setProperty("--marker-color", p.color);
  element.textContent = String(p.name || "Employee").trim().split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase()).join("") || "?";
  return L.divIcon({ className: "map-person-pin", html: element, iconSize: [36, 36], iconAnchor: [18, 18], tooltipAnchor: [0, -19], popupAnchor: [0, -18] });
}
const officeIcon = L.icon({ iconUrl: icon, shadowUrl: shadow, iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [0, -34] });

export default function EmployeeMap({ people, radius, focus }) {
  const box = useRef(null);
  const map = useRef(null);
  const circle = useRef(null);
  const markers = useRef(new Map());
  const fitted = useRef(false);

  useEffect(() => {
    const instance = L.map(box.current).setView(OFFICE, 12);
    map.current = instance;
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19, attribution: "&copy; OpenStreetMap contributors",
    }).addTo(instance);
    L.marker(OFFICE, { icon: officeIcon }).addTo(instance).bindPopup("Office");
    circle.current = L.circle(OFFICE, { radius: 100 }).addTo(instance);
    const observer = new ResizeObserver(() => instance.invalidateSize({ pan: false }));
    observer.observe(box.current);
    const currentMarkers = markers.current;
    return () => { observer.disconnect(); instance.remove(); currentMarkers.clear(); map.current = null; fitted.current = false; };
  }, []);
  useEffect(() => { circle.current?.setRadius(radius); }, [radius]);
  useEffect(() => {
    if (!map.current) return;
    const shown = new Set();
    const active = people.filter((p) => p.position);
    active.forEach((p) => {
      shown.add(p.uid);
      let marker = markers.current.get(p.uid);
      if (!marker) {
        marker = L.marker(p.position, { icon: personIcon(p) }).addTo(map.current);
        markers.current.set(p.uid, marker);
      }
      const details = document.createElement("div");
      details.style.whiteSpace = "pre-line";
      details.textContent = p.details;
      const label = document.createElement("span");
      label.textContent = p.employeeId;
      label.style.color = p.color;
      marker.setLatLng(p.position);
      const iconKey = p.name + p.color;
      if (marker.personIconKey !== iconKey) { marker.setIcon(personIcon(p)); marker.personIconKey = iconKey; }
      if (marker.getPopup()) marker.setPopupContent(details); else marker.bindPopup(details);
      if (marker.getTooltip()) marker.setTooltipContent(label); else marker.bindTooltip(label, {
        permanent: true, direction: "top", offset: [0,-3], className: "employee-map-label"
      });
    });
    markers.current.forEach((marker, uid) => {
      if (!shown.has(uid)) { marker.remove(); markers.current.delete(uid); }
    });
    if (active.length && !fitted.current) {
      map.current.fitBounds(active.map((p) => p.position), { maxZoom: 15, padding: [45, 45] });
      fitted.current = true;
    }
  }, [people]);
  useEffect(() => {
    if (!focus || !map.current) return;
    const marker = markers.current.get(focus.uid);
    if (marker) { map.current.setView(marker.getLatLng(), 16); marker.openPopup(); }
  }, [focus]);

  function fit() {
    const points = people.filter((p) => p.position).map((p) => p.position);
    if (points.length) map.current.fitBounds(points, { maxZoom: 16, padding: [40, 40] });
    else map.current.setView(OFFICE, 12);
  }
  return <div className="panel map-card">
    <div className="section-heading"><h3>Employee location map</h3>
      <div className="action-row"><button className="secondary-button" onClick={() => map.current?.setView(OFFICE, 17)}>Office</button>
      <button onClick={fit}>Fit live employees</button></div>
    </div>
    <div ref={box} className="map" aria-label="Map of current shared employee positions" />
    {!people.some((p) => p.position) && <p className="empty-note">No fresh, opted-in location is currently available.</p>}
  </div>;
}
