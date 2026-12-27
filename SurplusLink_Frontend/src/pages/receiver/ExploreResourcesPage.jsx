import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Box, Calendar, Compass, Layers, MapPin, Search, Shirt, Sparkles, Utensils, X } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { RESOURCE_CATEGORIES, getCategoryImage } from '../../constants/domain';
import { TiltCard } from '../../components/ui/TiltCard';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { SkeletonCards } from '../../components/ui/Skeleton';

const CATEGORY_ICONS = {
  All: Layers,
  Food: Utensils,
  Clothes: Shirt,
  Books: BookOpen,
  'Educational Supplies': Compass,
  'Household Essentials': Box,
  Others: Sparkles,
};

export function ExploreResourcesPage() {
  const { token, user } = useAuth();
  const [resources, setResources] = useState([]);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [cityFilter, setCityFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [matchQty, setMatchQty] = useState(1);
  const [matches, setMatches] = useState(null);
  const [matching, setMatching] = useState(false);

  const runSmartMatch = async () => {
    setMatching(true);
    try {
      const res = await api.matchDonors(
        {
          category: category !== 'All' ? category : undefined,
          requestedQuantity: Number(matchQty) || 1,
          city: cityFilter.trim() || user?.city || undefined,
        },
        token
      );
      setMatches(Array.isArray(res?.matches) ? res.matches : []);
    } catch {
      setMatches([]);
    } finally {
      setMatching(false);
    }
  };

  useEffect(() => {
    let active = true;
    api
      .getResources(token)
      .then((data) => {
        if (active) setResources(Array.isArray(data) ? data : []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  const filtered = resources.filter((item) => {
    if (category !== 'All' && item.category !== category) return false;
    if (cityFilter.trim() && !`${item.city} ${item.district} ${item.area}`.toLowerCase().includes(cityFilter.toLowerCase())) {
      return false;
    }
    if (query.trim() && !`${item.title} ${item.description}`.toLowerCase().includes(query.toLowerCase())) {
      return false;
    }
    return true;
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="eyebrow">CURATED SUPPLY MARKETPLACE</span>
          <h1 className="display-md" style={{ marginTop: '0.35rem' }}>
            Explore Verified Surplus
          </h1>
        </div>
        <span className="badge badge--verified">{filtered.length} Available Batches</span>
      </div>

      {/* Category Quick-Filter Icon Pill Bar */}
      <div className="category-pill-bar" role="tablist" aria-label="Filter resources by category">
        {['All', ...RESOURCE_CATEGORIES].map((cat) => {
          const Icon = CATEGORY_ICONS[cat] || Box;
          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={category === cat}
              className={`category-pill ${category === cat ? 'is-active' : ''}`}
              onClick={() => setCategory(cat)}
            >
              <Icon size={14} />
              <span>{cat}</span>
            </button>
          );
        })}
      </div>

      {/* Search & Location Filter Bar */}
      <div
        className="surface-card"
        style={{
          padding: '1rem 1.15rem',
          marginBottom: '1.5rem',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '0.85rem',
        }}
      >
        <div className="field">
          <label className="field__label" htmlFor="exp-search">
            Search Supplies
          </label>
          <div className="input-wrap">
            <Search
              size={16}
              style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}
            />
            <input
              id="exp-search"
              className="field__input"
              style={{ paddingLeft: '2.25rem', paddingRight: '2.25rem' }}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Bread, notebooks, blankets..."
            />
            {query && (
              <button type="button" className="input-clear-btn" onClick={() => setQuery('')} aria-label="Clear search">
                <X size={13} />
              </button>
            )}
          </div>
        </div>

        <div className="field">
          <label className="field__label" htmlFor="exp-city">
            City / District / Area
          </label>
          <div className="input-wrap">
            <input
              id="exp-city"
              className="field__input"
              style={{ paddingRight: '2.25rem' }}
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              placeholder="e.g. Chennai, Adyar"
            />
            {cityFilter && (
              <button type="button" className="input-clear-btn" onClick={() => setCityFilter('')} aria-label="Clear location filter">
                <X size={13} />
              </button>
            )}
          </div>
        </div>

        <div className="field">
          <label className="field__label" htmlFor="match-qty">
            Smart Donor Match (Min Qty)
          </label>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <input
              id="match-qty"
              type="number"
              min="1"
              className="field__input"
              style={{ width: 92 }}
              value={matchQty}
              onChange={(e) => setMatchQty(e.target.value)}
            />
            <button type="button" className="btn btn--amber btn--sm" disabled={matching} onClick={runSmartMatch}>
              <Sparkles size={14} />
              <span>{matching ? 'Matching...' : 'Find Best Donors'}</span>
            </button>
          </div>
        </div>
      </div>

      {Array.isArray(matches) && (
        <div className="surface-card" style={{ padding: '1.1rem 1.25rem', marginBottom: '1.4rem', borderColor: 'rgba(212, 107, 39, 0.35)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.7rem' }}>
            <strong style={{ fontSize: '0.95rem' }}>Smart Donor Matches ({matches.length})</strong>
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => setMatches(null)}>
              Close
            </button>
          </div>
          {matches.length === 0 ? (
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>No verified donors matched that category &amp; quantity.</p>
          ) : (
            <div style={{ display: 'grid', gap: '0.55rem' }}>
              {matches.slice(0, 4).map((m) => (
                <Link
                  key={m.resourceId}
                  to={`/receiver/resource/${m.resourceId}`}
                  style={{
                    padding: '0.7rem 0.9rem',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--bg-canvas)',
                    border: '1px solid var(--border-hairline)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '0.75rem',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{m.title}</div>
                    <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                      {m.donor?.name} · {m.area}, {m.city} · {m.availableQuantity} {m.unit}
                      {typeof m.distanceKm === 'number' ? ` · ${m.distanceKm} km` : ''}
                    </div>
                  </div>
                  <span className="badge badge--verified">Score {m.relevanceScore}</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}

      {loading ? (
        <SkeletonCards count={6} />
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <div style={{ fontWeight: 600 }}>No matching verified resources</div>
          <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginTop: '0.3rem' }}>
            Try clearing your category or location filter.
          </p>
          {(category !== 'All' || query || cityFilter) && (
            <button
              type="button"
              className="btn btn--outline btn--sm"
              style={{ marginTop: '0.85rem' }}
              onClick={() => {
                setCategory('All');
                setQuery('');
                setCityFilter('');
              }}
            >
              Reset All Filters
            </button>
          )}
        </div>
      ) : (
        <div className="resource-grid">
          {filtered.map((item) => (
            <TiltCard key={item._id} className="surface-card surface-card--interactive" style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
              <div className="media-zoom" style={{ height: 185, background: 'var(--bg-muted)' }}>
                <img
                  src={getCategoryImage(item.category, item.image)}
                  alt={item.title}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  onError={(e) => {
                    e.currentTarget.src = getCategoryImage(item.category);
                  }}
                />
              </div>

              <div style={{ padding: '1.25rem', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '1rem' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                    <span className="badge badge--neutral">{item.category}</span>
                    <StatusBadge value={item.status} />
                  </div>
                  <h2 style={{ fontSize: '1.2rem', marginTop: '0.75rem' }}>{item.title}</h2>
                  <p style={{ fontSize: '0.87rem', color: 'var(--text-secondary)', marginTop: '0.4rem' }}>
                    {item.description}
                  </p>
                </div>

                <div>
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'space-between',
                      gap: '0.5rem',
                      fontSize: '0.8rem',
                      paddingBottom: '0.85rem',
                      borderBottom: '1px solid var(--border-hairline)',
                    }}
                  >
                    <span className="mono" style={{ fontWeight: 600 }}>
                      {item.quantity} {item.unit}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.28rem', color: 'var(--text-secondary)' }}>
                      <MapPin size={13} />
                      <span>{item.area}, {item.city}</span>
                    </span>
                    {item.expiryDate && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.28rem', color: 'var(--accent-amber)' }}>
                        <Calendar size={13} />
                        <span>Exp {new Date(item.expiryDate).toLocaleDateString()}</span>
                      </span>
                    )}
                  </div>

                  <Link
                    to={`/receiver/resource/${item._id}`}
                    className="btn btn--primary btn--sm"
                    style={{ width: '100%', marginTop: '0.85rem' }}
                  >
                    <span>Inspect &amp; Request</span>
                    <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            </TiltCard>
          ))}
        </div>
      )}
    </div>
  );
}
