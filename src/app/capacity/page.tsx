'use client';

import React, { useState, useEffect } from 'react';
import AppLayout from '@/components/AppLayout';
import CriticalAlertBanner from '@/components/capacity/CriticalAlertBanner';
import CapacityPageHeader from '@/components/capacity/CapacityPageHeader';
import CapacityBentoGrid from '@/components/capacity/CapacityBentoGrid';
import CapacityTrendChart from '@/components/capacity/CapacityTrendChart';
import BloodBankHeatmap from '@/components/capacity/BloodBankHeatmap';
import { useCurrentUser } from '@/context/AuthContext';

type TabType = 'capacity' | 'blood' | 'trends';

const TABS: { id: TabType; label: string }[] = [
  { id: 'capacity', label: 'Hospitals' },
  { id: 'blood', label: 'Blood Bank' },
  { id: 'trends', label: 'Trends' },
];

export default function HospitalCapacityNetworkPage() {
  return (
    <AppLayout>
      <CapacityPageBody />
    </AppLayout>
  );
}

function CapacityPageBody() {
  const currentUser = useCurrentUser();
  const [activeTab, setActiveTab] = useState<TabType>(() =>
    currentUser.role === 'BLOOD_BANK_OFFICER' ? 'blood' : 'capacity'
  );

  useEffect(() => {
    if (currentUser.role === 'BLOOD_BANK_OFFICER') {
      setActiveTab('blood');
    }
  }, [currentUser.role]);

  return (
    <div className="px-6 lg:px-10 py-8 max-w-6xl mx-auto space-y-6">
      <CapacityPageHeader />
      <CriticalAlertBanner />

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
      {activeTab === 'capacity' && (
        <div className="fade-in">
          <CapacityBentoGrid />
        </div>
      )}

      {activeTab === 'blood' && (
        <div className="fade-in">
          <BloodBankHeatmap />
        </div>
      )}

      {activeTab === 'trends' && (
        <div className="fade-in">
          <CapacityTrendChart />
        </div>
      )}
    </div>
  );
}
