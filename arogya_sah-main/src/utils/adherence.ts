import { format, addDays } from 'date-fns';
import { AppState } from '../types';

/**
 * Calculate adherence over the last `windowDays` days for a given patient, in percentage [0..100].
 * A dose is defined as one medicine timing on a day when the track is active.
 * A dose counts as taken if there's a log for that day/medicine/timing with taken=true.
 */
export function calculateAdherenceForPatient(state: AppState, patientId: string, windowDays: number = 7): number {
  if (!patientId) return 0;

  const now = new Date();
  let totalDoses = 0;
  let takenDoses = 0;

  const patientTracks = state.tracks.filter(t => t.patientId === patientId);

  for (let i = windowDays - 1; i >= 0; i--) {
    const day = addDays(now, -i);
    const dayKey = format(day, 'yyyy-MM-dd');
    const dayStart = new Date(day);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(day);
    dayEnd.setHours(23, 59, 59, 999);

    for (const track of patientTracks) {
      // Track is considered active on that day if startDate <= dayEnd and (no endDate or endDate >= dayStart)
      const startsBeforeOrOn = new Date(track.startDate).getTime() <= dayEnd.getTime();
      const endsAfterOrOn = !track.endDate || new Date(track.endDate).getTime() >= dayStart.getTime();
      const activeThatDay = track.isActive && startsBeforeOrOn && endsAfterOrOn;
      if (!activeThatDay) continue;

      for (const med of track.medicines) {
        for (const timing of med.timings) {
          totalDoses += 1;
          const taken = state.dailyLogs.some(l => l.date === dayKey && l.medicineId === med.id && l.timing === timing && l.taken);
          if (taken) takenDoses += 1;
        }
      }
    }
  }

  return totalDoses > 0 ? (takenDoses / totalDoses) * 100 : 0;
}

/** Average adherence of all patients of a doctor over the last `windowDays` days. */
export function calculateDoctorAvgAdherence(state: AppState, doctorId: string, windowDays: number = 7): number {
  const doctor = state.doctors.find(d => d.id === doctorId);
  if (!doctor || doctor.patients.length === 0) return 0;
  const patientPcts = doctor.patients.map(pid => calculateAdherenceForPatient(state, pid, windowDays));
  const sum = patientPcts.reduce((a, b) => a + b, 0);
  return sum / patientPcts.length;
}


