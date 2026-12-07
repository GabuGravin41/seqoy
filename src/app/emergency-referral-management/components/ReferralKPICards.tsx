'use client';

import React, { useEffect, useState } from 'react';
import MetricCard from '@/components/ui/MetricCard';

interface ReferralRow {
  id: number;
  status: 'REQUESTED' | 'ACKNOWLEDGED' | 'ACCEPTED' | 'ADMITTED' | 'COMPLETED' | 'DECLINED';
}

export default function ReferralKPICards() {
  const [referrals, setReferrals] = useState<ReferralRow[] | null>(null);

  useEffect(() => {
    fetch('/api/referrals')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => setReferrals(data?.referrals ?? []))
      .catch(() => setReferrals([]));
  }, []);

  if (referrals === null) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-28 rounded-md border border-border bg-secondary/40 animate-pulse" />
        ))}
      </div>
    );
  }

  const total = referrals.length;
  const active = referrals.filter((r) => ['REQUESTED', 'ACKNOWLEDGED', 'ACCEPTED'].includes(r.status)).length;
  const admitted = referrals.filter((r) => ['ADMITTED', 'COMPLETED'].includes(r.status)).length;
  const declined = referrals.filter((r) => r.status === 'DECLINED').length;
  const acceptanceRate = total > 0 ? `${Math.round(((total - declined) / total) * 100)}%` : '—';

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <MetricCard
        label="Active Referrals"
        value={active}
        subtext="Awaiting admission"
        variant={active > 0 ? 'warning' : 'default'}
      />
      <MetricCard
        label="Admitted / Completed"
        value={admitted}
        subtext={total > 0 ? `Out of ${total} total` : 'No referrals logged yet'}
        variant="positive"
      />
      <MetricCard
        label="Acceptance Rate"
        value={acceptanceRate}
        subtext={total > 0 ? `${total - declined} of ${total} accepted` : 'Waiting for first referral'}
        variant="positive"
      />
    </div>
  );
}
