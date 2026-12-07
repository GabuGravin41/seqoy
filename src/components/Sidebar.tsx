'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import AppLogo from '@/components/ui/AppLogo';
import Icon from '@/components/ui/AppIcon';
import { useTelephony } from '@/context/TelephonyContext';
import { useCurrentUser, UserRole } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';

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

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();
  const { openDrawer } = useTelephony();
  const currentUser = useCurrentUser();
  const { theme, toggleTheme } = useTheme();

  const filteredGroups = navGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => !item.roles || item.roles.includes(currentUser.role)),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <aside
      className="flex flex-col h-screen bg-background border-r border-border transition-all duration-200 ease-in-out flex-shrink-0"
      style={{ width: collapsed ? 64 : 228 }}
    >
      {/* Brand Lockup */}
      <Link
        href="/"
        aria-label="seqoy home"
        className="flex items-center gap-2.5 px-4 h-16 border-b border-border hover:bg-secondary/50 transition-colors"
      >
        <div className="flex-shrink-0">
          <AppLogo size={32} />
        </div>
        {!collapsed && (
          <span className="pt-0.5 font-semibold text-xl text-navy dark:text-white tracking-[-0.02em] leading-none">
            seqoy
          </span>
        )}
      </Link>

      {/* Clean Navigation */}
      <nav className="flex-1 overflow-y-auto scrollbar-thin py-5 px-3 space-y-6">
        {filteredGroups.map((group) => (
          <div key={group.groupLabel}>
            {!collapsed && (
              <p className="px-2.5 mb-2 text-[10px] font-bold tracking-[0.16em] text-muted-foreground/80 uppercase">
                {group.groupLabel}
              </p>
            )}
            <ul className="space-y-1">
              {group.items.map((item) => {
                const isActive = item.href ? pathname === item.href : false;

                if (item.action) {
                  return (
                    <li key={item.label}>
                      <button
                        onClick={() => openDrawer('ussd')}
                        className="w-full text-left flex items-center gap-3 px-2.5 py-2 rounded-md text-[13px] font-medium text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors group relative"
                      >
                        <Icon
                          name={item.icon as Parameters<typeof Icon>[0]['name']}
                          size={16}
                          variant="outline"
                          className="shrink-0 text-muted-foreground group-hover:text-foreground"
                        />
                        {!collapsed && <span className="truncate">{item.label}</span>}
                      </button>
                    </li>
                  );
                }

                return (
                  <li key={item.href}>
                    <Link
                      href={item.href || '#'}
                      className={`flex items-center gap-3 px-2.5 py-2 rounded-md text-[13px] transition-colors group relative ${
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
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Quiet Footer */}
      <div className="border-t border-border px-3 py-3 flex items-center justify-between gap-1">
        <Link
          href="/profile"
          className="flex items-center gap-2 min-w-0 px-1.5 py-1 rounded-md hover:bg-secondary transition-colors"
          title={currentUser.name}
        >
          <span className="w-7 h-7 rounded-md bg-navy text-white flex items-center justify-center font-bold text-[11px] shrink-0">
            {currentUser.avatarInitials}
          </span>
          {!collapsed && (
            <span className="text-xs font-semibold text-foreground truncate">{currentUser.name}</span>
          )}
        </Link>

        {!collapsed && (
          <div className="flex items-center gap-0.5 shrink-0">
            <button
              onClick={toggleTheme}
              className="p-1.5 rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label="Toggle theme"
            >
              <Icon name={theme === 'dark' ? 'SunIcon' : 'MoonIcon'} size={15} variant="outline" />
            </button>
            <button
              onClick={() => setCollapsed(true)}
              className="p-1.5 rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
            >
              <Icon name="ChevronLeftIcon" size={14} variant="outline" />
            </button>
          </div>
        )}
      </div>

      {collapsed && (
        <button
          onClick={() => setCollapsed(false)}
          className="mx-auto mb-3 p-1.5 rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
          title="Expand sidebar"
          aria-label="Expand sidebar"
        >
          <Icon name="ChevronRightIcon" size={14} variant="outline" />
        </button>
      )}
    </aside>
  );
}
