
import { Users, Activity, AlertTriangle, TrendingUp, Bell } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { format } from 'date-fns';
import { t, formatSymptoms } from '../../utils/translations';
import { calculateDoctorAvgAdherence } from '../../utils/adherence';
import { Link } from 'react-router-dom';

export function DoctorDashboard() {
  const { state } = useApp();
  const uiLanguage = state.user?.language || state.language;

  const doctor = state.doctors.find(d => d.id === state.user?.id);
  const patientIds = doctor?.patients || [];

  const recentRedFlags = state.dailyCheckIns
    .filter(checkIn => patientIds.includes(checkIn.userId) && checkIn.redFlags.length > 0)
    .slice(-5).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  const recentChatRedFlags = state.chatHistory
    .filter(chat => patientIds.includes(chat.userId) && chat.isRedFlag)
    .slice(-5).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  const patientTracks = state.tracks.filter(t => patientIds.includes(t.patientId));
  // Use 7-day rolling adherence instead of static completionRate
  const avgCompliance = calculateDoctorAvgAdherence(state, state.user!.id, 7);

  const stats = [
    { title: t('totalPatients', uiLanguage), value: patientIds.length, subtitle: t('underYourCare', uiLanguage), icon: Users, color: 'text-brand-dark', bgColor: 'bg-brand-light/30' },
    { title: t('activePrescriptions', uiLanguage), value: state.tracks.filter(t => t.isActive && patientIds.includes(t.patientId)).length, subtitle: t('currentlyPrescribed', uiLanguage), icon: Activity, color: 'text-green-600', bgColor: 'bg-green-500/10' },
    { title: t('recentAlerts', uiLanguage), value: recentRedFlags.length + recentChatRedFlags.length, subtitle: t('last24h', uiLanguage), icon: AlertTriangle, color: 'text-red-600', bgColor: 'bg-red-500/10' },
    { title: t('avgCompliance', uiLanguage), value: patientTracks.length > 0 ? `${avgCompliance.toFixed(0)}%` : 'N/A', subtitle: t('patientAdherence', uiLanguage), icon: TrendingUp, color: 'text-purple-600', bgColor: 'bg-purple-500/10' },
  ];

  const localeTag = ((): string => {
    switch (uiLanguage) {
      case 'hi': return 'hi-IN';
      case 'bn': return 'bn-BD';
      case 'ta': return 'ta-IN';
      case 'mr': return 'mr-IN';
      case 'te': return 'te-IN';
      case 'kn': return 'kn-IN';
      case 'ml': return 'ml-IN';
      case 'gu': return 'gu-IN';
      case 'ur': return 'ur-IN';
      case 'ja': return 'ja-JP';
      default: return 'en-US';
    }
  })();

  return (
    <div className="space-y-8">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">{t('welcomeBack', uiLanguage)}, Dr. {state.user?.name}!</h1>
        <p className="text-lg text-gray-600 dark:text-gray-300 mt-2">{t('doctorDashboard', uiLanguage)} - {new Date().toLocaleDateString(localeTag, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => (
          <div key={index} className={`${stat.bgColor} rounded-2xl p-6`}>
            <div className="flex items-center justify-between mb-4"><div className={`p-3 rounded-xl`}><stat.icon className={`w-6 h-6 ${stat.color}`} /></div></div>
            <div><p className="text-2xl font-bold text-gray-900 dark:text-white mb-1">{stat.value}</p><p className="text-sm font-medium text-gray-700 dark:text-gray-300">{stat.title}</p><p className="text-xs text-gray-600 dark:text-gray-400 mt-1">{stat.subtitle}</p></div>
          </div>
        ))}
      </div>

      {(recentRedFlags.length > 0 || recentChatRedFlags.length > 0) && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg">
          <div className="p-6 border-b border-gray-200 dark:border-gray-700"><div className="flex items-center space-x-3"><div className="p-2 bg-red-100 dark:bg-red-900 rounded-lg"><Bell className="w-6 h-6 text-red-600 dark:text-red-400" /></div><div><h2 className="text-xl font-semibold text-gray-900 dark:text-white">{t('recentHealthAlerts', uiLanguage)}</h2><p className="text-gray-600 dark:text-gray-300">{t('patientRedFlags', uiLanguage)}</p></div></div></div>
          <div className="p-6 space-y-4">
            {recentRedFlags.map(checkIn => (<div key={checkIn.id} className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg"><div className="flex items-start justify-between"><div><h4 className="font-medium text-red-900 dark:text-red-100">{t('dailyCheckinAlert', uiLanguage)}</h4><p className="text-red-700 dark:text-red-300 text-sm mt-1">{t('redFlags', uiLanguage)}: {checkIn.redFlags.join(', ')}</p><p className="text-red-600 dark:text-red-400 text-sm">{t('mood', uiLanguage)}: {checkIn.mood}/10 | {t('symptoms', uiLanguage)}: {formatSymptoms(checkIn.symptoms, uiLanguage)}</p></div><span className="text-xs text-red-600 dark:text-red-400">{format(new Date(checkIn.timestamp), 'MMM d, HH:mm')}</span></div></div>))}
            {recentChatRedFlags.map(chat => (<div key={chat.id} className="p-4 bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-lg"><div className="flex items-start justify-between"><div><h4 className="font-medium text-orange-900 dark:text-orange-100">{t('aiChatAlert', uiLanguage)}</h4><p className="text-orange-700 dark:text-orange-300 text-sm mt-1">{t('patientMessage', uiLanguage)}: "{chat.message}"</p></div><span className="text-xs text-orange-600 dark:text-orange-400">{format(new Date(chat.timestamp), 'MMM d, HH:mm')}</span></div></div>))}
          </div>
        </div>
      )}

      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">{t('todaysSchedule', uiLanguage)}</h2>
            <Link to="/doctor/add-appointment" className="text-blue-600">+ {t('add', uiLanguage)}</Link>
          </div>
        </div>
        <div className="p-6 space-y-3">
          {(() => {
            const now = new Date();
            const todayKey = now.toISOString().slice(0, 10);
            const todays = state.appointments
              .filter(a => a.doctorId === state.user!.id && new Date(a.date).toISOString().slice(0, 10) === todayKey)
              .filter(a => !(a as any).isInitial)
              .filter(a => new Date(a.date).getTime() >= now.getTime())
              .sort((a, b) => a.date.getTime() - b.date.getTime());
            if (todays.length === 0) return <div className="text-gray-600 dark:text-gray-300">{t('noAppointmentsToday', uiLanguage)}</div>;
            return todays.map(a => {
              const patient = state.users.find(u => u.id === a.patientId);
              return (
                <Link key={a.id} to={`/doctor/visit/${a.id}`} className="flex items-center justify-between p-3 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700">
                  <div>
                    <div className="font-medium text-gray-900 dark:text-white">{patient?.name || a.patientId}</div>
                    <div className="text-sm text-gray-600 dark:text-gray-300">{a.title}</div>
                  </div>
                  <div className="text-sm text-gray-700 dark:text-gray-200">{format(new Date(a.date), 'p')}</div>
                </Link>
              );
            });
          })()}
        </div>
      </div>
    </div>
  );
}
