import React from 'react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isToday, isSameMonth, startOfWeek, endOfWeek } from 'date-fns';
import { useApp } from '../../context/AppContext';
import { Pill, Calendar as CalendarEventIcon } from 'lucide-react';
import { t } from '../../utils/translations';

interface MonthViewProps {
  currentDate: Date;
}

export function MonthView({ currentDate }: MonthViewProps) {
  const { state } = useApp();
  const isDoctor = state.user?.userType === 'doctor';
  const patientId = state.user?.userType === 'patient' ? state.user.id : null;

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const calendarStart = startOfWeek(monthStart);
  const calendarEnd = endOfWeek(monthEnd);
  
  const days = eachDayOfInterval({ start: calendarStart, end: calendarEnd });
  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const getTracksForDay = (date: Date) => {
    // Doctors should not see medicine tracks on the calendar
    if (isDoctor) return [] as typeof state.tracks;
    return state.tracks.filter(track => {
      if (!track.isActive || (patientId && track.patientId !== patientId)) return false;
      const trackStart = new Date(track.startDate);
      const trackEnd = track.endDate ? new Date(track.endDate) : new Date(8640000000000000);
      return date >= trackStart && date <= trackEnd;
    });
  };

  const getAppointmentsForDay = (date: Date) => {
    return state.appointments.filter(appt => {
      if (isDoctor && appt.doctorId !== state.user?.id) return false;
      if (!isDoctor && patientId && appt.patientId !== patientId) return false;
      return format(appt.date, 'yyyy-MM-dd') === format(date, 'yyyy-MM-dd');
    });
  };

  return (
    <div>
      <div className="grid grid-cols-7 gap-1 mb-4">
        {weekDays.map(day => <div key={day} className="p-3 text-center text-sm font-medium text-gray-500 dark:text-gray-300">{day}</div>)}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {days.map(day => {
          const isCurrentMonth = isSameMonth(day, currentDate);
          const tracks = getTracksForDay(day);
          const appointments = getAppointmentsForDay(day);
          const events = [...tracks, ...appointments];
          
          return (
            <div
              key={day.toISOString()}
              className={`min-h-[120px] p-2 border rounded-lg transition-colors flex flex-col ${
                isToday(day) ? 'bg-blue-50 dark:bg-blue-900/30 border-blue-200 dark:border-blue-800' : isCurrentMonth ? 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700' : 'bg-gray-50 dark:bg-gray-900 border-gray-100 dark:border-gray-800'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className={`text-sm font-medium ${isToday(day) ? 'text-blue-600 dark:text-blue-300' : isCurrentMonth ? 'text-gray-900 dark:text-white' : 'text-gray-400 dark:text-gray-500'}`}>
                  {format(day, 'd')}
                </span>
                {events.length > 0 && <span className="text-xs bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-300 px-2 py-1 rounded-full">{events.length}</span>}
              </div>
              <div className="space-y-1 overflow-y-auto flex-grow">
                {appointments.slice(0, 2).map(appt => (
                  <div key={appt.id} className="flex items-center justify-between px-2 py-1 bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300 rounded text-[11px]" title={`${appt.title} @ ${new Date(appt.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}>
                    <div className="flex items-center min-w-0">
                      <CalendarEventIcon className="w-3 h-3 mr-1 flex-shrink-0" />
                      <span className="truncate">{(appt as any).isInitial ? 'First Visit' : appt.title}</span>
                    </div>
                    <span className="ml-2 flex-shrink-0 px-1.5 py-0.5 bg-white/70 dark:bg-black/20 rounded text-[10px]">
                      {new Date(appt.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                ))}
                {tracks.slice(0, 2).map(track => (
                  <div key={track.id} className="flex items-center px-2 py-1 bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-300 rounded text-[11px]" title={track.condition}>
                    <Pill className="w-3 h-3 mr-1 flex-shrink-0" />
                    <span className="truncate">{track.condition}</span>
                  </div>
                ))}
                {events.length > 4 && <div className="text-[10px] text-gray-500 dark:text-gray-400 mt-1">+{events.length - 4} {t('calendarMore', state.language)}</div>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
