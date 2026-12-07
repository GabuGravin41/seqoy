'use client';

import React, { useState, useEffect } from 'react';
import Icon from '@/components/ui/AppIcon';
import { toast } from 'sonner';

interface CapacityPageHeaderProps {
  onRefresh?: () => void;
  onNewReferral?: () => void;
}

export default function CapacityPageHeader({ onRefresh, onNewReferral }: CapacityPageHeaderProps) {
  const [lastSync, setLastSync] = useState('');
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    setLastSync(
      new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) + ' EAT'
    );
  }, []);

  const handleRefresh = async () => {
    setSyncing(true);
    if (onRefresh) {
      await onRefresh();
    }
    setTimeout(() => {
      setSyncing(false);
      setLastSync(
        new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) + ' EAT'
      );
      toast.success('Capacity refreshed');
    }, 500);
  };

  return (
    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-[-0.025em]">
          Hospitals
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Live ICU, theatre, and O-negative readiness
          {lastSync ? ` · Synced ${lastSync}` : ''}
        </p>
      </div>
      <div className="flex items-center gap-2.5">
        <button onClick={handleRefresh} disabled={syncing} className="btn-secondary text-xs">
          <Icon
            name="ArrowPathIcon"
            size={14}
            variant="outline"
            className={syncing ? 'animate-spin' : ''}
          />
          {syncing ? 'Syncing' : 'Refresh'}
        </button>
        <button onClick={onNewReferral} className="btn-primary text-xs">
          <Icon name="PlusIcon" size={14} variant="outline" />
          New Referral
        </button>
      </div>
    </div>
  );
}
