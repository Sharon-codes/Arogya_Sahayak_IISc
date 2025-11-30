import React from 'react';
import { format } from 'date-fns';
import { CheckCircle, Circle, Clock, AlertTriangle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { t } from '../../utils/translations';

export function TodaysChecklist() {
  const { state, dispatch } = useApp();
  const today = format(new Date(), 'yyyy-MM-dd');
  const currentTime = new Date();

  // Get today's medications for the logged-in patient
  const todaysMedications = state.tracks
    .filter(track => track.isActive && track.patientId === state.user?.id)
    .filter(track => {
      // Respect track duration window: only include if today within [startDate, endDate]
      const start = new Date(track.startDate);
      start.setHours(0,0,0,0);
      const end = track.endDate ? new Date(track.endDate) : undefined;
      if (end) end.setHours(23,59,59,999);
      const now = new Date();
      return now.getTime() >= start.getTime() && (!end || now.getTime() <= end.getTime());
    })
    .flatMap(track =>
      track.medicines.flatMap(medicine => {
        // Respect per-medicine endDate if present
        const medEnd = medicine.endDate ? new Date(medicine.endDate) : undefined;
        if (medEnd) medEnd.setHours(23,59,59,999);
        const withinMedWindow = !medEnd || currentTime.getTime() <= medEnd.getTime();
        if (!withinMedWindow) return [] as any[];
        return medicine.timings.map(timing => ({
          trackId: track.id,
          medicineId: medicine.id,
          medicineName: medicine.name,
          dosage: medicine.dosage,
          timing,
          condition: track.condition,
          taken: state.dailyLogs.some(
            log =>
              log.date === today &&
              log.medicineId === medicine.id &&
              log.timing === timing &&
              log.taken
          ),
          // Auto mark missed after 60min past scheduled time
          missed: (() => {
            const [h, m] = timing.split(':').map(Number);
            const scheduled = new Date(currentTime);
            scheduled.setHours(h, m, 0, 0);
            const isPast = currentTime.getTime() - scheduled.getTime() > 60 * 60 * 1000;
            const hasLog = state.dailyLogs.some(log => log.date === today && log.medicineId === medicine.id && log.timing === timing);
            return isPast && !hasLog;
          })()
        }));
      })
    )
    .sort((a, b) => a.timing.localeCompare(b.timing));

  const handleToggleMedicine = (medicineId: string, timing: string, trackId: string) => {
    // Prevent early check-off: only allow marking taken if within -15min..+60min window around scheduled time
    const [h, m] = timing.split(':').map(Number);
    const scheduled = new Date();
    scheduled.setHours(h, m, 0, 0);
    const earlyThreshold = new Date(scheduled.getTime() - 15 * 60 * 1000); // 15 minutes before
    const lateThreshold = new Date(scheduled.getTime() + 60 * 60 * 1000); // 60 minutes after

    const existingLog = state.dailyLogs.find(
      log =>
        log.date === today &&
        log.medicineId === medicineId &&
        log.timing === timing
    );

    const attemptingToTake = !existingLog?.taken;
    if (attemptingToTake && currentTime < earlyThreshold) {
      alert('It is too soon to take this medicine.');
      return;
    }
    if (attemptingToTake && currentTime > lateThreshold) {
      alert('The 1-hour window to mark this dose has passed. It is marked as missed.');
      return;
    }
    dispatch({
      type: 'LOG_MEDICINE',
      payload: {
        date: today,
        medicineId,
        trackId,
        timing,
        taken: !existingLog?.taken,
        takenAt: !existingLog?.taken ? new Date() : undefined,
      },
    });
  };

  const getTimingStatus = (timing: string, taken: boolean) => {
    const [hours, minutes] = timing.split(':').map(Number);
    const scheduledTime = new Date(currentTime);
    scheduledTime.setHours(hours, minutes, 0, 0);

    if (taken) return 'taken';
    if (currentTime < scheduledTime) return 'upcoming';
    if (currentTime.getTime() - scheduledTime.getTime() > 60 * 60 * 1000) return 'overdue';
    return 'due';
  };

  if (todaysMedications.length === 0) {
    return (
      <div className="text-center py-12">
        <Clock className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">{t('noMedsTodayTitle', state.language)}</h3>
        <p className="text-gray-600">{t('noMedsTodaySubtitle', state.language)}</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {todaysMedications.map((med, index) => {
        // If missed and no log yet, automatically write a not-taken log once
        if ((med as any).missed) {
          dispatch({
            type: 'LOG_MEDICINE',
            payload: {
              date: today,
              medicineId: med.medicineId,
              trackId: med.trackId,
              timing: med.timing,
              taken: false,
            },
          });
        }

        const status = getTimingStatus(med.timing, med.taken);
        
        return (
          <div
            key={`${med.medicineId}-${med.timing}-${index}`}
            className={`flex items-center justify-between p-4 rounded-xl border-2 transition-all ${
              med.taken
                ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
                : status === 'overdue'
                ? 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
                : status === 'due'
                ? 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800'
                : 'bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600'
            }`}
          >
            <div className="flex items-center space-x-4">
              <button
                onClick={() => handleToggleMedicine(med.medicineId, med.timing, med.trackId)}
                className={`p-2 rounded-full transition-colors ${
                  med.taken
                    ? 'text-green-600 hover:text-green-700'
                    : 'text-gray-400 hover:text-gray-600 dark:text-gray-300 dark:hover:text-gray-200'
                }`}
              >
                {med.taken ? (
                  <CheckCircle className="w-6 h-6" />
                ) : (
                  <Circle className="w-6 h-6" />
                )}
              </button>
              
              <div>
                <h4 className="font-semibold text-gray-900 dark:text-white">{med.medicineName}</h4>
                <p className="text-sm text-gray-600 dark:text-gray-300">{med.dosage} • {med.condition}</p>
              </div>
            </div>

            <div className="flex items-center space-x-3">
              <div className="text-right">
                <p className="font-medium text-gray-900 dark:text-white">{med.timing}</p>
                <p className={`text-xs font-medium ${
                  status === 'taken' ? 'text-green-600' :
                  status === 'overdue' ? 'text-red-600' :
                  status === 'due' ? 'text-yellow-600' :
                  'text-gray-500 dark:text-gray-300'
                }`}>
                  {status === 'taken' ? t('statusCompleted', state.language) :
                   status === 'overdue' ? t('statusOverdue', state.language) :
                   status === 'due' ? t('statusDueNow', state.language) :
                   t('statusUpcoming', state.language)}
                </p>
              </div>
              
              {status === 'overdue' && (
                <AlertTriangle className="w-5 h-5 text-red-500" />
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
