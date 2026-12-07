'use client';

import React, { useEffect, useState } from 'react';
import MetricCard from '@/components/ui/MetricCard';

interface PatientRow {
  id: number;
  currentRiskLevel: 'NORMAL' | 'ELEVATED_RISK' | 'CRITICAL_EMERGENCY';
  lastCheckinAt?: string;
}

export default function PatientKPICards() {
  const [patients, setPatients] = useState<PatientRow[] | null>(null);

  useEffect(() => {
    fetch('/api/patients')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => setPatients(data?.patients ?? []))
      .catch(() => setPatients([]));
  }, []);

  if (patients === null) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-28 rounded-md border border-border bg-secondary/40 animate-pulse" />
        ))}
      </div>
    );
  }

  const total = patients.length;
  const critical = patients.filter((p) => p.currentRiskLevel === 'CRITICAL_EMERGENCY').length;
  const elevated = patients.filter((p) => p.currentRiskLevel === 'ELEVATED_RISK').length;
  const cutoffMs = Date.now() - 14 * 24 * 60 * 60 * 1000;
  const overdue = patients.filter((p) => !p.lastCheckinAt || new Date(p.lastCheckinAt).getTime() < cutoffMs).length;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      <MetricCard
        label="Critical Risk"
        value={critical}
        subtext="Immediate review needed"
        variant={critical > 0 ? 'critical' : 'default'}
      />
      <MetricCard
        label="Elevated Risk"
        value={elevated}
        subtext="Clinic follow-up within 12h"
        variant={elevated > 0 ? 'warning' : 'default'}
      />
      <MetricCard
        label="Due for Check-In"
        value={overdue}
        subtext="No SMS reply in 14+ days"
        variant={overdue > 0 ? 'warning' : 'positive'}
      />
      <MetricCard
        label="Enrolled Mothers"
        value={total}
        subtext="Active in database"
        variant="positive"
      />
    </div>
  );
}
