'use client';

import React, { useState } from 'react';
import AppLayout from '@/components/AppLayout';
import PatientMonitoringHeader from './components/PatientMonitoringHeader';
import PatientKPICards from './components/PatientKPICards';
import PatientRiskCharts from './components/PatientRiskCharts';
import PatientTable from './components/PatientTable';
import HealthCheckInPanel from './components/HealthCheckInPanel';

type TabType = 'queue' | 'chat' | 'analytics';

const TABS: { id: TabType; label: string }[] = [
  { id: 'queue', label: 'Queue' },
  { id: 'chat', label: 'Check-In' },
  { id: 'analytics', label: 'Analytics' },
];

export default function PatientRiskMonitoringPage() {
  const [activeTab, setActiveTab] = useState<TabType>('queue');

  return (
    <AppLayout>
      <div className="px-6 lg:px-10 py-8 max-w-6xl mx-auto space-y-6">
        <PatientMonitoringHeader />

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
        {activeTab === 'queue' && (
          <div className="space-y-6 fade-in">
            <PatientKPICards />
            <PatientTable />
          </div>
        )}

        {activeTab === 'chat' && (
          <div className="fade-in">
            <HealthCheckInPanel patientName="Amina Wanjiku" gestationalWeek={34} />
          </div>
        )}

        {activeTab === 'analytics' && (
          <div className="space-y-6 fade-in">
            <PatientKPICards />
            <PatientRiskCharts />
          </div>
        )}
      </div>
    </AppLayout>
  );
}
