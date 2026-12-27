const toRadians = (deg) => (deg * Math.PI) / 180;

function isValidCoordinates(lat, lng) {
    return (
        typeof lat === 'number' &&
        typeof lng === 'number' &&
        Number.isFinite(lat) &&
        Number.isFinite(lng) &&
        lat >= -90 &&
        lat <= 90 &&
        lng >= -180 &&
        lng <= 180
    );
}

function haversineDistanceKm(coordA, coordB) {
    if (
        !coordA ||
        !coordB ||
        !isValidCoordinates(coordA.latitude, coordA.longitude) ||
        !isValidCoordinates(coordB.latitude, coordB.longitude)
    ) {
        return null;
    }

    const R = 6371;
    const dLat = toRadians(coordB.latitude - coordA.latitude);
    const dLng = toRadians(coordB.longitude - coordA.longitude);
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRadians(coordA.latitude)) *
        Math.cos(toRadians(coordB.latitude)) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Number((R * c).toFixed(2));
}

function estimateEtaMinutes(distanceKm, avgSpeedKmh = 25) {
    if (typeof distanceKm !== 'number' || !Number.isFinite(distanceKm) || distanceKm < 0) {
        return null;
    }
    return Math.max(1, Math.round((distanceKm / avgSpeedKmh) * 60));
}

async function fetchRoadRoute(fromCoord, toCoord, timeoutMs = 3500) {
    if (
        !fromCoord ||
        !toCoord ||
        !isValidCoordinates(fromCoord.latitude, fromCoord.longitude) ||
        !isValidCoordinates(toCoord.latitude, toCoord.longitude)
    ) {
        return null;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const coordsParam = `${fromCoord.longitude},${fromCoord.latitude};${toCoord.longitude},${toCoord.latitude}`;
        const url = `https://router.project-osrm.org/route/v1/driving/${coordsParam}?overview=full&geometries=geojson`;
        const res = await fetch(url, { signal: controller.signal });
        if (!res.ok) return null;

        const data = await res.json();
        const route = data?.routes?.[0];
        if (!route || typeof route.distance !== 'number' || typeof route.duration !== 'number') {
            return null;
        }

        const coords = Array.isArray(route.geometry?.coordinates)
            ? route.geometry.coordinates
                .filter((p) => Array.isArray(p) && p.length >= 2)
                .map(([lng, lat]) => [lat, lng])
            : [];

        return {
            source: 'osrm',
            distanceKm: Number((route.distance / 1000).toFixed(2)),
            etaMinutes: Math.max(1, Math.round(route.duration / 60)),
            coordinates: coords
        };
    } catch {
        return null;
    } finally {
        clearTimeout(timer);
    }
}

module.exports = {
    isValidCoordinates,
    haversineDistanceKm,
    estimateEtaMinutes,
    fetchRoadRoute
};
