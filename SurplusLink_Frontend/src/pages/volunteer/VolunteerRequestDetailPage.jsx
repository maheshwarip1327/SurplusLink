import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, MapPin, Navigation, PackageCheck, Phone, Truck } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getCategoryImage } from '../../constants/domain';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { CustodyStepper } from '../../components/ui/CustodyStepper';
import { LiveTrackingPanel } from '../../components/ui/LiveTrackingPanel';

export function VolunteerRequestDetailPage() {
  const { id } = useParams();
  const { token } = useAuth();
  const { pushToast } = useToast();

  const [reqData, setReqData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [latInput, setLatInput] = useState('');
  const [lngInput, setLngInput] = useState('');
  const [sendingGps, setSendingGps] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getRequestById(id, token);
      setReqData(data);
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [id, token, pushToast]);

  useEffect(() => {
    load();
  }, [load]);

  const confirmPickup = async () => {
    setBusy(true);
    try {
      await api.markPickup(reqData._id, token);
      pushToast('Pickup confirmed! Delivery checkpoint unlocked.', 'success');
      await load();
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const confirmDelivery = async () => {
    setBusy(true);
    try {
      await api.markDelivery(reqData._id, token);
      pushToast('Delivery confirmed! Custody closed cleanly.', 'success');
      await load();
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const sendCoordinates = async (lat, lng) => {
    setSendingGps(true);
    try {
      await api.updateVolunteerLocation(reqData._id, Number(lat), Number(lng), token);
      pushToast('Live GPS location broadcast to Donor & Receiver.', 'success');
      await load();
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setSendingGps(false);
    }
  };

  const shareBrowserGps = () => {
    if (!navigator.geolocation) {
      return pushToast('Browser geolocation is unavailable; enter coordinates below.', 'error');
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setLatInput(String(lat));
        setLngInput(String(lng));
        sendCoordinates(lat, lng);
      },
      () => {
        pushToast('Location permission denied. You can enter coordinates manually below.', 'error');
      }
    );
  };

  if (loading) return <p style={{ color: 'var(--text-muted)' }}>Loading custody checkpoint...</p>;
  if (!reqData) return <div className="empty-state">Dispatch record not found.</div>;

  const isActiveDelivery = ['Volunteer Assigned', 'Picked Up'].includes(reqData.status);

  return (
    <div>
      <div style={{ marginBottom: '1.1rem' }}>
        <Link to="/volunteer/assigned" className="btn btn--ghost btn--sm">
          <ArrowLeft size={15} />
          <span>Back to Manifest</span>
        </Link>
      </div>

      <div className="surface-card surface-card--elevated" style={{ overflow: 'hidden' }}>
        <div style={{ height: 180, background: 'var(--bg-muted)' }}>
          <img
            src={getCategoryImage(reqData.resourceId?.category, reqData.resourceId?.image)}
            alt={reqData.resourceId?.title || 'Assigned Surplus'}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        </div>
        <div style={{ padding: '1.75rem' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem' }}>
            <div>
              <span className="eyebrow">CHAIN OF CUSTODY CHECKPOINT</span>
              <h1 className="display-md" style={{ marginTop: '0.45rem' }}>
                {reqData.resourceId?.title || 'Assigned Surplus'}
              </h1>
              <div className="mono" style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                Quantity: {reqData.requestedQuantity} {reqData.resourceId?.unit || 'units'}
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.45rem' }}>
              <StatusBadge value={reqData.pickupStatus} />
              <StatusBadge value={reqData.deliveryStatus} />
            </div>
          </div>

          <CustodyStepper request={reqData} />

          {isActiveDelivery && (
            <div
              style={{
                marginTop: '1.35rem',
                padding: '1.15rem',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-canvas)',
                border: '1px solid rgba(19, 99, 69, 0.25)',
              }}
            >
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
                <div>
                  <div className="mono" style={{ fontSize: '0.73rem', color: 'var(--accent-primary)', fontWeight: 600 }}>
                    LIVE GPS TRACKING BROADCAST
                  </div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    Share your real-time coordinates with the Donor and Receiver during this active delivery.
                  </div>
                </div>
                <button type="button" className="btn btn--primary btn--sm" disabled={sendingGps} onClick={shareBrowserGps}>
                  <Navigation size={14} />
                  <span>{sendingGps ? 'Broadcasting...' : 'Share Current GPS'}</span>
                </button>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', marginTop: '0.85rem' }}>
                <input
                  className="field__input mono"
                  style={{ flex: '1 1 140px' }}
                  value={latInput}
                  onChange={(e) => setLatInput(e.target.value)}
                  placeholder="Latitude (-90..90)"
                />
                <input
                  className="field__input mono"
                  style={{ flex: '1 1 140px' }}
                  value={lngInput}
                  onChange={(e) => setLngInput(e.target.value)}
                  placeholder="Longitude (-180..180)"
                />
                <button
                  type="button"
                  className="btn btn--outline btn--sm"
                  disabled={sendingGps || !latInput || !lngInput}
                  onClick={() => sendCoordinates(latInput, lngInput)}
                >
                  Send Coordinates
                </button>
              </div>
              <LiveTrackingPanel requestId={reqData._id} status={reqData.status} />
            </div>
          )}

          <div className="split-pane" style={{ marginTop: '1.5rem' }}>
            <div
              style={{
                padding: '1.2rem',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-canvas)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              <div className="mono" style={{ fontSize: '0.73rem', color: 'var(--accent-amber)', fontWeight: 600 }}>
                STEP 1 · PICKUP ORIGIN (DONOR)
              </div>
              <h3 style={{ fontSize: '1.18rem', marginTop: '0.35rem' }}>{reqData.donorId?.name}</h3>
              <div style={{ display: 'grid', gap: '0.4rem', marginTop: '0.6rem', fontSize: '0.88rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <MapPin size={14} />
                  <span>
                    {reqData.resourceId?.area}, {reqData.resourceId?.city || reqData.donorId?.city}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <Phone size={14} />
                  <span className="mono">{reqData.donorId?.phone}</span>
                </div>
              </div>

              <button
                type="button"
                className="btn btn--amber"
                style={{ marginTop: '1.1rem', width: '100%' }}
                disabled={busy || reqData.pickupStatus === 'Picked Up'}
                onClick={confirmPickup}
              >
                <Truck size={16} />
                <span>
                  {reqData.pickupStatus === 'Picked Up' ? 'Pickup Already Confirmed' : 'Confirm Pickup from Donor'}
                </span>
              </button>
            </div>

            <div
              style={{
                padding: '1.2rem',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-canvas)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              <div className="mono" style={{ fontSize: '0.73rem', color: 'var(--accent-primary)', fontWeight: 600 }}>
                STEP 2 · DELIVERY DESTINATION (RECEIVER)
              </div>
              <h3 style={{ fontSize: '1.18rem', marginTop: '0.35rem' }}>{reqData.receiverId?.name}</h3>
              <div style={{ display: 'grid', gap: '0.4rem', marginTop: '0.6rem', fontSize: '0.88rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <MapPin size={14} />
                  <span>{reqData.receiverId?.city}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <Phone size={14} />
                  <span className="mono">{reqData.receiverId?.phone}</span>
                </div>
              </div>

              <button
                type="button"
                className="btn btn--primary"
                style={{ marginTop: '1.1rem', width: '100%' }}
                disabled={busy || reqData.pickupStatus !== 'Picked Up' || reqData.deliveryStatus === 'Delivered'}
                onClick={confirmDelivery}
              >
                <PackageCheck size={16} />
                <span>
                  {reqData.deliveryStatus === 'Delivered'
                    ? 'Delivery Completed'
                    : reqData.pickupStatus !== 'Picked Up'
                      ? 'Confirm Pickup First'
                      : 'Confirm Final Delivery'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
