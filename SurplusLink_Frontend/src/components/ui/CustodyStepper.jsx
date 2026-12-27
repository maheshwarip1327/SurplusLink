import React from 'react';
import { CheckCircle2, Clock, PackageCheck, Truck, UserCheck } from 'lucide-react';

export function CustodyStepper({ request }) {
  const isClosedNegative = ['Rejected', 'Cancelled', 'Expired'].includes(request.status);
  const accepted = ['Accepted', 'Volunteer Assigned', 'Picked Up', 'Delivered', 'Completed'].includes(request.status);
  const picked = request.pickupStatus === 'Picked Up' || ['Picked Up', 'Delivered', 'Completed'].includes(request.status);
  const delivered = request.deliveryStatus === 'Delivered' || ['Delivered', 'Completed'].includes(request.status);

  const steps = [
    {
      label: 'Requested',
      detail: `${request.requestedQuantity} ${request.resourceId?.unit || 'units'}`,
      state: 'is-done',
      icon: Clock,
    },
    {
      label: isClosedNegative ? request.status : 'Donor Decision',
      detail: isClosedNegative ? 'Closed' : accepted ? 'Accepted & Reserved' : 'Awaiting Donor',
      state: isClosedNegative ? 'is-current' : accepted ? 'is-done' : 'is-current',
      icon: UserCheck,
    },
    {
      label: 'Courier Pickup',
      detail: picked
        ? 'Picked Up'
        : request.volunteerId
          ? `Assigned: ${request.volunteerId.name || 'Volunteer'}`
          : 'Awaiting Volunteer',
      state: picked ? 'is-done' : accepted && !isClosedNegative ? 'is-current' : '',
      icon: Truck,
    },
    {
      label: 'Final Delivery',
      detail: delivered ? 'Delivered' : 'Pending Drop-off',
      state: delivered ? 'is-done' : picked && !isClosedNegative ? 'is-current' : '',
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
