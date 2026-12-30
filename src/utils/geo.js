export const OFFICE = { lat: 12.591331, lng: 79.913962 };

export function distance(a, b) { // metres
  const rad = (d) => (d * Math.PI) / 180;
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return Math.round(12742000 * Math.asin(Math.sqrt(h)));
}