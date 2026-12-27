import React, { useEffect, useState } from 'react';
import { Clock, ExternalLink, MapPin, Navigation, Radio, Route } from 'lucide-react';
import { api } from '../../services/api';
import { getSocket } from '../../services/socket';
import { useAuth } from '../../context/AuthContext';

function buildSvgProjection(points, width = 560, height = 220, pad = 28) {
  const valid = points.filter((p) => p && typeof p.latitude === 'number' && typeof p.longitude === 'number');
  if (valid.length === 0) return null;

  let minLat = Math.min(...valid.map((p) => p.latitude));
  let maxLat = Math.max(...valid.map((p) => p.latitude));
  let minLng = Math.min(...valid.map((p) => p.longitude));
  let maxLng = Math.max(...valid.map((p) => p.longitude));

  const latSpan = Math.max(0.008, maxLat - minLat);
  const lngSpan = Math.max(0.008, maxLng - minLng);
  minLat -= latSpan * 0.18;
  maxLat += latSpan * 0.18;
  minLng -= lngSpan * 0.18;
  maxLng += lngSpan * 0.18;

  const project = (lat, lng) => ({
    x: pad + ((lng - minLng) / (maxLng - minLng)) * (width - pad * 2),
    y: height - pad - ((lat - minLat) / (maxLat - minLat)) * (height - pad * 2),
  });

  return { width, height, project };
}

export function LiveTrackingPanel({ requestId, status }) {
  const { token } = useAuth();
  const [trackingState, setTrackingState] = useState(null);
  const [liveUpdate, setLiveUpdate] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const isTrackable = ['Volunteer Assigned', 'Picked Up'].includes(status);

  useEffect(() => {
    if (!requestId || !token || !isTrackable) return undefined;
    let active = true;

    const fetchSnapshot = () => {
      api
        .getRequestTracking(requestId, token)
        .then((res) => {
          if (active) {
            setTrackingState(res);
            setErrorMsg('');
          }
        })
        .catch((err) => {
          if (active) setErrorMsg(err.message || 'Tracking snapshot unavailable.');
        });
    };

    fetchSnapshot();

    const sock = getSocket(token);
    if (!sock) return undefined;

    const joinRoom = () => sock.emit('tracking:join', requestId);
    joinRoom();

    const onUpdate = (payload) => {
      if (payload?.requestId === requestId) {
        setLiveUpdate(payload);
        // Refresh full route snapshot when live volunteer location updates
        fetchSnapshot();
      }
    };
    const onStopped = (payload) => {
      if (payload?.requestId === requestId) {
        setTrackingState((prev) => ({ ...(prev || {}), isActive: false }));
      }
    };
    const onConnect = () => {
      joinRoom();
      fetchSnapshot();
    };

    sock.on('tracking:update', onUpdate);
    sock.on('tracking:stopped', onStopped);
    sock.on('connect', onConnect);

    return () => {
      active = false;
      sock.emit('tracking:leave', requestId);
      sock.off('tracking:update', onUpdate);
      sock.off('tracking:stopped', onStopped);
      sock.off('connect', onConnect);
    };
  }, [requestId, token, isTrackable]);

  if (!isTrackable) return null;

  const coords = liveUpdate || trackingState?.tracking;
  const hasVolunteer = typeof coords?.latitude === 'number' && typeof coords?.longitude === 'number';
  const pickup = trackingState?.pickupLocation || null;
  const dropoff = trackingState?.dropoffLocation || null;
  const roadRoute = trackingState?.roadRoute || null;
  const straightLineKm =
    typeof trackingState?.straightLineDistanceKm === 'number'
      ? trackingState.straightLineDistanceKm
      : typeof coords?.distanceKm === 'number'
        ? coords.distanceKm
        : null;

  const volunteerPoint = hasVolunteer ? { latitude: coords.latitude, longitude: coords.longitude, label: 'Volunteer' } : null;
  const routeCoords = Array.isArray(roadRoute?.coordinates)
    ? roadRoute.coordinates.map(([latitude, longitude]) => ({ latitude, longitude }))
    : [];

  const allPoints = [pickup, dropoff, volunteerPoint, ...routeCoords].filter(Boolean);
  const projection = buildSvgProjection(allPoints);

  const pickupPt = pickup && projection ? projection.project(pickup.latitude, pickup.longitude) : null;
  const dropoffPt = dropoff && projection ? projection.project(dropoff.latitude, dropoff.longitude) : null;
  const volunteerPt = volunteerPoint && projection ? projection.project(volunteerPoint.latitude, volunteerPoint.longitude) : null;

  const roadPolyline =
    projection && routeCoords.length >= 2
      ? routeCoords.map((p) => {
          const pt = projection.project(p.latitude, p.longitude);
          return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
        }).join(' ')
      : '';

  const activeTargetPt = trackingState?.pickupStatus === 'Picked Up' ? dropoffPt : pickupPt;
  const refLineStart = volunteerPt || pickupPt;
  const refLineEnd = volunteerPt ? activeTargetPt : dropoffPt;

  let externalMapUrl = null;
  if (volunteerPoint && (pickup || dropoff)) {
    const dest = trackingState?.pickupStatus === 'Picked Up' ? (dropoff || pickup) : (pickup || dropoff);
    externalMapUrl = `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${volunteerPoint.latitude.toFixed(5)}%2C${volunteerPoint.longitude.toFixed(5)}%3B${dest.latitude.toFixed(5)}%2C${dest.longitude.toFixed(5)}`;
  } else if (pickup && dropoff) {
    externalMapUrl = `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${pickup.latitude.toFixed(5)}%2C${pickup.longitude.toFixed(5)}%3B${dropoff.latitude.toFixed(5)}%2C${dropoff.longitude.toFixed(5)}`;
  } else if (volunteerPoint) {
    externalMapUrl = `https://www.openstreetmap.org/?mlat=${volunteerPoint.latitude.toFixed(5)}&mlon=${volunteerPoint.longitude.toFixed(5)}#map=15/${volunteerPoint.latitude.toFixed(5)}/${volunteerPoint.longitude.toFixed(5)}`;
  }

  const lastUpdatedText = coords?.lastUpdatedAt ? new Date(coords.lastUpdatedAt).toLocaleString() : null;

  return (
    <div
      style={{
        marginTop: '1rem',
        padding: '1rem 1.1rem',
        borderRadius: 'var(--radius-sm)',
        background: 'var(--bg-canvas)',
        border: '1px solid rgba(19, 99, 69, 0.25)',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '0.75rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          <div className="icon-medallion icon-medallion--emerald" style={{ width: 36, height: 36 }}>
            <Radio size={16} />
          </div>
          <div>
            <div className="mono" style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--accent-primary)' }}>
              LIVE COURIER &amp; ROUTE TRACKING
            </div>
            {errorMsg ? (
              <div style={{ fontSize: '0.83rem', color: 'var(--accent-clay)', marginTop: '0.12rem' }}>{errorMsg}</div>
            ) : (
              <div style={{ fontSize: '0.84rem', marginTop: '0.15rem', display: 'flex', flexWrap: 'wrap', gap: '0.65rem' }}>
                {roadRoute ? (
                  <span style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>
                    <Route size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                    Road Route: {roadRoute.distanceKm} km · ~{roadRoute.etaMinutes} min ETA
                  </span>
                ) : (
                  <span style={{ color: 'var(--text-muted)' }}>Road ETA unavailable</span>
                )}
                {straightLineKm !== null && (
                  <span className="mono" style={{ color: 'var(--text-secondary)' }}>
                    Straight-line: {straightLineKm} km
                  </span>
                )}
              </div>
            )}
            {lastUpdatedText && (
              <div
                className="mono"
                style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.2rem', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
              >
                <Clock size={11} />
                Last GPS update: {lastUpdatedText}
              </div>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          {hasVolunteer ? (
            <span className="badge badge--verified">
              <Navigation size={12} />
              <span>Active Signal</span>
            </span>
          ) : (
            <span className="badge badge--neutral">
              <MapPin size={12} />
              <span>Awaiting GPS</span>
            </span>
          )}
          {externalMapUrl && (
            <a href={externalMapUrl} target="_blank" rel="noopener noreferrer" className="btn btn--outline btn--sm">
              <ExternalLink size={12} />
              <span>Directions</span>
            </a>
          )}
        </div>
      </div>

      {/* Multi-endpoint interactive route map (Pickup + Dropoff + Live Volunteer + Road Route) */}
      {projection && (
        <div
          style={{
            marginTop: '0.85rem',
            borderRadius: 'var(--radius-sm)',
            overflow: 'hidden',
            border: '1px solid var(--border-hairline)',
            background: '#eef4ef',
          }}
        >
          <svg
            viewBox={`0 0 ${projection.width} ${projection.height}`}
            style={{ width: '100%', height: 220, display: 'block' }}
            role="img"
            aria-label="Map showing pickup, drop-off, volunteer location, and route"
          >
            {/* Subtle cartographic grid */}
            {[44, 88, 132, 176].map((y) => (
              <line key={`h-${y}`} x1="0" y1={y} x2={projection.width} y2={y} stroke="rgba(19,99,69,0.08)" strokeWidth="1" />
            ))}
            {[112, 224, 336, 448].map((x) => (
              <line key={`v-${x}`} x1={x} y1="0" x2={x} y2={projection.height} stroke="rgba(19,99,69,0.08)" strokeWidth="1" />
            ))}

            {/* Straight-line reference (dashed) */}
            {refLineStart && refLineEnd && (
              <line
                x1={refLineStart.x}
                y1={refLineStart.y}
                x2={refLineEnd.x}
                y2={refLineEnd.y}
                stroke="#6c7c73"
                strokeWidth="2"
                strokeDasharray="6 6"
              />
            )}

            {/* Actual OSRM Road Route (solid) */}
            {roadPolyline && (
              <polyline
                points={roadPolyline}
                fill="none"
                stroke="#136345"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* Pickup Marker */}
            {pickupPt && (
              <g>
                <circle cx={pickupPt.x} cy={pickupPt.y} r="9" fill="#d46b27" stroke="#fff" strokeWidth="2.5" />
                <text x={pickupPt.x} y={pickupPt.y - 14} textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f241b">
                  Pickup
                </text>
              </g>
            )}

            {/* Dropoff Marker */}
            {dropoffPt && (
              <g>
                <circle cx={dropoffPt.x} cy={dropoffPt.y} r="9" fill="#0d261c" stroke="#fff" strokeWidth="2.5" />
                <text x={dropoffPt.x} y={dropoffPt.y - 14} textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f241b">
                  Receiver
                </text>
              </g>
            )}

            {/* Volunteer Live Marker */}
            {volunteerPt && (
              <g>
                <circle cx={volunteerPt.x} cy={volunteerPt.y} r="15" fill="rgba(30,136,95,0.22)" />
                <circle cx={volunteerPt.x} cy={volunteerPt.y} r="8" fill="#1e885f" stroke="#fff" strokeWidth="2.5" />
                <text x={volunteerPt.x} y={volunteerPt.y + 22} textAnchor="middle" fontSize="11" fontWeight="700" fill="#136345">
                  Volunteer
                </text>
              </g>
            )}
          </svg>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '0.9rem',
              padding: '0.5rem 0.85rem',
              background: '#fff',
              borderTop: '1px solid var(--border-hairline)',
              fontSize: '0.75rem',
              color: 'var(--text-secondary)',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 9, height: 9, borderRadius: '50%', background: '#d46b27' }} />
              Pickup{pickup?.label ? `: ${pickup.label}` : ''}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 9, height: 9, borderRadius: '50%', background: '#0d261c' }} />
              Receiver{dropoff?.label ? `: ${dropoff.label}` : ''}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 9, height: 9, borderRadius: '50%', background: '#1e885f' }} />
              Volunteer{hasVolunteer ? ` (${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)})` : ' (waiting)'}
            </span>
            {roadPolyline && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <span style={{ width: 14, height: 3, background: '#136345', borderRadius: 2 }} />
                Road Route (OSRM)
              </span>
            )}
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 14, borderTop: '2px dashed #6c7c73' }} />
              Straight-line
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
