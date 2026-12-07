'use client';

import React, { useState } from 'react';
import AppLayout from '@/components/AppLayout';
import ReferralHeader from './components/ReferralHeader';
import ReferralKPICards from './components/ReferralKPICards';
import ReferralPipeline from './components/ReferralPipeline';
import ReferralTable from './components/ReferralTable';
import ReferralVolumeChart from './components/ReferralVolumeChart';

type TabType = 'pipeline' | 'history' | 'volume';

const TABS: { id: TabType; label: string }[] = [
  { id: 'pipeline', label: 'Active' },
  { id: 'history', label: 'History' },
  { id: 'volume', label: 'Trends' },
];

export default function EmergencyReferralManagementPage() {
  const [activeTab, setActiveTab] = useState<TabType>('pipeline');

  return (
    <AppLayout>
      <div className="px-6 lg:px-10 py-8 max-w-6xl mx-auto space-y-6">
        <ReferralHeader />
        <ReferralKPICards />

        {/* Clean Underline Tabs */}
        <div className="flex items-center gap-8 border-b border-border">
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`pb-3 text-sm transition-colors border-b-2 -mb-px ${
                  active
                    ? 'border-navy dark:border-white text-foreground font-bold'
                    : 'border-transparent text-muted-foreground hover:text-foreground font-medium'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        {activeTab === 'pipeline' && (
          <div className="fade-in max-w-4xl">
            <ReferralPipeline />
          </div>
        )}

        {activeTab === 'history' && (
          <div className="fade-in">
            <ReferralTable />
          </div>
        )}

        {activeTab === 'volume' && (
          <div className="fade-in max-w-3xl">
            <ReferralVolumeChart />
          </div>
        )}
      </div>
    </AppLayout>
  );
}
