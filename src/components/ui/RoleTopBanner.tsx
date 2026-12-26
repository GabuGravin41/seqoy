'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { useCurrentUser } from '@/context/AuthContext';
import Icon from '@/components/ui/AppIcon';

const PAGE_TITLES: Record<string, string> = {
  '/capacity': 'Hospital Readiness',
  '/patient-risk-monitoring': 'Patient Monitoring',
  '/mothers': 'Expectant Mothers',
  '/emergency-referral-management': 'Emergency Referrals',
  '/surveillance': 'MPDSR Surveillance',
  '/facilities': 'Referral Facilities',
  '/clinics': 'Primary Clinics',
  '/integrations': 'EHR Integrations',
  '/admin/users': 'Staff Management',
  '/profile': 'Profile & Settings',
};

interface RoleTopBannerProps {
  onOpenMobileMenu?: () => void;
}

export default function RoleTopBanner({ onOpenMobileMenu }: RoleTopBannerProps) {
  const currentUser = useCurrentUser();
  const pathname = usePathname();

  const pageTitle =
    Object.entries(PAGE_TITLES).find(([prefix]) =>
      pathname === prefix || pathname.startsWith(`${prefix}/`)
    )?.[1] || 'Workspace';

  return (
    <header className="sticky top-0 z-30 bg-background/95 backdrop-blur-md border-b border-border px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3 shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        {onOpenMobileMenu && (
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="md:hidden inline-flex items-center justify-center p-2 -ml-1.5 rounded-md border border-border text-foreground hover:bg-secondary transition-colors shrink-0"
          >
            <Icon name="Bars3Icon" size={18} variant="outline" />
          </button>
        )}

        <div className="min-w-0 flex flex-col sm:flex-row sm:items-center sm:gap-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-sm font-bold text-foreground truncate">{pageTitle}</span>
            <span className="hidden xs:inline-block px-2 py-0.5 rounded bg-navy-soft dark:bg-white/10 text-[10px] font-bold tracking-[0.08em] uppercase text-navy dark:text-white/90 shrink-0">
              {currentUser.roleTitle}
            </span>
          </div>

          <div className="hidden md:flex items-center gap-1.5 text-xs text-muted-foreground min-w-0">
            <span className="text-border">·</span>
            <Icon name="BuildingOfficeIcon" size={13} variant="outline" className="shrink-0" />
            <span className="truncate">{currentUser.facilityName}</span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400" />
          <span className="truncate max-w-[160px]">{currentUser.name}</span>
        </span>
      </div>
    </header>
  );
}
