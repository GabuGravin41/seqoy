'use client';

import React from 'react';
import Icon from '@/components/ui/AppIcon';
import { toast } from 'sonner';

export default function ReferralHeader() {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-[-0.025em]">
          Referrals
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Confirmed-capacity transfers, MOH 268 slips, and MPDSR logs
        </p>
      </div>
      <div className="flex items-center gap-2.5">
        <button
          onClick={() => toast.success('Generating MPDSR Report')}
          className="btn-secondary text-xs"
        >
          <Icon name="DocumentChartBarIcon" size={14} variant="outline" />
          MPDSR Report
        </button>
        <a href="/capacity" className="btn-primary text-xs">
          <Icon name="PlusIcon" size={14} variant="outline" />
          New Referral
        </a>
      </div>
    </div>
  );
}
