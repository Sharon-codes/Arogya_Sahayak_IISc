import { useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { Calendar, ClipboardList, Pill, Shield, Stethoscope, AlertTriangle } from 'lucide-react';
import { format } from 'date-fns';
import { t } from '../../utils/translations';

export function CarePartnerDashboard() {
  const { state } = useApp();
  const uiLanguage = state.user?.language || state.language;
  const careUser = state.user;
  const patientId = careUser?.linkedPatientId;
  const patient = state.users.find(u => u.id === patientId && u.userType === 'patient');

  const perms = patient?.carePartnerPermissions || { appointments: false, doctorNotes: false, adherence: false, prescriptions: false };
  const doctor = patient?.assignedDoctor ? state.doctors.find(d => d.id === patient.assignedDoctor) : undefined;

  const patientTracks = useMemo(() => state.tracks.filter(t => t.patientId === patientId), [state.tracks, patientId]);
  const appointments = useMemo(() => state.appointments.filter(a => a.patientId === patientId).sort((a, b) => a.date.getTime() - b.date.getTime()), [state.appointments, patientId]);
  const todayKey = format(new Date(), 'yyyy-MM-dd');
  const todayLogs = useMemo(() => state.dailyLogs.filter(l => l.date === todayKey && patientTracks.some(t => t.id === l.trackId)), [state.dailyLogs, todayKey, patientTracks]);
  const adherencePct = useMemo(() => {
    const total = todayLogs.length;
    const taken = todayLogs.filter(l => l.taken).length;
    return total ? Math.round((taken / total) * 100) : 0;
  }, [todayLogs]);

  const alerts = useMemo(() => {
    return state.chatHistory
      .filter(ch => ch.userId === patientId && ch.isRedFlag)
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 20);
  }, [state.chatHistory, patientId]);

  if (!patient) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-6 text-center">
        <p className="text-gray-700 dark:text-gray-200">No linked patient found. Ensure a patient has granted you access.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{t('carePartnerDashboard', uiLanguage)}</h1>
            <p className="text-gray-600 dark:text-gray-300">{t('patientLabel', uiLanguage)} {patient.name} {doctor && (<span className="ml-2 text-sm">• {t('doctorLabel', uiLanguage)} Dr. {doctor.name}</span>)}</p>
          </div>
          <div className="flex items-center text-xs text-gray-600 dark:text-gray-300"><Shield className="w-4 h-4 mr-1" /> {t('accessLimited', uiLanguage)}</div>
        </div>
      </div>

      {perms.appointments && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg">
          <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex items-center gap-2"><Calendar className="w-5 h-5" /><h2 className="text-lg font-semibold text-gray-900 dark:text-white">{t('appointments', uiLanguage)}</h2></div>
          <div className="p-6 space-y-3">
            {appointments.length === 0 ? (
              <div className="text-gray-600 dark:text-gray-300">{t('noAppointments', uiLanguage)}</div>
            ) : appointments.map(a => (
              <div key={a.id} className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg flex items-center justify-between">
                <div>
                  <div className="font-medium text-gray-900 dark:text-white">{format(a.date, 'PPpp')}</div>
                  {perms.doctorNotes && a.notes && (<div className="text-sm text-gray-700 dark:text-gray-200">{t('notes', uiLanguage)}: {a.notes}</div>)}
                </div>
                {doctor && (<div className="text-sm text-gray-600 dark:text-gray-300 flex items-center"><Stethoscope className="w-4 h-4 mr-1" />Dr. {doctor.name}</div>)}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Alerts */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex items-center gap-2"><AlertTriangle className="w-5 h-5 text-red-600" /><h2 className="text-lg font-semibold text-gray-900 dark:text-white">{t('alerts', uiLanguage)}</h2></div>
        <div className="p-6 space-y-3">
          {alerts.length === 0 ? (
            <div className="text-gray-600 dark:text-gray-300">{t('noAlerts', uiLanguage)}</div>
          ) : alerts.map(a => (
            <div key={a.id} className="p-4 border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 rounded">
              <div className="text-xs text-gray-600 dark:text-gray-300 mb-1">{format(new Date(a.timestamp), 'PPpp')}</div>
              <div className="text-sm text-gray-900 dark:text-white whitespace-pre-wrap">{a.message}</div>
            </div>
          ))}
        </div>
      </div>

      {perms.adherence && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg">
          <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex items-center gap-2"><ClipboardList className="w-5 h-5" /><h2 className="text-lg font-semibold text-gray-900 dark:text-white">{t('todaysAdherence', uiLanguage)}</h2></div>
          <div className="p-6">
            <div className="text-gray-900 dark:text-white text-2xl font-semibold">{adherencePct}%</div>
            <div className="text-sm text-gray-600 dark:text-gray-300">{t('basedOnSchedule', uiLanguage)}</div>
          </div>
        </div>
      )}

      {perms.prescriptions && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg">
          <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex items-center gap-2"><Pill className="w-5 h-5" /><h2 className="text-lg font-semibold text-gray-900 dark:text-white">{t('currentPrescriptions', uiLanguage)}</h2></div>
          <div className="p-6 space-y-3">
            {patientTracks.filter(t => t.isActive).length === 0 ? (
              <div className="text-gray-600 dark:text-gray-300">{t('noActivePrescriptions', uiLanguage)}</div>
            ) : patientTracks.filter(t => t.isActive).map(t => (
              <div key={t.id} className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
                <div className="font-medium text-gray-900 dark:text-white">{t.condition}</div>
                <ul className="list-disc ml-5 mt-2 space-y-1">
                  {t.medicines.map(m => (
                    <li key={m.id} className="text-sm text-gray-700 dark:text-gray-200">{m.name} • {m.dosage} • {m.frequency}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
