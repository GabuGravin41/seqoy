'use client';

import React, { useState, useEffect } from 'react';
import Icon from '@/components/ui/AppIcon';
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
  theatreTeams: number;
  emergencySpecialists: number;
  readinessScore: number;
  lastUpdated: string;
  overallStatus: 'AVAILABLE' | 'LIMITED' | 'FULL' | 'OFFLINE';
  oNegativeUnits: number;
  acceptingReferrals: boolean;
  syncMode?: 'EHR_WEBHOOK' | 'MANUAL';
}

const defaultHospitals: Hospital[] = [
  {
    id: 'hosp-001',
    facilityId: 3,
    name: 'Kenyatta National Hospital',
    shortName: 'KNH',
    tier: 'National',
    distance: '4.2 km',
    icuAvailable: 0,
    icuTotal: 24,
    hduAvailable: 2,
    hduTotal: 18,
    theatreStatus: 'OCCUPIED',
    theatreTeams: 0,
    emergencySpecialists: 1,
    readinessScore: 12,
    lastUpdated: '2 min ago',
    overallStatus: 'FULL',
    oNegativeUnits: 0,
    acceptingReferrals: false,
  },
  {
    id: 'hosp-002',
    facilityId: 2,
    name: 'Pumwani Maternity Hospital',
    shortName: 'Pumwani',
    tier: 'County',
    distance: '6.8 km',
    icuAvailable: 4,
    icuTotal: 12,
    hduAvailable: 6,
    hduTotal: 14,
    theatreStatus: 'READY',
    theatreTeams: 2,
    emergencySpecialists: 3,
    readinessScore: 78,
    lastUpdated: '1 min ago',
    overallStatus: 'AVAILABLE',
    oNegativeUnits: 8,
    acceptingReferrals: true,
  },
  {
    id: 'hosp-003',
    facilityId: 6,
    name: 'Mama Lucy Kibaki Hospital',
    shortName: 'Mama Lucy',
    tier: 'County',
    distance: '11.4 km',
    icuAvailable: 2,
    icuTotal: 10,
    hduAvailable: 3,
    hduTotal: 10,
    theatreStatus: 'READY',
    theatreTeams: 1,
    emergencySpecialists: 2,
    readinessScore: 54,
    lastUpdated: '4 min ago',
    overallStatus: 'LIMITED',
    oNegativeUnits: 1,
    acceptingReferrals: true,
  },
  {
    id: 'hosp-004',
    facilityId: 4,
    name: 'Kiambu County Referral Hospital',
    shortName: 'Kiambu Level 5',
    tier: 'County',
    distance: '14.2 km',
    icuAvailable: 5,
    icuTotal: 8,
    hduAvailable: 6,
    hduTotal: 8,
    theatreStatus: 'READY',
    theatreTeams: 3,
    emergencySpecialists: 4,
    readinessScore: 91,
    lastUpdated: '3 min ago',
    overallStatus: 'AVAILABLE',
    oNegativeUnits: 6,
    acceptingReferrals: true,
  },
  {
    id: 'hosp-005',
    facilityId: 5,
    name: 'Mbagathi County Hospital',
    shortName: 'Mbagathi',
    tier: 'County',
    distance: '9.1 km',
    icuAvailable: 1,
    icuTotal: 6,
    hduAvailable: 2,
    hduTotal: 6,
    theatreStatus: 'READY',
    theatreTeams: 1,
    emergencySpecialists: 2,
    readinessScore: 62,
    lastUpdated: '6 min ago',
    overallStatus: 'LIMITED',
    oNegativeUnits: 2,
    acceptingReferrals: true,
  },
];

export default function CapacityBentoGrid() {
  const currentUser = useCurrentUser();
  const [hospitals, setHospitals] = useState<Hospital[]>(defaultHospitals);
  const [dispatchModal, setDispatchModal] = useState<Hospital | null>(null);
  const [dispatching, setDispatching] = useState(false);
  const [patientName, setPatientName] = useState('Wanjiku Muthoni');
  const [referralReason, setReferralReason] = useState('preeclampsia');

  const handleAdjustBed = (hospitalId: string, delta: number) => {
    setHospitals((prev) =>
      prev.map((h) => {
        if (h.id === hospitalId) {
          const newAvail = Math.max(0, Math.min(h.icuTotal, h.icuAvailable + delta));
          const isFull = newAvail === 0;
          const isLimited = newAvail <= 2;
          return {
            ...h,
            icuAvailable: newAvail,
            overallStatus: isFull ? 'FULL' : isLimited ? 'LIMITED' : 'AVAILABLE',
            acceptingReferrals: !isFull,
            readinessScore: isFull ? 12 : Math.min(95, 40 + newAvail * 10 + h.oNegativeUnits * 3),
          };
        }
        return h;
      })
    );
    toast.success('ICU bed count updated');
  };

  const fetchLiveGrid = async () => {
    try {
      const res = await fetch('/api/hospitals/capacity?referringClinicId=1');
      if (res.ok) {
        const data = await res.json();
        if (data.capacities?.length) {
          const mapped: Hospital[] = data.capacities.map((c: any) => {
            const isFull = c.icuBedsAvailable === 0;
            const isLimited = c.icuBedsAvailable <= 2;
            const oNeg = c.bloodStock?.['O-'] || 0;
            const readiness = isFull ? 12 : Math.min(95, 40 + c.icuBedsAvailable * 10 + oNeg * 3);

            return {
              id: `hosp-${c.facilityId}`,
              facilityId: c.facilityId,
              name: c.facilityName,
              shortName: c.facilityName.split(' ')[0],
              tier: c.facilityTier?.includes('NATIONAL') ? 'National' : 'County',
              distance: `${c.distanceKm || 5} km`,
              icuAvailable: c.icuBedsAvailable,
              icuTotal: c.icuBedsTotal,
              hduAvailable: c.hduBedsAvailable,
              hduTotal: c.hduBedsTotal,
              theatreStatus: c.theatreReadinessStatus === 'READY' ? 'READY' : 'OCCUPIED',
              theatreTeams: c.operatingTheatresAvailable,
              emergencySpecialists: c.obstetricianOnDuty ? 3 : 0,
              readinessScore: readiness,
              lastUpdated: 'Just now',
              overallStatus: isFull ? 'FULL' : isLimited ? 'LIMITED' : 'AVAILABLE',
              oNegativeUnits: oNeg,
              acceptingReferrals: !isFull,
              syncMode: c.syncMode,
            };
          });
          setHospitals(mapped);
        }
      }
    } catch (e) {
      console.warn('Using local capacity state', e);
    }
  };

  useEffect(() => {
    fetchLiveGrid();
  }, []);

  const handleDispatch = async () => {
    if (!dispatchModal) return;
    setDispatching(true);

    try {
      const res = await fetch('/api/referrals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patientId: 1,
          referringFacilityId: 1,
          receivingFacilityId: dispatchModal.facilityId,
          clinicalIndication: referralReason.toUpperCase(),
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

      toast.success(`Referral sent to ${dispatchModal.name}`);
      fetchLiveGrid();
    } catch {
      setDispatching(false);
      toast.error('Failed to send referral');
    }
  };

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {hospitals.map((h) => {
          const isUnavailable = !h.acceptingReferrals;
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
                    {h.oNegativeUnits === 0 ? '0' : h.oNegativeUnits}
                    <span className="text-xs font-medium text-muted-foreground"> units</span>
                  </p>
                </div>
              </div>

              {/* Quiet Footer Row: HDU + Timestamp + Single Action */}
              <div className="flex items-center justify-between gap-3 pt-4 border-t border-border">
                <span className="text-xs text-muted-foreground">
                  HDU {h.hduAvailable}/{h.hduTotal} · {h.lastUpdated}
                </span>

                {currentUser.permissions.canUpdateCapacity ? (
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-muted-foreground mr-1">ICU</span>
                    <button
                      onClick={() => handleAdjustBed(h.id, -1)}
                      disabled={h.icuAvailable <= 0}
                      className="w-7 h-7 rounded-md border border-border bg-background hover:border-navy text-xs font-bold text-foreground disabled:opacity-30 transition-colors"
                      title="Mark 1 ICU bed occupied"
                    >
                      −
                    </button>
                    <button
                      onClick={() => handleAdjustBed(h.id, 1)}
                      disabled={h.icuAvailable >= h.icuTotal}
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
              <label className="text-xs font-bold text-foreground">Patient Name</label>
              <input
                className="input-field text-sm"
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                placeholder="e.g. Wanjiku Muthoni"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground">Clinical Indication</label>
              <select
                className="input-field text-sm"
                value={referralReason}
                onChange={(e) => setReferralReason(e.target.value)}
              >
                <option value="pph">Postpartum Hemorrhage (PPH)</option>
                <option value="preeclampsia">Severe Preeclampsia</option>
                <option value="eclampsia">Eclampsia</option>
                <option value="sepsis">Maternal Sepsis</option>
                <option value="obstructed">Obstructed Labour</option>
              </select>
            </div>

            <div className="flex gap-3 pt-2">
              <button onClick={() => setDispatchModal(null)} className="btn-secondary flex-1 text-xs">
                Cancel
              </button>
              <button onClick={handleDispatch} disabled={dispatching} className="btn-primary flex-1 text-xs">
                {dispatching ? 'Sending…' : 'Send Referral'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
