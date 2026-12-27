import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Lock,
  PackageCheck,
  ShieldCheck,
  Truck,
  XCircle,
} from 'lucide-react';

const STATUS_MAP = {
  Verified: { cls: 'badge--verified', icon: ShieldCheck },
  Accepted: { cls: 'badge--accepted', icon: CheckCircle2 },
  'Volunteer Assigned': { cls: 'badge--picked', icon: Truck },
  Completed: { cls: 'badge--completed', icon: PackageCheck },
  Delivered: { cls: 'badge--delivered', icon: PackageCheck },
  Resolved: { cls: 'badge--resolved', icon: CheckCircle2 },
  Available: { cls: 'badge--available', icon: CheckCircle2 },
  Pending: { cls: 'badge--pending', icon: Clock },
  Reserved: { cls: 'badge--reserved', icon: Lock },
  'Picked Up': { cls: 'badge--picked', icon: Truck },
  Rejected: { cls: 'badge--rejected', icon: XCircle },
  Expired: { cls: 'badge--expired', icon: AlertTriangle },
  Cancelled: { cls: 'badge--cancelled', icon: XCircle },
  Reviewed: { cls: 'badge--reviewed', icon: Clock },
};

export function StatusBadge({ value }) {
  const cfg = STATUS_MAP[value] || { cls: 'badge--neutral', icon: Clock };
  const Icon = cfg.icon;
  return (
    <span className={`badge ${cfg.cls}`}>
      <Icon size={12} aria-hidden="true" />
      <span>{value || 'Unknown'}</span>
    </span>
  );
}
