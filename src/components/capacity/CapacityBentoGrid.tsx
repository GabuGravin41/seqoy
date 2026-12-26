'use client';

import React, { useState, useEffect, useCallback } from 'react';
import StatusBadge from '@/components/ui/StatusBadge';
import Modal from '@/components/ui/Modal';
import { toast } from 'sonner';
import { useCurrentUser } from '@/context/AuthContext';

interface Hospital {
  id: string;
  facilityId: number;
  name: string;
  shortName: string;
  tier: 'National' | 'County' | 'Private';
  distance: string;
  icuAvailable: number;
  icuTotal: number;
  hduAvailable: number;
  hduTotal: number;
  theatreStatus: 'READY' | 'OCCUPIED' | 'MAINTENANCE';
  lastUpdatedLabel: string;
  freshnessStatus: 'FRESH' | 'AGING' | 'STALE';
  overallStatus: 'AVAILABLE' | 'LIMITED' | 'FULL' | 'OFFLINE';
  oNegativeUnits: number;
  acceptingReferrals: boolean;
}

interface EnrolledPatient {
  id: number;
  fullName: string;
  gestationalWeeks: number;
  bloodType: string;
}

function formatRelativeTime(iso?: string): string {
  if (!iso) return 'Unknown';
  const diffMin = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHrs = Math.round(diffMin / 60);
  if (diffHrs < 24) return `${diffHrs}h ago`;
  return `${Math.round(diffHrs / 24)}d ago`;
}

export default function CapacityBentoGrid() {
  const currentUser = useCurrentUser();
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [patients, setPatients] = useState<EnrolledPatient[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [dispatchModal, setDispatchModal] = useState<Hospital | null>(null);
  const [dispatching, setDispatching] = useState(false);
  const [selectedPatientId, setSelectedPatientId] = useState<string>('');
  const [referralReason, setReferralReason] = useState('SEVERE_PREECLAMPSIA');

  const fetchLiveGrid = useCallback(async () => {
    try {
      const res = await fetch('/api/hospitals/capacity?referringClinicId=1');
      if (!res.ok) throw new Error('Failed to load hospital capacity');
      const data = await res.json();
      const mapped: Hospital[] = (data.capacities ?? []).map((c: any) => {
        const theatreReady = c.theatreReadinessStatus === 'READY' && (c.operatingTheatresAvailable ?? 0) > 0;
        const isFull = c.icuBedsAvailable === 0 || !theatreReady;
        const isLimited = !isFull && (c.icuBedsAvailable <= 2 || (c.bloodStock?.['O-'] ?? 0) <= 1);
        const oNeg = c.bloodStock?.['O-'] ?? 0;

        return {
          id: `hosp-${c.facilityId}`,
          facilityId: c.facilityId,
          name: c.facilityName,
          shortName: c.facilityName.split(' ').slice(0, 2).join(' '),
          tier: c.facilityTier?.includes('NATIONAL') ? 'National' : 'County',
          distance: c.distanceKm ? `${c.distanceKm} km` : 'Local',
          icuAvailable: c.icuBedsAvailable,
          icuTotal: c.icuBedsTotal,
          hduAvailable: c.hduBedsAvailable,
          hduTotal: c.hduBedsTotal,
          theatreStatus: c.theatreReadinessStatus === 'READY' ? 'READY' : 'OCCUPIED',
          lastUpdatedLabel: formatRelativeTime(c.lastUpdated),
          freshnessStatus: c.freshnessStatus ?? 'FRESH',
          overallStatus: isFull ? 'FULL' : isLimited ? 'LIMITED' : 'AVAILABLE',
          oNegativeUnits: oNeg,
          acceptingReferrals: !isFull,
        };
      });
      setHospitals(mapped);
    } catch (e) {
      console.error('Failed to fetch live hospital capacity:', e);
      toast.error('Could not load live hospital capacity');
    } finally {
      setLoading(false);
    }
  }, []);

  const canViewPatients =
    currentUser.permissions.canViewAllPatients || currentUser.permissions.canViewAssignedOnly;

  const fetchPatients = useCallback(async () => {
    if (!canViewPatients) return;
    try {
      const res = await fetch('/api/patients');
      if (!res.ok) return;
      const data = await res.json();
      const list: EnrolledPatient[] = data.patients ?? [];
      setPatients(list);
      if (list.length > 0) {
        setSelectedPatientId((prev) => prev || String(list[0].id));
      }
    } catch {
      // Non-blocking if user role lacks patient list access
    }
  }, [canViewPatients]);

  useEffect(() => {
    fetchLiveGrid();
    fetchPatients();
  }, [fetchLiveGrid, fetchPatients]);

  const handleAdjustBed = async (hospital: Hospital, delta: number) => {
    const newAvail = Math.max(0, Math.min(hospital.icuTotal, hospital.icuAvailable + delta));
    if (newAvail === hospital.icuAvailable) return;

    const previous = hospitals;
    setUpdatingId(hospital.facilityId);
    // Optimistic update
    setHospitals((prev) =>
      prev.map((h) => {
        if (h.facilityId !== hospital.facilityId) return h;
        const isFull = newAvail === 0 || h.theatreStatus !== 'READY';
        const isLimited = !isFull && newAvail <= 2;
        return {
          ...h,
          icuAvailable: newAvail,
          overallStatus: isFull ? 'FULL' : isLimited ? 'LIMITED' : 'AVAILABLE',
          acceptingReferrals: !isFull,
          lastUpdatedLabel: 'Just now',
          freshnessStatus: 'FRESH',
        };
      })
    );

    try {
      const res = await fetch('/api/hospitals/capacity', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          facilityId: hospital.facilityId,
          icuBedsAvailable: newAvail,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to save ICU bed count');
      }
      toast.success(`${hospital.shortName}: ICU beds saved (${newAvail}/${hospital.icuTotal})`);
    } catch (e: any) {
      setHospitals(previous);
      toast.error(e.message || 'Could not update ICU beds');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDispatch = async () => {
    if (!dispatchModal) return;
    const patientId = Number(selectedPatientId);
    if (!patientId) {
      toast.error('Enrol a patient first before creating a referral');
      return;
    }

    setDispatching(true);
    try {
      const res = await fetch('/api/referrals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patientId,
          referringFacilityId: 1,
          receivingFacilityId: dispatchModal.facilityId,
          clinicalIndication: referralReason,
          urgencyLevel: 'CRITICAL_STAT',
          icuBedReserved: true,
          theatreReserved: true,
          bloodUnitsReserved: 2,
        }),
      });

      const data = await res.json();
      setDispatching(false);
      setDispatchModal(null);

      if (!res.ok) {
        toast.error(data.error || 'Failed to send referral');
        return;
      }

      toast.success(`Referral ${data.referral?.referralCode ?? ''} sent to ${dispatchModal.name}`);
      fetchLiveGrid();
    } catch {
      setDispatching(false);
      toast.error('Failed to send referral');
    }
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-44 rounded-md border border-border bg-secondary/40 animate-pulse" />
        ))}
      </div>
    );
  }

  if (hospitals.length === 0) {
    return (
      <div className="rounded-md border border-border bg-card p-8 text-center">
        <p className="text-sm font-bold text-foreground">No referral hospitals found</p>
        <p className="text-xs text-muted-foreground mt-1">
          Seed or register facilities in PostgreSQL to start tracking live capacity.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {hospitals.map((h) => {
          const isUnavailable = !h.acceptingReferrals;
          const isBusy = updatingId === h.facilityId;
          return (
            <div
              key={h.id}
              className={`bg-card border rounded-md p-6 flex flex-col justify-between gap-6 transition-colors ${
                isUnavailable
                  ? 'border-crimson-border/80 bg-secondary/30'
                  : 'border-border hover:border-navy/35'
              }`}
            >
              {/* Top Row: Name + Status */}
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <h3 className="text-base font-extrabold tracking-tight text-foreground truncate">
                    {h.name}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {h.tier} · {h.distance}
                  </p>
                </div>
                <StatusBadge status={h.overallStatus} />
              </div>

              {/* 3 Scannable Clinical Numbers (Navy = Ready, Crimson = Zero/Critical) */}
              <div className="grid grid-cols-3 divide-x divide-border py-1">
                <div className="pr-4">
                  <p className="text-[11px] font-semibold text-muted-foreground">ICU Beds</p>
                  <p className="mt-1 text-xl font-extrabold font-tabular">
                    <span
                      className={
                        h.icuAvailable === 0
                          ? 'text-scarlet'
                          : h.icuAvailable <= 2
                          ? 'text-amber-700'
                          : 'text-navy dark:text-white'
                      }
                    >
                      {h.icuAvailable}
                    </span>
                    <span className="text-xs font-medium text-muted-foreground"> / {h.icuTotal}</span>
                  </p>
                </div>

                <div className="px-4">
                  <p className="text-[11px] font-semibold text-muted-foreground">Theatre</p>
                  <p
                    className={`mt-1.5 text-sm font-bold ${
                      h.theatreStatus === 'READY'
                        ? 'text-navy dark:text-white'
                        : 'text-scarlet'
                    }`}
                  >
                    {h.theatreStatus === 'READY' ? 'Ready' : 'Occupied'}
                  </p>
                </div>

                <div className="pl-4">
                  <p className="text-[11px] font-semibold text-muted-foreground">O- Blood</p>
                  <p
                    className={`mt-1 text-xl font-extrabold font-tabular ${
                      h.oNegativeUnits === 0
                        ? 'text-scarlet'
                        : h.oNegativeUnits <= 2
                        ? 'text-amber-700'
                        : 'text-navy dark:text-white'
                    }`}
                  >
                    {h.oNegativeUnits}
                    <span className="text-xs font-medium text-muted-foreground"> units</span>
                  </p>
                </div>
              </div>

              {/* Quiet Footer Row: HDU + Freshness + Single Action */}
              <div className="flex items-center justify-between gap-3 pt-4 border-t border-border">
                <span
                  className={`text-xs ${
                    h.freshnessStatus === 'STALE' ? 'font-semibold text-scarlet' : 'text-muted-foreground'
                  }`}
                >
                  HDU {h.hduAvailable}/{h.hduTotal} ·{' '}
                  {h.freshnessStatus === 'STALE' ? `Stale (${h.lastUpdatedLabel})` : h.lastUpdatedLabel}
                </span>

                {currentUser.permissions.canUpdateCapacity ? (
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-muted-foreground mr-1">ICU</span>
                    <button
                      onClick={() => handleAdjustBed(h, -1)}
                      disabled={isBusy || h.icuAvailable <= 0}
                      className="w-7 h-7 rounded-md border border-border bg-background hover:border-navy text-xs font-bold text-foreground disabled:opacity-30 transition-colors"
                      title="Mark 1 ICU bed occupied"
                    >
                      −
                    </button>
                    <button
                      onClick={() => handleAdjustBed(h, 1)}
                      disabled={isBusy || h.icuAvailable >= h.icuTotal}
                      className="w-7 h-7 rounded-md border border-navy/25 bg-navy-soft hover:bg-navy hover:text-white text-xs font-bold text-navy disabled:opacity-30 transition-colors"
                      title="Mark 1 ICU bed available"
                    >
                      +
                    </button>
                    <button
                      onClick={() => !isUnavailable && setDispatchModal(h)}
                      disabled={isUnavailable}
                      className={`ml-2 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                        isUnavailable
                          ? 'bg-muted text-muted-foreground cursor-not-allowed'
                          : 'bg-navy text-white hover:bg-scarlet'
                      }`}
                    >
                      {isUnavailable ? 'Full' : 'Refer'}
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => !isUnavailable && setDispatchModal(h)}
                    disabled={isUnavailable}
                    className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                      isUnavailable
                        ? 'bg-muted text-muted-foreground cursor-not-allowed'
                        : 'bg-navy text-white hover:bg-scarlet'
                    }`}
                  >
                    {isUnavailable ? 'Full' : 'Refer Patient →'}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Clean Dispatch Modal */}
      <Modal
        open={!!dispatchModal}
        onClose={() => setDispatchModal(null)}
        title={`Refer to ${dispatchModal?.shortName ?? 'Hospital'}`}
        description="Confirms bed, theatre, and blood reservation. Transport is arranged separately."
        size="md"
      >
        {dispatchModal && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 divide-x divide-border rounded-md border border-border bg-secondary/50 p-3.5 text-center">
              <div>
                <p className="text-[11px] text-muted-foreground">ICU Beds</p>
                <p className="text-base font-extrabold font-tabular text-navy dark:text-white mt-0.5">
                  {dispatchModal.icuAvailable}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-muted-foreground">O- Blood</p>
                <p className="text-base font-extrabold font-tabular text-navy dark:text-white mt-0.5">
                  {dispatchModal.oNegativeUnits} units
                </p>
              </div>
              <div>
                <p className="text-[11px] text-muted-foreground">Distance</p>
                <p className="text-base font-extrabold text-foreground mt-0.5">{dispatchModal.distance}</p>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground">Enrolled Patient</label>
              {patients.length > 0 ? (
                <select
                  className="input-field text-sm"
                  value={selectedPatientId}
                  onChange={(e) => setSelectedPatientId(e.target.value)}
                >
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.fullName} ({p.gestationalWeeks} wks · {p.bloodType})
                    </option>
                  ))}
                </select>
              ) : (
                <p className="text-xs text-scarlet">
                  No enrolled patients yet — enrol a mother under Mothers first.
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground">Clinical Indication</label>
              <select
                className="input-field text-sm"
                value={referralReason}
                onChange={(e) => setReferralReason(e.target.value)}
              >
                <option value="PPH">Postpartum Hemorrhage (PPH)</option>
                <option value="SEVERE_PREECLAMPSIA">Severe Preeclampsia</option>
                <option value="ECLAMPSIA">Eclampsia</option>
                <option value="SEPSIS">Maternal Sepsis</option>
                <option value="OBSTRUCTED_LABOR">Obstructed Labour</option>
              </select>
            </div>

            <div className="flex gap-3 pt-2">
              <button onClick={() => setDispatchModal(null)} className="btn-secondary flex-1 text-xs">
                Cancel
              </button>
              <button
                onClick={handleDispatch}
                disabled={dispatching || patients.length === 0}
                className="btn-primary flex-1 text-xs"
              >
                {dispatching ? 'Sending…' : 'Send Referral'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
