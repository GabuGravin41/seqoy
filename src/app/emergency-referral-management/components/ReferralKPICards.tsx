import React from 'react';
import MetricCard from '@/components/ui/MetricCard';

export default function ReferralKPICards() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <MetricCard
        label="Active Referrals"
        value="3"
        subtext="Awaiting hospital confirmation"
        trend={{ value: '2 this hour', direction: 'up', positive: false }}
        variant="warning"
      />
      <MetricCard
        label="Avg Time to Admission"
        value="14 min"
        subtext="Last 30 days"
        trend={{ value: '−3 min', direction: 'down', positive: true }}
        variant="positive"
      />
      <MetricCard
        label="Acceptance Rate"
        value="91.4%"
        subtext="32 / 35 referrals (30d)"
        trend={{ value: '+3.2%', direction: 'up', positive: true }}
        variant="positive"
      />
    </div>
  );
}
