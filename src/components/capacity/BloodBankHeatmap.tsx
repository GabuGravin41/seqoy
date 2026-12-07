'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useCurrentUser } from '@/context/AuthContext';
import Modal from '@/components/ui/Modal';
import { toast } from 'sonner';

type BloodTypeKey = 'O-' | 'O+' | 'A-' | 'A+' | 'B-' | 'B+' | 'AB-' | 'AB+';

const BLOOD_TYPES: BloodTypeKey[] = ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'];

interface HospitalBloodRow {
  facilityId: number;
  name: string;
  shortName: string;
  bloodStock: Record<BloodTypeKey, number>;
}

function getCellStyle(units: number): string {
  if (units === 0) return 'bg-crimson-soft text-scarlet font-bold border border-crimson-border';
  if (units <= 2) return 'bg-amber-50 text-amber-800 font-semibold border border-amber-200';
  if (units <= 6) return 'bg-navy-soft text-navy border border-navy-border';
  return 'bg-navy text-white font-semibold border border-navy';
}

export default function BloodBankHeatmap() {
  const currentUser = useCurrentUser();
  const [hospitals, setHospitals] = useState<HospitalBloodRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editModal, setEditModal] = useState<{
    facilityId: number;
    hospitalName: string;
    type: BloodTypeKey;
    units: number;
  } | null>(null);

  const fetchBloodStock = useCallback(async () => {
    try {
      const res = await fetch('/api/hospitals/capacity?referringClinicId=1');
      if (!res.ok) return;
      const data = await res.json();
      const rows: HospitalBloodRow[] = (data.capacities ?? []).map((c: any) => ({
        facilityId: c.facilityId,
        name: c.facilityName,
        shortName: String(c.facilityName || `Hospital #${c.facilityId}`)
          .split(' ')
          .slice(0, 2)
          .join(' '),
        bloodStock: {
          'O-': c.bloodStock?.['O-'] ?? 0,
          'O+': c.bloodStock?.['O+'] ?? 0,
          'A-': c.bloodStock?.['A-'] ?? 0,
          'A+': c.bloodStock?.['A+'] ?? 0,
          'B-': c.bloodStock?.['B-'] ?? 0,
          'B+': c.bloodStock?.['B+'] ?? 0,
          'AB-': c.bloodStock?.['AB-'] ?? 0,
          'AB+': c.bloodStock?.['AB+'] ?? 0,
        },
      }));
      setHospitals(rows);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBloodStock();
  }, [fetchBloodStock]);

  const handleSaveUnits = async () => {
    if (!editModal) return;
    setSaving(true);
    try {
      const res = await fetch('/api/hospitals/capacity', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          facilityId: editModal.facilityId,
          bloodStock: { [editModal.type]: editModal.units },
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to save blood stock');
      }
      setHospitals((prev) =>
        prev.map((h) =>
          h.facilityId === editModal.facilityId
            ? { ...h, bloodStock: { ...h.bloodStock, [editModal.type]: editModal.units } }
            : h
        )
      );
      toast.success(`${editModal.hospitalName}: ${editModal.type} updated to ${editModal.units} units`);
      setEditModal(null);
    } catch (e: any) {
      toast.error(e.message || 'Could not update blood stock');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="h-64 rounded-md border border-border bg-secondary/40 animate-pulse" />;
  }

  return (
    <div className="bg-card border border-border rounded-md p-6">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="text-base font-extrabold tracking-tight text-foreground">Blood Bank Inventory</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Live units available by blood group{currentUser.permissions.canUpdateBloodStock ? ' · Click any cell to update' : ''}
          </p>
        </div>
      </div>

      <div className="overflow-x-auto scrollbar-thin">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-border">
              <th className="text-left pb-3 pr-4 text-[11px] font-bold uppercase tracking-wider text-muted-foreground w-14">
                Group
              </th>
              {hospitals.map((h) => (
                <th
                  key={h.facilityId}
                  className="text-center pb-3 px-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground whitespace-nowrap"
                >
                  {h.shortName}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {BLOOD_TYPES.map((type) => (
              <tr key={type}>
                <td className="py-2.5 pr-4 font-bold text-foreground font-tabular">{type}</td>
                {hospitals.map((h) => {
                  const units = h.bloodStock[type];
                  return (
                    <td key={`${type}-${h.facilityId}`} className="py-2.5 px-2 text-center">
                      <button
                        type="button"
                        onClick={() => {
                          if (currentUser.permissions.canUpdateBloodStock) {
                            setEditModal({
                              facilityId: h.facilityId,
                              hospitalName: h.name,
                              type,
                              units,
                            });
                          }
                        }}
                        disabled={!currentUser.permissions.canUpdateBloodStock}
                        className={`inline-block px-2.5 py-1 rounded-md text-xs font-tabular min-w-[38px] transition ${
                          currentUser.permissions.canUpdateBloodStock
                            ? 'cursor-pointer hover:ring-1 hover:ring-navy'
                            : ''
                        } ${getCellStyle(units)}`}
                      >
                        {units}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Quiet Legend */}
      <div className="flex items-center gap-5 mt-5 pt-4 border-t border-border text-[11px] text-muted-foreground flex-wrap">
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-crimson-soft border border-crimson-border" />
          Out (0)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-amber-50 border border-amber-200" />
          Low (1–2)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-navy-soft border border-navy-border" />
          Available (3–6)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-navy" />
          Well stocked (7+)
        </span>
      </div>

      {/* Edit Modal */}
      <Modal
        open={!!editModal}
        onClose={() => setEditModal(null)}
        title={`Update ${editModal?.type ?? ''} Stock`}
        description={editModal?.hospitalName}
        size="sm"
      >
        {editModal && (
          <div className="space-y-4">
            <div className="rounded-md border border-border bg-secondary/50 p-4 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-semibold text-muted-foreground uppercase">Available Units</p>
                <p
                  className={`text-3xl font-extrabold font-tabular mt-0.5 ${
                    editModal.units === 0 ? 'text-scarlet' : 'text-navy dark:text-white'
                  }`}
                >
                  {editModal.units}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditModal({ ...editModal, units: Math.max(0, editModal.units - 1) })}
                  disabled={editModal.units <= 0}
                  className="w-9 h-9 rounded-md border border-border bg-background hover:border-navy text-sm font-bold disabled:opacity-30"
                >
                  −
                </button>
                <button
                  type="button"
                  onClick={() => setEditModal({ ...editModal, units: editModal.units + 1 })}
                  className="w-9 h-9 rounded-md border border-navy/25 bg-navy-soft hover:bg-navy hover:text-white text-sm font-bold text-navy"
                >
                  +
                </button>
              </div>
            </div>

            <div className="flex gap-2.5 pt-2">
              <button type="button" onClick={() => setEditModal(null)} className="btn-secondary flex-1 text-xs">
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveUnits}
                disabled={saving}
                className="btn-primary flex-1 text-xs"
              >
                {saving ? 'Saving…' : 'Save Stock'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
