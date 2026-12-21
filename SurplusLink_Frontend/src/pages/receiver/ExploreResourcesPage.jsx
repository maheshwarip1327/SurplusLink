import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Box, Calendar, Compass, Layers, MapPin, Search, Shirt, Sparkles, Utensils } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { RESOURCE_CATEGORIES, getCategoryImage } from '../../constants/domain';
import { TiltCard } from '../../components/ui/TiltCard';
import { StatusBadge } from '../../components/ui/StatusBadge';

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
  const { token } = useAuth();
  const [resources, setResources] = useState([]);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [cityFilter, setCityFilter] = useState('');
  const [loading, setLoading] = useState(true);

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
          <div style={{ position: 'relative' }}>
            <Search
              size={16}
              style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}
            />
            <input
              id="exp-search"
              className="field__input"
              style={{ paddingLeft: '2.25rem' }}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Bread, notebooks, blankets..."
            />
          </div>
        </div>

        <div className="field">
          <label className="field__label" htmlFor="exp-city">
            City / District / Area
          </label>
          <input
            id="exp-city"
            className="field__input"
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            placeholder="e.g. Chennai, Adyar"
          />
        </div>
      </div>

      {loading ? (
        <p style={{ color: 'var(--text-muted)' }}>Loading verified resources...</p>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <div style={{ fontWeight: 600 }}>No matching verified resources</div>
          <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginTop: '0.3rem' }}>
            Try clearing your category or location filter.
          </p>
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
