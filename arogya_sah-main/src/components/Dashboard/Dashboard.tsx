import React, { useState } from 'react';
import { format } from 'date-fns';
import { CheckCircle, Siren } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { TodaysChecklist } from './TodaysChecklist';
import { StatsCards } from './StatsCards';
import { t } from '../../utils/translations';
import { sendEmergencyAlert } from '../../utils/aiService';

export function Dashboard() {
  const { state, dispatch } = useApp();
  const uiLanguage = state.user?.language || state.language;
  const today = new Date();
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
      default: return 'en-US';
    }
  })();
  const [isSosSending, setIsSosSending] = useState(false);
  const [isSosSent, setIsSosSent] = useState(false);

  const handleSOS = async () => {
    if (!state.user) return;
    if (!state.user.carePartnerPhone) {
      alert('Please add your Care Partner details in Settings before using SOS.');
      return;
    }

    const confirmProceed = confirm('Trigger Emergency SOS? We will try to share your approximate location with your emergency contact.');
    if (!confirmProceed) return;

    setIsSosSending(true);

    let locationText = 'Location not shared';
    try {
      if ('geolocation' in navigator) {
        const position = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: false,
            timeout: 8000,
            maximumAge: 0,
          });
        });
        const { latitude, longitude } = position.coords;
        const mapsUrl = `https://maps.google.com/?q=${latitude},${longitude}`;
        locationText = `Approx. location: ${latitude.toFixed(5)}, ${longitude.toFixed(5)} (${mapsUrl})`;
      }
    } catch (err) {
      // Permission denied or error; keep fallback text
    }

    try {
      // Build detailed summary like Settings
      const oneWeekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
      const weekCheckins = state.dailyCheckIns.filter(c => c.userId === state.user!.id && new Date(c.timestamp).getTime() >= oneWeekAgo);
      const weekMoods = weekCheckins.map(c => c.mood);
      const avgMood = weekMoods.length ? (weekMoods.reduce((a, b) => a + b, 0) / weekMoods.length).toFixed(1) : 'N/A';
      const symptomCounts: Record<string, number> = {};
      weekCheckins.forEach(c => c.symptoms.forEach(s => { symptomCounts[s] = (symptomCounts[s] || 0) + 1; }));
      const topSymptoms = Object.entries(symptomCounts).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([s, c]) => `${s}(${c})`).join(', ') || 'None reported';
      const weekFlags = state.chatHistory.filter(ch => ch.userId === state.user!.id && ch.isRedFlag && new Date(ch.timestamp).getTime() >= oneWeekAgo);
      const lastNote = weekCheckins.length ? weekCheckins[weekCheckins.length - 1].notes : '';
      const detailed = `EMERGENCY SOS\nPatient: ${state.user.name} (${state.user.id})\n${locationText}\nAvg mood (7d): ${avgMood}/10\nTop symptoms (7d): ${topSymptoms}\nAI red flags (7d): ${weekFlags.length}\nRecent note: ${lastNote || 'N/A'}`;

      await sendEmergencyAlert(
        state.user.carePartnerPhone,
        state.user.carePartnerName || 'Care Partner',
        state.user.name,
        ['Emergency SOS triggered'],
        detailed
      );

      // Log a flagged chat entry for audit/confirmation
      const now = new Date();
      const messageId = `sos_${now.getTime()}`;
      dispatch({
        type: 'ADD_CHAT_MESSAGE',
        payload: {
          id: messageId,
          userId: state.user.id,
          message: '[SOS] ' + detailed,
          response: 'SOS dispatched to care partner.',
          timestamp: now,
          isRedFlag: true,
        }
      });

      // Open nearby emergency services (restore previous behavior)
      try { window.open('https://www.google.com/maps/search/?api=1&query=emergency%20hospital%20near%20me', '_blank'); } catch { }

      // Mark as sent and keep button disabled to prevent resends
      setIsSosSent(true);
    } finally {
      setIsSosSending(false);
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6 lg:space-y-8">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">{t('goodMorning', uiLanguage)}, {state.user?.localizedNames?.[uiLanguage] || state.user?.name}!</h1>
        <p className="text-sm sm:text-base lg:text-lg text-gray-600 dark:text-gray-300 mt-1 sm:mt-2 px-2">
          {t('todayIsFull', uiLanguage)} {today.toLocaleDateString(localeTag, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
        </p>
      </div>

      {/* Emergency SOS */}
      {state.user?.userType === 'patient' && (
        <div className="bg-white dark:bg-gray-800 rounded-xl sm:rounded-2xl shadow-lg p-3 sm:p-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="p-1.5 sm:p-2 bg-red-100 dark:bg-red-900 rounded-lg flex-shrink-0">
                <Siren className="w-5 h-5 sm:w-6 sm:h-6 text-red-600 dark:text-red-400" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white">{t('sosTitle', uiLanguage)}</h2>
                <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-300">{t('sosSubtitle', uiLanguage)}</p>
              </div>
            </div>
            <button
              onClick={handleSOS}
              disabled={isSosSending || isSosSent}
              className={`inline-flex items-center justify-center px-4 sm:px-5 py-2.5 sm:py-3 rounded-lg sm:rounded-xl text-white font-semibold shadow focus:outline-none focus:ring-2 text-sm sm:text-base w-full sm:w-auto ${isSosSent ? 'bg-gray-400 cursor-not-allowed' : 'bg-red-600 hover:bg-red-700 focus:ring-red-500'}`}
            >
              <Siren className="w-4 h-4 sm:w-5 sm:h-5 mr-1.5 sm:mr-2" />
              {isSosSent ? 'SOS Sent' : (isSosSending ? t('sosSending', uiLanguage) : t('sosButton', uiLanguage))}
            </button>
          </div>
        </div>
      )}


      {/* Stats Cards */}
      <StatsCards />

      {/* Today's Checklist */}
      <div className="bg-white dark:bg-gray-800 rounded-xl sm:rounded-2xl shadow-lg">
        <div className="p-4 sm:p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center space-x-2 sm:space-x-3">
            <div className="p-1.5 sm:p-2 bg-blue-100 dark:bg-blue-900 rounded-lg">
              <CheckCircle className="w-5 h-5 sm:w-6 sm:h-6 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-semibold text-gray-900 dark:text-white">{t('todaysMedicationsHeader', state.language)}</h2>
              <p className="text-sm text-gray-600 dark:text-gray-300">{t('keepTrackDaily', state.language)}</p>
            </div>
          </div>
        </div>

        <div className="p-4 sm:p-6">
          <TodaysChecklist />
        </div>
      </div>
    </div>
  );
}
