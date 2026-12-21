import React from 'react';
import { CheckCircle2, Clock, PackageCheck, Truck, UserCheck } from 'lucide-react';

export function CustodyStepper({ request }) {
  const isRejected = request.status === 'Rejected' || request.status === 'Cancelled';
  const accepted = ['Accepted', 'Completed'].includes(request.status);
  const picked = request.pickupStatus === 'Picked Up';
  const delivered = request.deliveryStatus === 'Delivered' || request.status === 'Completed';

  const steps = [
    {
      label: 'Requested',
      detail: `${request.requestedQuantity} ${request.resourceId?.unit || 'units'}`,
      state: 'is-done',
      icon: Clock,
    },
    {
      label: isRejected ? request.status : 'Donor Decision',
      detail: isRejected ? 'Closed' : accepted ? 'Accepted & Reserved' : 'Awaiting Donor',
      state: isRejected ? 'is-current' : accepted ? 'is-done' : 'is-current',
      icon: UserCheck,
    },
    {
      label: 'Courier Pickup',
      detail: picked
        ? 'Picked Up'
        : request.volunteerId
          ? `Assigned: ${request.volunteerId.name || 'Volunteer'}`
          : 'Awaiting Volunteer',
      state: picked ? 'is-done' : accepted ? 'is-current' : '',
      icon: Truck,
    },
    {
      label: 'Final Delivery',
      detail: delivered ? 'Delivered & Completed' : 'Pending Drop-off',
      state: delivered ? 'is-done' : picked ? 'is-current' : '',
      icon: PackageCheck,
    },
  ];

  return (
    <div className="stepper" aria-label="Chain of custody progress">
      {steps.map((step) => {
        const Icon = step.state === 'is-done' ? CheckCircle2 : step.icon;
        return (
          <div key={step.label} className={`stepper__node ${step.state}`}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 600 }}>
              <Icon size={14} aria-hidden="true" />
              <span>{step.label}</span>
            </div>
            <div style={{ fontSize: '0.73rem', opacity: 0.85, marginTop: '0.2rem' }}>{step.detail}</div>
          </div>
        );
      })}
    </div>
  );
}
