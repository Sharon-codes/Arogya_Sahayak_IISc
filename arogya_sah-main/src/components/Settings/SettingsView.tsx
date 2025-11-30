import React, { useMemo, useState } from 'react';
import { Settings, Globe, Bell, Moon, Sun, User, Stethoscope, Activity, AlertTriangle, Users, CheckSquare, Download } from 'lucide-react';
import jsPDF from 'jspdf';
import { parsePhoneNumberFromString } from 'libphonenumber-js';
import { useApp } from '../../context/AppContext';
import { t, formatSymptoms } from '../../utils/translations';
import { format } from 'date-fns';

export function SettingsView() {
  const { state, dispatch } = useApp();
  const [selectedLanguage, setSelectedLanguage] = useState(state.user?.language || state.language);
  const [trendMetric, setTrendMetric] = useState<'mood' | 'adherence'>('mood');

  const [doctorProfile, setDoctorProfile] = useState(() => {
    if (state.user?.userType === 'doctor') {
      const doc = state.doctors.find(d => d.id === state.user!.id);
      return { name: state.user!.name, email: doc?.email || '', phone: doc?.phone || '', specialization: doc?.specialization || '' };
    }
    return { name: '', email: '', phone: '', specialization: '' };
  });
  const [doctorPwd, setDoctorPwd] = useState({ current: '', next: '', confirm: '' });
  const [doctorPwdError, setDoctorPwdError] = useState('');
  // SOS UI removed; SOS is available from Dashboard only
  const uiLanguage = state.user?.language || state.language;

  const assignedDoctor = state.user?.assignedDoctor
    ? state.doctors.find(d => d.id === state.user!.assignedDoctor)
    : null;

  // Derived health summary for patient
  const todayStr = format(new Date(), 'yyyy-MM-dd');
  const patientId = state.user?.id || '';
  const patientTracks = useMemo(() => state.tracks.filter(t => t.patientId === patientId), [state.tracks, patientId]);
  const todaysCheckins = useMemo(() => state.dailyCheckIns.filter(c => c.userId === patientId && c.date === todayStr), [state.dailyCheckIns, patientId, todayStr]);
  const todayMood = todaysCheckins.length ? todaysCheckins[todaysCheckins.length - 1].mood : undefined;
  const todaySymptoms = todaysCheckins.length ? todaysCheckins[todaysCheckins.length - 1].symptoms : [];
  const patientTrackIds = useMemo(() => new Set(patientTracks.map(t => t.id)), [patientTracks]);
  const todaysLogs = useMemo(() => state.dailyLogs.filter(l => l.date === todayStr && patientTrackIds.has(l.trackId)), [state.dailyLogs, todayStr, patientTrackIds]);
  const medsTaken = todaysLogs.filter(l => l.taken).length;
  const medsTotal = todaysLogs.length;
  const recentFlaggedChats = useMemo(() => {
    const since = Date.now() - 24 * 60 * 60 * 1000;
    return state.chatHistory.filter(ch => ch.userId === patientId && ch.isRedFlag && new Date(ch.timestamp).getTime() >= since);
  }, [state.chatHistory, patientId]);

  const patientAppointments = useMemo(() => state.appointments
    .filter(a => a.patientId === patientId)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()), [state.appointments, patientId]);

  const getDoctorName = (id?: string) => state.doctors.find(d => d.id === id)?.name || 'Doctor';
  const getTracksAt = (at: Date) => patientTracks.filter(t => new Date(t.startDate).getTime() <= at.getTime() && (!t.endDate || new Date(t.endDate).getTime() >= at.getTime()));

  // Weekly mood trend (last 7 days, including today)
  const last7Days = useMemo(() => {
    const days: { key: string; label: string; date: Date }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      days.push({ key: format(d, 'yyyy-MM-dd'), label: format(d, 'EEE'), date: d });
    }
    return days;
  }, []);
  const weeklyMood = useMemo(() => last7Days.map(day => {
    const entries = state.dailyCheckIns.filter(c => c.userId === patientId && c.date === day.key);
    const mood = entries.length ? entries[entries.length - 1].mood : 0;
    return { ...day, mood };
  }), [state.dailyCheckIns, patientId, last7Days]);

  const weeklyAdherence = useMemo(() => last7Days.map(day => {
    const logs = state.dailyLogs.filter(l => l.date === day.key && patientTrackIds.has(l.trackId));
    const total = logs.length;
    const taken = logs.filter(l => l.taken).length;
    const pct = total > 0 ? Math.round((taken / total) * 100) : 0;
    return { ...day, pct, taken, total };
  }), [state.dailyLogs, last7Days, patientTrackIds]);

  const handleLanguageChange = (language: string) => {
    setSelectedLanguage(language);
    if (state.user) {
      const updatedUser = { ...state.user, language };
      dispatch({ type: 'UPDATE_USER', payload: updatedUser });
    }
    dispatch({ type: 'SET_LANGUAGE', payload: language });
  };

  const saveDoctorProfile = () => {
    if (state.user?.userType !== 'doctor') return;
    const doc = state.doctors.find(d => d.id === state.user!.id);
    if (!doc) return;
    const updated = { ...doc, name: doctorProfile.name || doc.name, email: doctorProfile.email || doc.email, phone: doctorProfile.phone, specialization: doctorProfile.specialization };
    dispatch({ type: 'UPDATE_DOCTOR', payload: updated });
    const updatedSession = { ...state.user, name: updated.name, email: updated.email, language: selectedLanguage };
    dispatch({ type: 'UPDATE_USER', payload: updatedSession });
    alert('Profile saved.');
  };

  const changeDoctorPassword = (e: React.FormEvent) => {
    e.preventDefault();
    setDoctorPwdError('');
    if (state.user?.userType !== 'doctor') return;
    const doc = state.doctors.find(d => d.id === state.user!.id);
    if (!doc) return;
    if (doc.password && doctorPwd.current !== doc.password) {
      setDoctorPwdError('Current password is incorrect.');
      return;
    }
    if (doctorPwd.next.length < 6) {
      setDoctorPwdError('New password must be at least 6 characters.');
      return;
    }
    if (doctorPwd.next !== doctorPwd.confirm) {
      setDoctorPwdError('Passwords do not match.');
      return;
    }
    dispatch({ type: 'UPDATE_DOCTOR', payload: { ...doc, password: doctorPwd.next } });
    setDoctorPwd({ current: '', next: '', confirm: '' });
    alert('Password updated.');
  };





  const drawHeader = (doc: jsPDF, doctorName: string, doctorEmail: string, patientName: string, patientId: string, careName?: string, carePhone?: string) => {
    doc.setFillColor(240, 240, 240);
    doc.rect(10, 10, 190, 14, 'F');
    doc.setFontSize(14);
    doc.text('Arogya Sahayak - Patient Report', 14, 19);
    doc.setFontSize(10);
    doc.text(`Doctor: ${doctorName || 'N/A'} (${doctorEmail || 'N/A'})`, 14, 26);
    doc.text(`Patient: ${patientName} (${patientId})`, 120, 26);
    doc.text(`Care Partner: ${careName || 'N/A'} • ${carePhone || 'N/A'}`, 14, 32);
    doc.setLineWidth(0.5);
    doc.line(10, 34, 200, 34);
  };

  const downloadReport = () => {
    if (!state.user) return;
    const doc = new jsPDF();
    const patient = state.user;
    const doctor = state.doctors.find(d => d.id === patient.assignedDoctor);
    drawHeader(doc, doctor?.name || '', doctor?.email || '', patient.name, patient.id, patient.carePartnerName, patient.carePartnerPhone);

    // Doctor Visits
    doc.setFontSize(14);
    doc.text('Doctor Visits & Notes', 10, 46);
    doc.setFontSize(11);
    let y = 54;
    const appts = state.appointments
      .filter(a => a.patientId === patient.id)
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    if (appts.length === 0) {
      doc.text('No visits recorded.', 10, y);
      y += 8;
    } else {
      appts.forEach(a => {
        const when = new Date(a.date).toLocaleString();
        doc.text(`• ${when} - ${doctor?.name || 'Doctor'}: ${a.title}`, 10, y);
        y += 6;
        if (a.notes) { doc.text(`  Notes: ${a.notes}`, 12, y); y += 6; }
        if (y > 276) { doc.addPage(); drawHeader(doc, doctor?.name || '', doctor?.email || '', patient.name, patient.id, patient.carePartnerName, patient.carePartnerPhone); y = 46; doc.setFontSize(11); }
      });
    }

    // Medicines page
    doc.addPage();
    drawHeader(doc, doctor?.name || '', doctor?.email || '', patient.name, patient.id, patient.carePartnerName, patient.carePartnerPhone);
    doc.setFontSize(14);
    doc.text('Medications', 10, 46);
    doc.setFontSize(11);
    y = 54;
    const patientTracks = state.tracks.filter(t => t.patientId === patient.id);
    patientTracks.forEach(track => {
      doc.text(`${track.condition}`, 10, y);
      y += 6;
      track.medicines.forEach(m => {
        doc.text(`- ${m.name} ${m.dosage} • ${m.frequency} • [${m.timings.join(', ')}]`, 12, y);
        y += 6;
        if (y > 276) { doc.addPage(); drawHeader(doc, doctor?.name || '', doctor?.email || '', patient.name, patient.id, patient.carePartnerName, patient.carePartnerPhone); y = 46; doc.setFontSize(11); }
      });
      y += 2;
    });

    doc.save(`report_${patient.id}.pdf`);
  };

  const downloadMedicationsOnly = () => {
    if (!state.user) return;
    const patient = state.user;
    const doctor = state.doctors.find(d => d.id === patient.assignedDoctor);
    const doc = new jsPDF();
    drawHeader(doc, doctor?.name || '', doctor?.email || '', patient.name, patient.id, patient.carePartnerName, patient.carePartnerPhone);

    doc.setFontSize(14);
    doc.text('Medications', 10, 46);
    doc.setFontSize(11);
    let y = 54;
    const patientTracks = state.tracks.filter(t => t.patientId === patient.id);
    patientTracks.forEach(track => {
      doc.text(`${track.condition}`, 10, y);
      y += 6;
      track.medicines.forEach(m => {
        doc.text(`- ${m.name} ${m.dosage} • ${m.frequency} • [${m.timings.join(', ')}]`, 12, y);
        y += 6;
        if (y > 276) { doc.addPage(); drawHeader(doc, doctor?.name || '', doctor?.email || '', patient.name, patient.id, patient.carePartnerName, patient.carePartnerPhone); y = 46; doc.setFontSize(11); }
      });
      y += 2;
    });

    doc.save(`medications_${patient.id}.pdf`);
  };


  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700"><div className="flex items-center space-x-3"><div className="p-2 bg-gray-100 dark:bg-gray-700 rounded-lg"><Settings className="w-6 h-6 text-gray-600 dark:text-gray-300" /></div><div><h1 className="text-2xl font-bold text-gray-900 dark:text-white">{t('settings', state.language)}</h1><p className="text-gray-600 dark:text-gray-300">{t('managePreferences', state.language)}</p></div></div></div>
        <div className="p-6 space-y-8">
          {state.user?.userType === 'patient' && (
            <div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center"><Activity className="w-5 h-5 mr-2" />{t('myHealthSummary', uiLanguage)}</h2>
              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <div className="text-sm text-gray-600 dark:text-gray-300">{t('mood', uiLanguage)}</div>
                  <div className="text-xl font-semibold text-gray-900 dark:text-white">{todayMood !== undefined ? `${todayMood}/10` : t('na', uiLanguage)}</div>
                  <div className="text-sm text-gray-600 dark:text-gray-300">{t('symptoms', uiLanguage)}: {todaySymptoms.length ? formatSymptoms(todaySymptoms, uiLanguage) : t('none', uiLanguage)}</div>
                </div>
                <div className="space-y-1">
                  <div className="text-sm text-gray-600 dark:text-gray-300">{t('medicationTaken', uiLanguage)}</div>
                  <div className="text-xl font-semibold text-gray-900 dark:text-white">{medsTotal > 0 ? `${medsTaken}/${medsTotal}` : 'No meds scheduled today'}</div>
                </div>
                <div className="space-y-1">
                  <div className="text-sm text-gray-600 dark:text-gray-300">{t('aiRedFlags24h', uiLanguage)}</div>
                  <div className="text-xl font-semibold text-gray-900 dark:text-white flex items-center"><AlertTriangle className="w-5 h-5 mr-2 text-red-500" />{recentFlaggedChats.length}</div>
                </div>
              </div>

              {/* Weekly trend */}
              <div className="mt-4 bg-white dark:bg-gray-800 rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="text-sm font-medium text-gray-700 dark:text-gray-300">{t('weeklyTrend', uiLanguage)}</div>
                  <div className="flex items-center space-x-2 text-xs">
                    <button onClick={() => setTrendMetric('mood')} className={`px-2 py-1 rounded ${trendMetric === 'mood' ? 'bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-white' : 'text-gray-600 dark:text-gray-300'}`}>{t('mood', uiLanguage)}</button>
                    <button onClick={() => setTrendMetric('adherence')} className={`px-2 py-1 rounded ${trendMetric === 'adherence' ? 'bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-white' : 'text-gray-600 dark:text-gray-300'}`}>{t('adherence', uiLanguage)}</button>
                  </div>
                </div>
                {trendMetric === 'mood' ? (
                  <>
                    <div className="flex items-center justify-between mb-1">
                      <div className="text-xs text-gray-500 dark:text-gray-400">0 to 10</div>
                    </div>
                    <div className="grid grid-cols-7 gap-2">
                      {weeklyMood.map(d => {
                        const h = Math.max(4, Math.round((d.mood / 10) * 64));
                        const tone = d.mood >= 7 ? 'bg-green-500' : d.mood >= 4 ? 'bg-yellow-500' : 'bg-red-500';
                        return (
                          <div key={d.key} className="flex flex-col items-center">
                            <div className="h-20 w-3 flex items-end">
                              <div className={`${tone} w-full rounded`} style={{ height: `${h}px` }} title={`${d.label}: ${d.mood || 0}/10`}></div>
                            </div>
                            <div className="mt-1 text-xs text-gray-600 dark:text-gray-300">{d.label}</div>
                          </div>
                        );
                      })}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex items-center justify-between mb-1">
                      <div className="text-xs text-gray-500 dark:text-gray-400">0% to 100%</div>
                    </div>
                    <div className="grid grid-cols-7 gap-2">
                      {weeklyAdherence.map(d => {
                        const h = Math.max(4, Math.round((d.pct / 100) * 64));
                        const tone = d.pct >= 80 ? 'bg-green-500' : d.pct >= 50 ? 'bg-yellow-500' : 'bg-red-500';
                        const title = `${d.label}: ${d.pct}% (${d.taken}/${d.total})`;
                        return (
                          <div key={d.key} className="flex flex-col items-center">
                            <div className="h-20 w-3 flex items-end">
                              <div className={`${tone} w-full rounded`} style={{ height: `${h}px` }} title={title}></div>
                            </div>
                            <div className="mt-1 text-xs text-gray-600 dark:text-gray-300">{d.label}</div>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
          <div>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center"><User className="w-5 h-5 mr-2" />{t('profileInfo', state.language)}</h2>
            <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 space-y-3">
              <div className="flex justify-between"><span className="text-gray-600 dark:text-gray-300">{t('name', state.language)}:</span><span className="font-medium text-gray-900 dark:text-white">{state.user?.localizedNames?.[state.language] || state.user?.name}</span></div>
              <div className="flex justify-between"><span className="text-gray-600 dark:text-gray-300">{t('emailAddress', state.language)}:</span><span className="font-medium text-gray-900 dark:text-white">{state.user?.email || 'N/A'}</span></div>
              {assignedDoctor && (<div className="flex justify-between items-center"><span className="text-gray-600 dark:text-gray-300 flex items-center"><Stethoscope className="w-4 h-4 mr-1" />{t('assignedDoctor', state.language)}:</span><span className="font-medium text-gray-900 dark:text-white">{assignedDoctor.name}</span></div>)}
              {/* Care Partner details (national number display) */}
              {state.user?.carePartnerName && (
                <div className="flex justify-between"><span className="text-gray-600 dark:text-gray-300">{t('carePartnerName', uiLanguage)}:</span><span className="font-medium text-gray-900 dark:text-white">{state.user.carePartnerName}</span></div>
              )}
              {state.user?.carePartnerPhone && (
                <div className="flex justify-between"><span className="text-gray-600 dark:text-gray-300">{t('carePartnerPhone', uiLanguage)}:</span><span className="font-medium text-gray-900 dark:text-white">{(() => { const pn = parsePhoneNumberFromString(state.user!.carePartnerPhone); return pn ? pn.formatNational() : state.user!.carePartnerPhone; })()}</span></div>
              )}
            </div>
          </div>

          {state.user?.userType === 'doctor' && (
            <div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center"><Stethoscope className="w-5 h-5 mr-2" />{t('doctorProfile', uiLanguage)}</h2>
              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-gray-600 dark:text-gray-300 mb-1">{t('name', uiLanguage)}</label>
                    <input value={doctorProfile.name} onChange={(e) => setDoctorProfile(p => ({ ...p, name: e.target.value }))} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-800 dark:text-white rounded" />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-600 dark:text-gray-300 mb-1">{t('emailAddress', uiLanguage)}</label>
                    <input value={doctorProfile.email} onChange={(e) => setDoctorProfile(p => ({ ...p, email: e.target.value }))} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-800 dark:text-white rounded" />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-600 dark:text-gray-300 mb-1">{t('phone', uiLanguage)}</label>
                    <input value={doctorProfile.phone} onChange={(e) => setDoctorProfile(p => ({ ...p, phone: e.target.value }))} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-800 dark:text-white rounded" />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-600 dark:text-gray-300 mb-1">{t('specialization', uiLanguage)}</label>
                    <input value={doctorProfile.specialization} onChange={(e) => setDoctorProfile(p => ({ ...p, specialization: e.target.value }))} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-800 dark:text-white rounded" />
                  </div>
                </div>
                <div className="flex justify-end">
                  <button onClick={saveDoctorProfile} className="px-4 py-2 bg-brand-dark text-white rounded-lg">{t('save', uiLanguage)}</button>
                </div>
              </div>
              <div className="mt-6 bg-gray-50 dark:bg-gray-700 rounded-lg p-4 space-y-3">
                <h3 className="text-md font-semibold text-gray-900 dark:text-white">{t('changePassword', uiLanguage)}</h3>
                <form onSubmit={changeDoctorPassword} className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                  <div>
                    <label className="block text-sm text-gray-600 dark:text-gray-300 mb-1">{t('currentPassword', uiLanguage)}</label>
                    <input type="password" value={doctorPwd.current} onChange={(e) => setDoctorPwd(p => ({ ...p, current: e.target.value }))} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-800 dark:text-white rounded" />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-600 dark:text-gray-300 mb-1">{t('newPassword', uiLanguage)}</label>
                    <input type="password" required value={doctorPwd.next} onChange={(e) => setDoctorPwd(p => ({ ...p, next: e.target.value }))} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-800 dark:text-white rounded" />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-600 dark:text-gray-300 mb-1">{t('confirmPassword', uiLanguage)}</label>
                    <input type="password" required value={doctorPwd.confirm} onChange={(e) => setDoctorPwd(p => ({ ...p, confirm: e.target.value }))} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-800 dark:text-white rounded" />
                  </div>
                  {doctorPwdError && <div className="md:col-span-3 p-2 bg-red-50 text-red-700 border border-red-200 rounded">{doctorPwdError}</div>}
                  <div className="md:col-span-3 flex justify-end">
                    <button type="submit" className="px-4 py-2 bg-brand-dark text-white rounded-lg">{t('updatePassword', uiLanguage)}</button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* SOS UI removed from settings */}

          {state.user?.userType === 'patient' && (
            <div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center"><Users className="w-5 h-5 mr-2" />{t('carePartnerAccess', uiLanguage)}</h2>
              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-gray-600 dark:text-gray-300 mb-1">{t('carePartnerName', uiLanguage)}</label>
                    <input value={state.user?.carePartnerName || ''} onChange={(e) => state.user && dispatch({ type: 'UPDATE_USER', payload: { ...state.user, carePartnerName: e.target.value } })} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-800 dark:text-white rounded" />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-600 dark:text-gray-300 mb-1">{t('carePartnerPhone', uiLanguage)}</label>
                    <input value={state.user?.carePartnerPhone || ''} onChange={(e) => state.user && dispatch({ type: 'UPDATE_USER', payload: { ...state.user, carePartnerPhone: e.target.value } })} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-800 dark:text-white rounded" />
                  </div>
                </div>
                <div>
                  <div className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 flex items-center"><CheckSquare className="w-4 h-4 mr-2" />{t('permissionsHeader', uiLanguage)}</div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {[
                      { key: 'appointments', label: t('appointments', uiLanguage) },
                      { key: 'doctorNotes', label: t('doctorNotes', uiLanguage) },
                      { key: 'adherence', label: t('medicationAdherence', uiLanguage) },
                      { key: 'prescriptions', label: t('prescriptions', uiLanguage) },
                    ].map((p) => {
                      const checked = !!state.user?.carePartnerPermissions?.[p.key as keyof typeof state.user.carePartnerPermissions];
                      return (
                        <label key={p.key} className="flex items-center space-x-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded px-3 py-2">
                          <input type="checkbox" checked={checked} onChange={(e) => {
                            if (!state.user) return;
                            const nextPerms = { appointments: false, doctorNotes: false, adherence: false, prescriptions: false, ...(state.user.carePartnerPermissions || {}) };
                            nextPerms[p.key as keyof typeof nextPerms] = e.target.checked;
                            dispatch({ type: 'UPDATE_USER', payload: { ...state.user, carePartnerPermissions: nextPerms } });
                          }} />
                          <span className="text-sm text-gray-800 dark:text-gray-200">{p.label}</span>
                        </label>
                      );
                    })}
                  </div>
                  <p className="text-xs text-gray-600 dark:text-gray-400 mt-2">{t('permissionsNote', uiLanguage)}</p>
                </div>
              </div>
            </div>
          )}
          {/* Password change removed */}
          <div><h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">{state.theme === 'light' ? <Sun className="w-5 h-5 mr-2" /> : <Moon className="w-5 h-5 mr-2" />}{t('appearance', state.language)}</h2><div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4"><div className="flex items-center justify-between"><div><span className="font-medium text-gray-900 dark:text-white">{t('darkMode', state.language)}</span><p className="text-sm text-gray-600 dark:text-gray-300">{t('themeSwitch', state.language)}</p></div><button onClick={() => dispatch({ type: 'TOGGLE_THEME' })} className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${state.theme === 'dark' ? 'bg-brand-dark' : 'bg-gray-200'}`}><span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${state.theme === 'dark' ? 'translate-x-6' : 'translate-x-1'}`} /></button></div></div></div>

          {state.user?.userType === 'patient' && (
            <div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center"><Download className="w-5 h-5 mr-2" />{t('downloadReport', uiLanguage)}</h2>
              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 flex items-center space-x-3">
                <button onClick={downloadMedicationsOnly} className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700">{t('medicationsPdf', uiLanguage)}</button>
                <button onClick={downloadReport} className="px-4 py-2 bg-brand-dark text-white rounded-lg hover:bg-opacity-90">{t('fullReportPdf', uiLanguage)}</button>
              </div>
            </div>
          )}
          <div>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center"><Globe className="w-5 h-5 mr-2" />{t('language', uiLanguage)}</h2>
            <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                {(['en', 'hi', 'bn', 'ta', 'mr', 'te', 'kn', 'ml', 'gu', 'ur', 'ja'] as const).map(lang => (
                  <label key={lang} className="flex items-center space-x-2 cursor-pointer hover:bg-white dark:hover:bg-gray-600 p-2 rounded transition-colors">
                    <input
                      type="radio"
                      value={lang}
                      checked={selectedLanguage === lang}
                      onChange={(e) => handleLanguageChange(e.target.value)}
                      className="h-4 w-4 text-brand-dark focus:ring-brand-medium border-gray-300 cursor-pointer"
                    />
                    <span className="text-sm text-gray-900 dark:text-white whitespace-nowrap">
                      {lang === 'en' && 'English'}
                      {lang === 'hi' && 'हिंदी'}
                      {lang === 'bn' && 'বাংলা'}
                      {lang === 'ta' && 'தமிழ்'}
                      {lang === 'mr' && 'मराठी'}
                      {lang === 'te' && 'తెలుగు'}
                      {lang === 'kn' && 'ಕನ್ನಡ'}
                      {lang === 'ml' && 'മലയാളം'}
                      {lang === 'gu' && 'ગુજરાતી'}
                      {lang === 'ur' && 'اردو'}
                      {lang === 'ja' && '日本語'}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          </div>
          {state.user?.userType === 'patient' && (
            <div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center"><Stethoscope className="w-5 h-5 mr-2" />{t('doctorVisits', uiLanguage)}</h2>
              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 space-y-4">
                {patientAppointments.length === 0 && (
                  <div className="text-gray-600 dark:text-gray-300">{t('noVisits', uiLanguage)}</div>
                )}
                {patientAppointments.map(appt => (
                  <div key={appt.id} className="p-4 bg-white dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-600">
                    <div className="flex items-center justify-between">
                      <div className="font-semibold text-gray-900 dark:text-white">Dr. {getDoctorName(appt.doctorId)}</div>
                      <div className="text-sm text-gray-600 dark:text-gray-300">{format(new Date(appt.date), 'PPpp')}</div>
                    </div>
                    {appt.notes && <div className="mt-2 text-gray-800 dark:text-gray-200"><span className="font-medium">{t('notes', uiLanguage)}:</span> {appt.notes}</div>}
                    {(() => {
                      // Hide prescriptions for this appointment until after the appointment has passed and doctor updated a prescription
                      const now = new Date();
                      const apptDate = new Date(appt.date);
                      const doctorHasUpdated = patientTracks.some(t => t.updatedAt && new Date(t.updatedAt).getTime() > apptDate.getTime());
                      const canShow = apptDate.getTime() < now.getTime() && doctorHasUpdated;
                      if (!canShow) {
                        return <div className="mt-3 text-sm text-gray-500">{t('prescriptionsAvailableLater', uiLanguage)}</div>;
                      }
                      return (
                        <div className="mt-3">
                          <div className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t('updatedPrescriptions', uiLanguage)}</div>
                          {(() => {
                            const tracks = getTracksAt(now);
                            if (tracks.length === 0) return <div className="text-sm text-gray-500">{t('noActivePrescriptions', uiLanguage)}</div>;
                            return (
                              <ul className="list-disc ml-5 space-y-1">
                                {tracks.map(track => (
                                  <li key={track.id} className="text-sm text-gray-800 dark:text-gray-200">
                                    <span className="font-medium">{track.condition}:</span> {track.medicines.map(m => `${m.name} ${m.dosage} • ${m.frequency} • [${m.timings.join(', ')}]`).join('; ')}
                                  </li>
                                ))}
                              </ul>
                            );
                          })()}
                        </div>
                      );
                    })()}
                  </div>
                ))}
              </div>
            </div>
          )}
          {state.user?.userType === 'patient' && (
            <div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center"><Bell className="w-5 h-5 mr-2" />{t('notifications', state.language)}</h2>
              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-medium text-gray-900 dark:text-white">{t('checkinReminders', state.language)}</span>
                    <p className="text-sm text-gray-600 dark:text-gray-300">{t('checkinRemindersDesc', state.language)}</p>
                  </div>
                  <button onClick={() => dispatch({ type: 'SET_SHOW_DAILY_CHECK_IN', payload: !state.showDailyCheckIn })} className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${state.showDailyCheckIn ? 'bg-brand-dark' : 'bg-gray-200'}`}><span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${state.showDailyCheckIn ? 'translate-x-6' : 'translate-x-1'}`} /></button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
