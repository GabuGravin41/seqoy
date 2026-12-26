'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import AppLogo from '@/components/ui/AppLogo';
import Icon from '@/components/ui/AppIcon';
import { useTelephony } from '@/context/TelephonyContext';
import { useAuth, useCurrentUser, UserRole } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';

const SIDEBAR_STORAGE_KEY = 'seqoy_sidebar_collapsed';

interface NavItem {
  label: string;
  href?: string;
  action?: 'open_ussd';
  icon: string;
  roles?: UserRole[];
}

interface NavGroup {
  groupLabel: string;
  items: NavItem[];
}

const navGroups: NavGroup[] = [
  {
    groupLabel: 'Care',
    items: [
      {
        label: 'Hospitals',
        href: '/capacity',
        icon: 'BuildingOffice2Icon',
        roles: ['BED_MANAGER', 'BLOOD_BANK_OFFICER', 'CLINIC_NURSE', 'COUNTY_DIRECTOR', 'SYSTEM_ADMIN'],
      },
      {
        label: 'Patients',
        href: '/patient-risk-monitoring',
        icon: 'HeartIcon',
        roles: ['CLINIC_NURSE', 'SYSTEM_ADMIN'],
      },
      {
        label: 'Mothers',
        href: '/mothers',
        icon: 'UsersIcon',
        roles: ['COMMUNITY_PROMOTER', 'CLINIC_NURSE', 'SYSTEM_ADMIN'],
      },
      {
        label: 'Referrals',
        href: '/emergency-referral-management',
        icon: 'ArrowsRightLeftIcon',
        roles: ['CLINIC_NURSE', 'BED_MANAGER', 'COUNTY_DIRECTOR', 'SYSTEM_ADMIN'],
      },
      {
        label: 'Surveillance',
        href: '/surveillance',
        icon: 'DocumentChartBarIcon',
        roles: ['COUNTY_DIRECTOR', 'BED_MANAGER', 'SYSTEM_ADMIN'],
      },
    ],
  },
  {
    groupLabel: 'System',
    items: [
      {
        label: 'SMS / USSD Test',
        action: 'open_ussd',
        icon: 'DevicePhoneMobileIcon',
        roles: ['CLINIC_NURSE', 'COMMUNITY_PROMOTER', 'SYSTEM_ADMIN'],
      },
      {
        label: 'Facilities',
        href: '/facilities',
        icon: 'BuildingOfficeIcon',
        roles: ['BED_MANAGER', 'BLOOD_BANK_OFFICER', 'COUNTY_DIRECTOR', 'SYSTEM_ADMIN'],
      },
      {
        label: 'Clinics',
        href: '/clinics',
        icon: 'HomeModernIcon',
        roles: ['COUNTY_DIRECTOR', 'SYSTEM_ADMIN'],
      },
      {
        label: 'Integrations',
        href: '/integrations',
        icon: 'CommandLineIcon',
        roles: ['SYSTEM_ADMIN'],
      },
      {
        label: 'Staff',
        href: '/admin/users',
        icon: 'UserGroupIcon',
        roles: ['SYSTEM_ADMIN'],
      },
    ],
  },
];

interface SidebarProps {
  mobileOpen?: boolean;
  onMobileClose?: () => void;
}

export default function Sidebar({ mobileOpen = false, onMobileClose }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();
  const { openDrawer } = useTelephony();
  const currentUser = useCurrentUser();
  const { signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    try {
      const saved = localStorage.getItem(SIDEBAR_STORAGE_KEY);
      if (saved === 'true') setCollapsed(true);
    } catch {
      // Ignore storage access errors
    }
  }, []);

  useEffect(() => {
    onMobileClose?.();
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onMobileClose?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen, onMobileClose]);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const filteredGroups = navGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => !item.roles || item.roles.includes(currentUser.role)),
    }))
    .filter((group) => group.items.length > 0);

  const renderNavItems = (isCollapsed: boolean, closeOnSelect: boolean) => (
    <nav className="flex-1 overflow-y-auto scrollbar-thin py-5 px-3 space-y-6">
      {filteredGroups.map((group) => (
        <div key={group.groupLabel}>
          {!isCollapsed && (
            <p className="px-2.5 mb-2 text-[10px] font-bold tracking-[0.16em] text-muted-foreground/80 uppercase">
              {group.groupLabel}
            </p>
          )}
          <ul className="space-y-1">
            {group.items.map((item) => {
              const isActive = item.href ? pathname === item.href || pathname.startsWith(`${item.href}/`) : false;

              if (item.action) {
                return (
                  <li key={item.label}>
                    <button
                      type="button"
                      onClick={() => {
                        openDrawer('ussd');
                        if (closeOnSelect) onMobileClose?.();
                      }}
                      title={isCollapsed ? item.label : undefined}
                      aria-label={item.label}
                      className={`w-full text-left flex items-center gap-3 px-2.5 py-2 rounded-md text-[13px] font-medium text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors group relative ${
                        isCollapsed ? 'justify-center' : ''
                      }`}
                    >
                      <Icon
                        name={item.icon as Parameters<typeof Icon>[0]['name']}
                        size={16}
                        variant="outline"
                        className="shrink-0 text-muted-foreground group-hover:text-foreground"
                      />
                      {!isCollapsed && <span className="truncate">{item.label}</span>}
                    </button>
                  </li>
                );
              }

              return (
                <li key={item.href}>
                  <Link
                    href={item.href || '#'}
                    onClick={() => {
                      if (closeOnSelect) onMobileClose?.();
                    }}
                    title={isCollapsed ? item.label : undefined}
                    aria-label={isCollapsed ? item.label : undefined}
                    className={`flex items-center gap-3 px-2.5 py-2 rounded-md text-[13px] transition-colors group relative ${
                      isCollapsed ? 'justify-center' : ''
                    } ${
                      isActive
                        ? 'bg-navy-soft dark:bg-white/10 text-navy dark:text-white font-bold'
                        : 'font-medium text-muted-foreground hover:bg-secondary hover:text-foreground'
                    }`}
                  >
                    <Icon
                      name={item.icon as Parameters<typeof Icon>[0]['name']}
                      size={16}
                      variant={isActive ? 'solid' : 'outline'}
                      className={
                        isActive
                          ? 'shrink-0 text-scarlet'
                          : 'shrink-0 text-muted-foreground/80 group-hover:text-foreground'
                      }
                    />
                    {!isCollapsed && <span className="truncate">{item.label}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  const renderFooter = (isCollapsed: boolean, closeOnSelect: boolean) => (
    <div className="border-t border-border p-3 space-y-2">
      {/* User Profile + Theme Toggle */}
      <div
        className={`flex items-center gap-1.5 ${
          isCollapsed ? 'flex-col' : 'justify-between'
        }`}
      >
        <Link
          href="/profile"
          onClick={() => {
            if (closeOnSelect) onMobileClose?.();
          }}
          className={`flex items-center gap-2 min-w-0 px-1.5 py-1.5 rounded-md hover:bg-secondary transition-colors ${
            isCollapsed ? 'justify-center w-full' : 'flex-1'
          }`}
          title={`${currentUser.name} · Profile`}
          aria-label="Open profile"
        >
          <span className="w-7 h-7 rounded-md bg-navy text-white flex items-center justify-center font-bold text-[11px] shrink-0">
            {currentUser.avatarInitials}
          </span>
          {!isCollapsed && (
            <div className="min-w-0">
              <p className="text-xs font-semibold text-foreground truncate leading-tight">
                {currentUser.name}
              </p>
              <p className="text-[10px] text-muted-foreground truncate leading-tight mt-0.5">
                Profile &amp; Settings
              </p>
            </div>
          )}
        </Link>

        <button
          type="button"
          onClick={toggleTheme}
          className={`p-1.5 rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors shrink-0 ${
            isCollapsed ? 'w-full flex items-center justify-center' : ''
          }`}
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          <Icon name={theme === 'dark' ? 'SunIcon' : 'MoonIcon'} size={15} variant="outline" />
        </button>
      </div>

      {/* Sign Out Button at the very bottom */}
      <button
        type="button"
        onClick={() => {
          if (closeOnSelect) onMobileClose?.();
          signOut();
        }}
        title="Sign Out"
        aria-label="Sign Out"
        className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-xs font-semibold text-muted-foreground border border-transparent hover:border-crimson-border hover:bg-crimson-soft hover:text-scarlet dark:hover:bg-scarlet/15 dark:hover:text-red-400 transition-colors ${
          isCollapsed ? 'justify-center' : ''
        }`}
      >
        <Icon name="ArrowRightOnRectangleIcon" size={16} variant="outline" className="shrink-0" />
        {!isCollapsed && <span>Sign Out</span>}
      </button>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar (md and up) */}
      <aside
        className="hidden md:flex flex-col h-screen bg-background border-r border-border transition-all duration-200 ease-in-out flex-shrink-0"
        style={{ width: collapsed ? 64 : 228 }}
      >
        {/* Top Seqoy Logo — clicking toggles expand/collapse */}
        <button
          type="button"
          onClick={toggleCollapsed}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!collapsed}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className={`flex items-center h-16 border-b border-border hover:bg-secondary/60 transition-colors w-full text-left group ${
            collapsed ? 'justify-center px-2' : 'justify-between px-4'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex-shrink-0">
              <AppLogo size={32} />
            </div>
            {!collapsed && (
              <span className="pt-0.5 font-semibold text-xl text-navy dark:text-white tracking-[-0.02em] leading-none truncate">
                seqoy
              </span>
            )}
          </div>
          {!collapsed && (
            <Icon
              name="ChevronLeftIcon"
              size={14}
              variant="outline"
              className="text-muted-foreground/70 group-hover:text-foreground shrink-0 transition-colors"
            />
          )}
        </button>

        {renderNavItems(collapsed, false)}
        {renderFooter(collapsed, false)}
      </aside>

      {/* Mobile Slide-Over Drawer (< md) */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-navy-deep/50 backdrop-blur-[2px]"
            onClick={onMobileClose}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full bg-background border-r border-border flex flex-col shadow-xl">
            <div className="flex items-center justify-between px-4 h-16 border-b border-border">
              <div className="flex items-center gap-2.5">
                <AppLogo size={32} />
                <span className="pt-0.5 font-semibold text-xl text-navy dark:text-white tracking-[-0.02em] leading-none">
                  seqoy
                </span>
              </div>
              <button
                type="button"
                onClick={onMobileClose}
                aria-label="Close navigation menu"
                className="p-1.5 rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
              >
                <Icon name="XMarkIcon" size={18} variant="outline" />
              </button>
            </div>

            {renderNavItems(false, true)}
            {renderFooter(false, true)}
          </aside>
        </div>
      )}
    </>
  );
}
