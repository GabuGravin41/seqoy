'use client';

import React from 'react';
import Icon from '@/components/ui/AppIcon';
import { toast } from 'sonner';

export default function PatientMonitoringHeader() {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-[-0.025em]">
          Patients
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Enrolled expectant mothers · SMS check-ins and danger-sign triage
        </p>
      </div>
      <div className="flex items-center gap-2.5">
        <button
          onClick={() => toast.success('Exporting patient logs')}
          className="btn-secondary text-xs"
        >
          <Icon name="ArrowDownTrayIcon" size={14} variant="outline" />
          Export
        </button>
        <button
          onClick={() => toast.info('New patient registration modal')}
          className="btn-primary text-xs"
        >
          <Icon name="PlusIcon" size={14} variant="outline" />
          Enrol Patient
        </button>
      </div>
    </div>
  );
}
