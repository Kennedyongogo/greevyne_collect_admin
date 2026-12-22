/**
 * Uber-style coincident marker fan-out for Leaflet.
 * Groups drivers within ~30 m, then offsets each group in screen pixels
 * so every pin stays visible/clickable at any zoom.
 */
import L from "leaflet";

const DEG_CELL = 0.00028; // ~30 m near equator

function cellKey(lat, lng) {
  return `${Math.round(Number(lat) / DEG_CELL)}_${Math.round(Number(lng) / DEG_CELL)}`;
}

export function clusterDriversByLocation(drivers = []) {
  const buckets = new Map();
  for (const driver of drivers) {
    const lat = Number(driver.latitude);
    const lng = Number(driver.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    const key = cellKey(lat, lng);
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(driver);
  }
  return [...buckets.values()];
}

function offsetByPixels(map, latlng, angleRad, pixels) {
  const point = map.latLngToLayerPoint(latlng);
  const shifted = L.point(
    point.x + Math.cos(angleRad) * pixels,
    point.y + Math.sin(angleRad) * pixels
  );
  return map.layerPointToLatLng(shifted);
}

/**
 * @param {import("leaflet").Map} map
 * @param {Array} drivers
 * @param {{ basePixels?: number }} [opts]
 */
export function spiderfyDrivers(map, drivers, { basePixels = 34 } = {}) {
  if (!map || !drivers?.length) return [];

  const clusters = clusterDriversByLocation(drivers);
  const out = [];

  for (const group of clusters) {
    const n = group.length;
    const avgLat = group.reduce((s, d) => s + Number(d.latitude), 0) / n;
    const avgLng = group.reduce((s, d) => s + Number(d.longitude), 0) / n;
    const hub = L.latLng(avgLat, avgLng);

    if (n === 1) {
      const d = group[0];
      out.push({
        driver: d,
        position: [Number(d.latitude), Number(d.longitude)],
        truePosition: [Number(d.latitude), Number(d.longitude)],
        spidered: false,
        groupSize: 1,
      });
      continue;
    }

    const radiusPx = basePixels + Math.min(n - 1, 10) * 5;

    group.forEach((driver, i) => {
      const angle = (2 * Math.PI * i) / n - Math.PI / 2;
      const display = offsetByPixels(map, hub, angle, radiusPx);
      out.push({
        driver,
        position: [display.lat, display.lng],
        truePosition: [Number(driver.latitude), Number(driver.longitude)],
        hub: [avgLat, avgLng],
        spidered: true,
        groupSize: n,
        spiderIndex: i + 1,
      });
    });
  }

  return out;
}
