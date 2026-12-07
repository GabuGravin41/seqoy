import React from 'react';
import MetricCard from '@/components/ui/MetricCard';

export default function PatientKPICards() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      <MetricCard
        label="Critical Risk"
        value="5"
        subtext="Immediate review needed"
        trend={{ value: '+2 today', direction: 'up', positive: false }}
        variant="critical"
      />
      <MetricCard
        label="Unreachable (48h+)"
        value="11"
        subtext="No SMS check-in reply"
        trend={{ value: '4.5%', direction: 'neutral', positive: false }}
        variant="warning"
      />
      <MetricCard
        label="Check-In Rate"
        value="83.2%"
        subtext="206 / 247 mothers (7d)"
        trend={{ value: '+1.4%', direction: 'up', positive: true }}
        variant="positive"
      />
      <MetricCard
        label="Avg Risk Score"
        value="3.7"
        subtext="Out of 10"
        trend={{ value: '+0.3', direction: 'up', positive: false }}
        variant="default"
      />
    </div>
  );
}
