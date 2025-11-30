import React from 'react';
import { Activity, Target, Clock, TrendingUp } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { format } from 'date-fns';
import { t } from '../../utils/translations';
import { calculateAdherenceForPatient } from '../../utils/adherence';

export function StatsCards() {
  const { state } = useApp();
  const today = format(new Date(), 'yyyy-MM-dd');

  const patientTracks = state.tracks.filter(track => track.patientId === state.user?.id);
  const activeTracks = patientTracks.filter(track => track.isActive).length;

  const todaysMedications = patientTracks
    .filter(track => track.isActive)
    .flatMap(track =>
      track.medicines.flatMap(medicine =>
        medicine.timings.map(timing => ({
          medicineId: medicine.id,
          timing,
        }))
      )
    );
  
  const todaysTakenLogs = state.dailyLogs.filter(log => 
    log.date === today && 
    patientTracks.some(pt => pt.id === log.trackId) &&
    log.taken
  );
  
  const todaysTaken = todaysTakenLogs.length;
  const todaysTotal = todaysMedications.length;
  const todaysCompletion = todaysTotal > 0 ? (todaysTaken / todaysTotal) * 100 : 0;

  const totalMedicines = patientTracks.reduce((acc, track) => acc + track.medicines.length, 0);

  // Show a rolling 7-day adherence instead of static track completionRate
  const overallCompletion = state.user?.id ? calculateAdherenceForPatient(state, state.user.id, 7) : 0;

  const stats = [
    {
      title: t('activeTracks', state.language),
      value: activeTracks,
      subtitle: t('currentlyPrescribed', state.language),
      icon: Activity,
      color: 'bg-blue-500',
      bgColor: 'bg-blue-50',
      darkBgColor: 'dark:bg-blue-900/20',
    },
    {
      title: t('todaysProgress', state.language),
      value: `${todaysTaken}/${todaysTotal}`,
      subtitle: `${todaysCompletion.toFixed(0)}% ${t('weekCompleted', state.language)}`,
      icon: Target,
      color: 'bg-green-500',
      bgColor: 'bg-green-50',
      darkBgColor: 'dark:bg-green-900/20',
    },
    {
      title: t('totalMedicines', state.language),
      value: totalMedicines,
      subtitle: t('tracks', state.language),
      icon: Clock,
      color: 'bg-purple-500',
      bgColor: 'bg-purple-50',
      darkBgColor: 'dark:bg-purple-900/20',
    },
    {
      title: t('overallCompletion', state.language),
      value: `${overallCompletion.toFixed(0)}%`,
      subtitle: t('avgCompliance', state.language),
      icon: TrendingUp,
      color: 'bg-orange-500',
      bgColor: 'bg-orange-50',
      darkBgColor: 'dark:bg-orange-900/20',
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
      {stats.map((stat, index) => (
        <div key={index} className={`rounded-2xl p-6 ${stat.bgColor} ${stat.darkBgColor}`}>
          <div className="flex items-center justify-between mb-4">
            <div className={`p-3 ${stat.color} rounded-xl`}>
              <stat.icon className="w-6 h-6 text-white" />
            </div>
          </div>
          <div>
            <p className="text-2xl font-bold text-gray-900 dark:text-white mb-1">{stat.value}</p>
            <p className="text-sm font-medium text-gray-700 dark:text-gray-200">{stat.title}</p>
            <p className="text-xs text-gray-600 dark:text-gray-300 mt-1">{stat.subtitle}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
