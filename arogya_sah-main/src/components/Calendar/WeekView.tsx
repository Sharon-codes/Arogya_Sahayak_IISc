import { format, startOfWeek, endOfWeek, eachDayOfInterval, isToday } from 'date-fns';
import { useApp } from '../../context/AppContext';
import { Clock, Calendar as CalendarEventIcon } from 'lucide-react';
import { t } from '../../utils/translations';

interface WeekViewProps {
  currentDate: Date;
}

export function WeekView({ currentDate }: WeekViewProps) {
  const { state } = useApp();
  const uiLanguage = state.user?.language || state.language;
  const isDoctor = state.user?.userType === 'doctor';

  const weekStart = startOfWeek(currentDate);
  const weekEnd = endOfWeek(currentDate);
  const days = eachDayOfInterval({ start: weekStart, end: weekEnd });

  const getMedicationsForDay = (date: Date) => {
    if (isDoctor) return [] as any[];
    const dateStr = format(date, 'yyyy-MM-dd');
    return state.tracks
      .filter(track => {
        if (!track.isActive) return false;
        if (track.patientId !== state.user?.id) return false;
        // Respect doctor-defined duration window for each track
        const start = new Date(track.startDate);
        start.setHours(0,0,0,0);
        const end = track.endDate ? new Date(track.endDate) : undefined;
        if (end) end.setHours(23,59,59,999);
        const when = new Date(date);
        return when.getTime() >= start.getTime() && (!end || when.getTime() <= end.getTime());
      })
      .flatMap(track =>
        track.medicines.flatMap(medicine => {
          // If medicine has a specific endDate, ensure day is within medicine window too
          const medEnd = medicine.endDate ? new Date(medicine.endDate) : undefined;
          if (medEnd) medEnd.setHours(23,59,59,999);
          const withinMedWindow = !medEnd || new Date(date).getTime() <= medEnd.getTime();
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
                log.date === dateStr &&
                log.medicineId === medicine.id &&
                log.timing === timing &&
                log.taken
            ),
          }));
        })
      )
      .sort((a, b) => a.timing.localeCompare(b.timing));
  };

  const getAppointmentsForDay = (date: Date) => {
    return state.appointments
      .filter(a => {
        if (isDoctor) return a.doctorId === state.user?.id && format(a.date, 'yyyy-MM-dd') === format(date, 'yyyy-MM-dd');
        return format(a.date, 'yyyy-MM-dd') === format(date, 'yyyy-MM-dd') && a.patientId === state.user?.id;
      })
      .sort((a, b) => a.date.getTime() - b.date.getTime());
  };

  return (
    <div className="space-y-6">
      {days.map(day => {
        const medications = getMedicationsForDay(day);
        const appointments = getAppointmentsForDay(day);
        const completedCount = medications.filter(med => med.taken).length;
        
        return (
          <div
            key={day.toISOString()}
            className={`p-6 rounded-xl border-2 ${
              isToday(day)
                ? 'bg-blue-50 dark:bg-blue-900/30 border-blue-200 dark:border-blue-800'
                : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700'
            }`}
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className={`text-lg font-semibold ${
                  isToday(day) ? 'text-blue-900 dark:text-blue-200' : 'text-gray-900 dark:text-white'
                }`}>
                  {format(day, 'EEEE, MMM d')}
                </h3>
                {medications.length > 0 && (
                  <p className="text-sm text-gray-600 dark:text-gray-300">
                    {completedCount}/{medications.length} {t('weekCompleted', uiLanguage)}
                  </p>
                )}
              </div>
              
              {medications.length > 0 && (
                <div className={`px-3 py-1 rounded-full text-sm font-medium ${
                  completedCount === medications.length
                    ? 'bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-300'
                    : completedCount > 0
                    ? 'bg-yellow-100 dark:bg-yellow-900/40 text-yellow-700 dark:text-yellow-300'
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                }`}>
                  {Math.round((completedCount / medications.length) * 100)}%
                </div>
              )}
            </div>

            {isDoctor ? (
              <div className="space-y-2">
                {appointments.length === 0 ? (
                  <div className="text-center py-4 text-gray-500 dark:text-gray-400">
                    <Clock className="w-8 h-8 mx-auto mb-2 text-gray-300 dark:text-gray-600" />
                    <p>No appointments</p>
                  </div>
                ) : (
                  appointments.map(appt => (
                    <div key={appt.id} className="p-3 rounded-lg border bg-purple-50 dark:bg-purple-900/20 border-purple-200 dark:border-purple-800">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center min-w-0 text-purple-800 dark:text-purple-200">
                          <CalendarEventIcon className="w-4 h-4 mr-2" />
                          <span className="truncate">{(appt as any).isInitial ? 'First Visit' : appt.title}</span>
                        </div>
                        <span className="text-xs text-purple-800 dark:text-purple-200">{format(appt.date, 'p')}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            ) : (
              medications.length === 0 ? (
                <div className="text-center py-4 text-gray-500 dark:text-gray-400">
                  <Clock className="w-8 h-8 mx-auto mb-2 text-gray-300 dark:text-gray-600" />
                  <p>{t('weekNoMeds', uiLanguage)}</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {medications.map((med, index) => (
                    <div
                      key={`${med.medicineId}-${med.timing}-${index}`}
                      className={`p-3 rounded-lg border ${
                        med.taken
                          ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
                          : 'bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-medium text-sm text-gray-900 dark:text-white">
                          {med.medicineName}
                        </span>
                        <span className="text-xs text-gray-600 dark:text-gray-300">{med.timing}</span>
                      </div>
                      <p className="text-xs text-gray-600 dark:text-gray-300">{med.dosage}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">{med.condition}</p>
                    </div>
                  ))}
                </div>
              )
            )}
          </div>
        );
      })}
    </div>
  );
}
