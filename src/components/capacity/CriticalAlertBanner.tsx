'use client';

import React, { useEffect, useState } from 'react';
import Icon from '@/components/ui/AppIcon';

interface LiveAlert {
  id: string;
  facility: string;
  summary: string;
  detail: string;
}

export default function CriticalAlertBanner() {
  const [alerts, setAlerts] = useState<LiveAlert[]>([]);
  const [expanded, setExpanded] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/hospitals/capacity?referringClinicId=1')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.capacities) return;
        const computed: LiveAlert[] = [];
        for (const c of data.capacities) {
          const shortName = String(c.facilityName || `Hospital #${c.facilityId}`)
            .split(' ')
            .slice(0, 2)
            .join(' ');
          if (c.icuBedsAvailable === 0) {
            computed.push({
              id: `icu-${c.facilityId}`,
              facility: shortName,
              summary: 'ICU full (0 beds)',
              detail: `${c.facilityName} has 0 ICU beds available — divert routine obstetric referrals.`,
            });
          }
          if (c.theatreReadinessStatus && c.theatreReadinessStatus !== 'READY') {
            computed.push({
              id: `or-${c.facilityId}`,
              facility: shortName,
              summary: `Theatre ${String(c.theatreReadinessStatus).toLowerCase().replace(/_/g, ' ')}`,
              detail: `${c.facilityName} operating theatre is not ready — verify before surgical referral.`,
            });
          }
          if ((c.bloodStock?.['O-'] ?? 0) <= 1) {
            computed.push({
              id: `oneg-${c.facilityId}`,
              facility: shortName,
              summary: `O- blood low (${c.bloodStock?.['O-'] ?? 0} units)`,
              detail: `${c.facilityName} has ${c.bloodStock?.['O-'] ?? 0} O-negative units on record.`,
            });
          }
          if (c.freshnessStatus === 'STALE') {
            computed.push({
              id: `stale-${c.facilityId}`,
              facility: shortName,
              summary: `Capacity stale (${c.dataAgeHours}h)`,
              detail: `${c.facilityName} has not updated capacity in ${c.dataAgeHours} hours — confirm by phone.`,
            });
          }
        }
        setAlerts(computed);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  if (dismissed || alerts.length === 0) return null;

  return (
    <div className="rounded-md border border-crimson-border bg-crimson-soft/60 px-4 py-2.5 text-xs">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-2 h-2 rounded-full bg-scarlet shrink-0" />
          <p className="text-foreground truncate">
            <span className="font-bold text-scarlet">
              {alerts.length} {alerts.length === 1 ? 'alert' : 'alerts'}:
            </span>{' '}
            <span className="text-foreground/80">
              {alerts
                .slice(0, 3)
                .map((a) => `${a.facility} — ${a.summary}`)
                .join('  ·  ')}
              {alerts.length > 3 ? `  ·  +${alerts.length - 3} more` : ''}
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
