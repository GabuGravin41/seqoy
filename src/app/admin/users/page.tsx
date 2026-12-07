'use client';

import React, { useEffect, useState, useCallback } from 'react';
import AppLayout from '@/components/AppLayout';
import Modal from '@/components/ui/Modal';
import StatusBadge from '@/components/ui/StatusBadge';
import Icon from '@/components/ui/AppIcon';
import { toast } from 'sonner';
import type { UserRole } from '@/lib/rbac/permissions';

interface StaffMember {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  isActive: boolean;
  hasCustomPassword: boolean;
  facilityName?: string;
}

const ROLES: { value: UserRole; label: string }[] = [
  { value: 'CLINIC_NURSE', label: 'ANC Midwife' },
  { value: 'BED_MANAGER', label: 'Bed Manager' },
  { value: 'BLOOD_BANK_OFFICER', label: 'Blood Bank Officer' },
  { value: 'COUNTY_DIRECTOR', label: 'County Director' },
  { value: 'COMMUNITY_PROMOTER', label: 'CHP' },
  { value: 'SYSTEM_ADMIN', label: 'System Admin' },
];

export default function AdminStaffPage() {
  return (
    <AppLayout>
      <AdminStaffBody />
    </AppLayout>
  );
}

function AdminStaffBody() {
  const [users, setUsers] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('CLINIC_NURSE');
  const [facilityName, setFacilityName] = useState('');

  const fetchUsers = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/users');
      if (!res.ok) throw new Error('Could not load staff accounts');
      const data = await res.json();
      setUsers(data.users ?? []);
    } catch (e: any) {
      toast.error(e.message || 'Failed to load staff');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          email,
          password,
          role,
          facilityName: facilityName.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not create staff account');
      toast.success(`Added ${fullName}`);
      setModalOpen(false);
      setFullName('');
      setEmail('');
      setPassword('');
      setFacilityName('');
      fetchUsers();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleRoleChange = async (user: StaffMember, nextRole: UserRole) => {
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, role: nextRole }),
      });
      if (!res.ok) throw new Error('Failed to update role');
      setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, role: nextRole } : u)));
      toast.success(`Updated role for ${user.fullName}`);
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleToggleActive = async (user: StaffMember) => {
    try {
      const nextActive = !user.isActive;
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, role: user.role, isActive: nextActive }),
      });
      if (!res.ok) throw new Error('Failed to update status');
      setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, isActive: nextActive } : u)));
      toast.success(`${user.fullName} ${nextActive ? 'reactivated' : 'deactivated'}`);
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  return (
    <div className="px-6 lg:px-10 py-8 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-[-0.025em]">
            Staff
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Create individual accounts for midwives, bed managers, and hospital directors
          </p>
        </div>
        <button onClick={() => setModalOpen(true)} className="btn-primary text-xs">
          <Icon name="PlusIcon" size={14} variant="outline" />
          Add Staff
        </button>
      </div>

      {loading ? (
        <div className="h-48 rounded-md border border-border bg-secondary/40 animate-pulse" />
      ) : (
        <div className="bg-card border border-border rounded-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-secondary/40 text-left">
                  <th className="py-3 px-4 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Name</th>
                  <th className="py-3 px-4 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Facility</th>
                  <th className="py-3 px-4 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Role</th>
                  <th className="py-3 px-4 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Status</th>
                  <th className="py-3 px-4 text-right text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-secondary/20 transition-colors">
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-foreground">{u.fullName}</p>
                      <p className="text-xs text-muted-foreground">{u.email}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-muted-foreground">
                      {u.facilityName || 'Unassigned'}
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        value={u.role}
                        onChange={(e) => handleRoleChange(u, e.target.value as UserRole)}
                        className="rounded-md border border-border bg-background px-2.5 py-1.5 text-xs font-semibold text-foreground focus:border-scarlet focus:outline-none"
                      >
                        {ROLES.map((r) => (
                          <option key={r.value} value={r.value}>
                            {r.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={u.isActive ? 'ACTIVE' : 'INACTIVE'} />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(u)}
                        className="text-xs font-semibold text-muted-foreground hover:text-scarlet transition-colors"
                      >
                        {u.isActive ? 'Deactivate' : 'Reactivate'}
                      </button>
                    </td>
                  </tr>
                ))}
                {users.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-xs text-muted-foreground">
                      No staff provisioned yet. Click &ldquo;Add Staff&rdquo; to create your first hospital account.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Clinical Staff"
        description="Creates an individual login protected with a salted scrypt password hash."
        size="md"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground">Full Name</label>
            <input
              required
              className="input-field text-sm"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Nurse Joyce Chebet"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground">Email</label>
            <input
              required
              type="email"
              className="input-field text-sm"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="joyce@kijabehospital.org"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground">Password (min 8 chars)</label>
            <input
              required
              minLength={8}
              type="password"
              className="input-field text-sm"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Temporary staff password"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground">Role</label>
              <select
                className="input-field text-sm"
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
              >
                {ROLES.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground">Facility Name</label>
              <input
                className="input-field text-sm"
                value={facilityName}
                onChange={(e) => setFacilityName(e.target.value)}
                placeholder="e.g. AIC Kijabe Hospital"
              />
            </div>
          </div>

          <div className="flex gap-2.5 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary flex-1 text-xs">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary flex-1 text-xs">
              {saving ? 'Creating…' : 'Create Account'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
