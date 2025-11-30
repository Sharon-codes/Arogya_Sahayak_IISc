import React from 'react';
import { format } from 'date-fns';
import { TodaysChecklist } from '../Dashboard/TodaysChecklist';
import { useApp } from '../../context/AppContext';
import { t } from '../../utils/translations';
import { Calendar as CalendarEventIcon } from 'lucide-react';

interface DayViewProps {
  currentDate: Date;
}

export function DayView({ currentDate }: DayViewProps) {
  const isToday = format(currentDate, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd');
  const { state } = useApp();
  const isDoctor = state.user?.userType === 'doctor';
  const itemsForDay = state.appointments
    .filter(a => {
      if (isDoctor) return a.doctorId === state.user?.id && format(a.date, 'yyyy-MM-dd') === format(currentDate, 'yyyy-MM-dd');
      return a.patientId === state.user?.id && format(a.date, 'yyyy-MM-dd') === format(currentDate, 'yyyy-MM-dd');
    })
    .sort((a, b) => a.date.getTime() - b.date.getTime());

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-gray-900">
          {format(currentDate, 'EEEE, MMMM do, yyyy')}
        </h2>
        {isToday && (
          <p className="text-blue-600 font-medium mt-1">{t('calendarToday', state.language)}</p>
        )}
      </div>

      {isDoctor ? (
        <div className="bg-gray-50 rounded-xl p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Appointments</h3>
          {itemsForDay.length === 0 ? (
            <div className="text-gray-600">No appointments</div>
          ) : (
            <div className="space-y-2">
              {itemsForDay.map(a => (
                <div key={a.id} className="flex items-center justify-between p-3 rounded-lg border bg-purple-50 border-purple-200">
                  <div className="flex items-center min-w-0 text-purple-800">
                    <CalendarEventIcon className="w-4 h-4 mr-2" />
                    <span className="truncate">{(a as any).isInitial ? 'First Visit' : a.title}</span>
                  </div>
                  <span className="text-xs text-purple-800">{format(a.date, 'p')}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="bg-gray-50 rounded-xl p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            {isToday ? t('todaysMedicationsHeader', state.language) : t('medications', state.language)}
          </h3>
          <TodaysChecklist />
        </div>
      )}
    </div>
  );
}
