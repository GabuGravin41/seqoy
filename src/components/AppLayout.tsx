'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Sidebar from './Sidebar';
import PhoneDrawer from '@/components/telephony/PhoneDrawer';
import RoleTopBanner from '@/components/ui/RoleTopBanner';
import Icon from '@/components/ui/AppIcon';
import { getDefaultRouteForRole, useAuth } from '@/context/AuthContext';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { currentUser, isLoading, canAccessRoute, signOut } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pathname = usePathname();

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background text-muted-foreground text-sm">
        <div className="flex flex-col items-center gap-3">
          <div className="w-7 h-7 rounded-full border-2 border-border border-t-scarlet animate-spin" />
          <span>Loading your workspace…</span>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-6 py-12">
        <div className="max-w-md w-full bg-card border border-border rounded-md p-6 text-center space-y-4">
          <div className="w-10 h-10 rounded-md bg-crimson-soft text-scarlet border border-crimson-border flex items-center justify-center mx-auto">
            <Icon name="ShieldExclamationIcon" size={20} variant="outline" />
          </div>
          <div className="space-y-1.5">
            <p className="text-base font-bold text-foreground">No active SEQOY role assigned</p>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Your session may have expired, or a system administrator has not assigned your clinical role and facility yet.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            <Link href="/sign-in" className="btn-primary text-xs">
              Sign In
            </Link>
            <Link href="/" className="btn-secondary text-xs">
              Back to Home
            </Link>
            <button
              type="button"
              onClick={signOut}
              className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-2 text-xs font-semibold text-muted-foreground hover:border-scarlet hover:text-scarlet transition-colors"
            >
              <Icon name="ArrowRightOnRectangleIcon" size={14} variant="outline" />
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  const hasAccess = canAccessRoute(pathname);
  const defaultRoute = getDefaultRouteForRole(currentUser.role);

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background text-foreground">
      <Sidebar mobileOpen={mobileMenuOpen} onMobileClose={() => setMobileMenuOpen(false)} />
      <main className="flex-1 flex flex-col w-full min-w-0 overflow-hidden relative">
        <RoleTopBanner onOpenMobileMenu={() => setMobileMenuOpen(true)} />
        <div className="flex-1 overflow-y-auto scrollbar-thin w-full min-w-0">
          {hasAccess ? (
            children
          ) : (
            <div className="flex items-center justify-center min-h-[60vh] px-6">
              <div className="max-w-md w-full bg-card border border-border rounded-md p-6 text-center space-y-4">
                <div className="w-10 h-10 rounded-md bg-navy-soft text-navy dark:bg-white/10 dark:text-white flex items-center justify-center mx-auto">
                  <Icon name="LockClosedIcon" size={20} variant="outline" />
                </div>
                <div className="space-y-1.5">
                  <h2 className="text-base font-bold text-foreground">Access Restricted</h2>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Your role ({currentUser.roleTitle}) does not have permission to view this page.
                  </p>
                </div>
                <div className="pt-1">
                  <Link href={defaultRoute} className="btn-primary text-xs">
                    Go to Your Workspace
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
      {/* Global Slide-out Handset Drawer */}
      <PhoneDrawer />
    </div>
  );
}
