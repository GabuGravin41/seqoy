'use client';

import React, { useState } from 'react';
import Icon from '@/components/ui/AppIcon';

const alerts = [
  {
    id: 'alert-001',
    facility: 'KNH',
    summary: 'ICU full (0 beds)',
    detail: 'Redirect emergency obstetric referrals to Pumwani or Kiambu Level 5.',
  },
  {
    id: 'alert-002',
    facility: 'Mama Lucy',
    summary: 'O- blood low (1 unit)',
    detail: 'Confirm cross-match or route acute hemorrhage to Pumwani (8 units) or Kiambu (6 units).',
  },
];

export default function CriticalAlertBanner() {
  const [expanded, setExpanded] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  if (dismissed || alerts.length === 0) return null;

  return (
    <div className="rounded-md border border-crimson-border bg-crimson-soft/60 px-4 py-2.5 text-xs">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-2 h-2 rounded-full bg-scarlet shrink-0" />
          <p className="text-foreground truncate">
            <span className="font-bold text-scarlet">{alerts.length} alerts:</span>{' '}
            <span className="text-foreground/80">
              {alerts.map((a) => `${a.facility} — ${a.summary}`).join('  ·  ')}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            className="font-semibold text-scarlet hover:underline"
          >
            {expanded ? 'Hide' : 'Details'}
          </button>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="text-muted-foreground hover:text-foreground"
            aria-label="Dismiss alerts"
          >
            <Icon name="XMarkIcon" size={14} variant="outline" />
          </button>
        </div>
      </div>

      {expanded && (
        <div className="mt-2.5 pt-2.5 border-t border-crimson-border/60 space-y-1.5 text-foreground/80">
          {alerts.map((a) => (
            <p key={a.id}>
              <strong className="text-foreground">{a.facility}:</strong> {a.detail}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
