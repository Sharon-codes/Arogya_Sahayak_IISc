import React, { useState } from 'react';
import { Target, ChevronDown, ChevronUp, Calendar, Pill, TrendingUp, User } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { format } from 'date-fns';
import { t } from '../../utils/translations';

export function TracksView() {
  const { state } = useApp();
  const [expandedTrack, setExpandedTrack] = useState<string | null>(null);

  const toggleTrack = (trackId: string) => {
    setExpandedTrack(expandedTrack === trackId ? null : trackId);
  };

  // Filter tracks based on user type
  const tracks = state.user?.userType === 'doctor' 
    ? state.tracks 
    : state.tracks.filter(track => track.patientId === state.user?.id);
    
  // Helper to get patient name from ID
  const getPatientName = (patientId: string) => {
    const patient = state.users.find(u => u.id === patientId);
    return patient ? patient.name : `Patient ID: ${patientId}`;
  };

  if (tracks.length === 0) {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-8">
        <div className="text-center">
          <Target className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">{t('tracks', state.language)}</h2>
          <p className="text-gray-600 mb-6">{state.user?.userType === 'doctor' ? t('addTrack', state.language) : t('noMedsTodaySubtitle', state.language)}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
              <Target className="w-6 h-6 text-purple-600 dark:text-purple-300" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{t('tracks', state.language)}</h1>
              <p className="text-gray-600 dark:text-gray-300">{t('patientAdherence', state.language)}</p>
            </div>
          </div>
        </div>

        <div className="p-6">
          <div className="space-y-4">
            {tracks.map(track => (
              <div
                key={track.id}
                className="border-2 border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden hover:border-gray-300 dark:hover:border-gray-600 transition-colors bg-white dark:bg-gray-800"
              >
                <div
                  className="p-6 cursor-pointer"
                  onClick={() => toggleTrack(track.id)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className={`p-3 rounded-xl ${
                        track.isActive ? 'bg-green-100 dark:bg-green-900/30' : 'bg-gray-100 dark:bg-gray-700'
                      }`}>
                        <Pill className={`w-6 h-6 ${
                          track.isActive ? 'text-green-600 dark:text-green-300' : 'text-gray-400 dark:text-gray-300'
                        }`} />
                      </div>
                      
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{track.condition}</h3>
                        {state.user?.userType === 'doctor' && (
                          <p className="text-sm text-brand-dark dark:text-brand-light font-medium flex items-center mt-1">
                            <User className="w-4 h-4 mr-1.5" />
                            {getPatientName(track.patientId)}
                          </p>
                        )}
                        <div className="flex items-center space-x-4 mt-1">
                          <span className="text-sm text-gray-600 dark:text-gray-300 flex items-center">
                            <Calendar className="w-4 h-4 mr-1" />
                            {t('startedOn', state.language)} {format(new Date(track.startDate), 'MMM d, yyyy')}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-4">
                      <div className="text-right">
                        <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                          track.completionRate >= 90
                            ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300'
                            : track.completionRate >= 70
                            ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300'
                            : 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300'
                        }`}>
                          <TrendingUp className="w-4 h-4 mr-1" />
                          {track.completionRate.toFixed(0)}%
                        </div>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{t('completionRate', state.language)}</p>
                      </div>
                      
                      <div className={`p-2 rounded-lg ${
                        track.isActive ? 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-300' : 'bg-gray-100 dark:bg-gray-700 text-gray-400 dark:text-gray-300'
                      }`}>
                        {expandedTrack === track.id ? <ChevronUp /> : <ChevronDown />}
                      </div>
                    </div>
                  </div>
                </div>

                {expandedTrack === track.id && (
                  <div className="px-6 pb-6 border-t border-gray-100">
                    <div className="pt-4">
                      <h4 className="font-semibold text-gray-900 dark:text-white mb-3">{t('medications', state.language)}</h4>
                      <div className="space-y-3">
                        {track.medicines.map(medicine => (
                          <div
                            key={medicine.id}
                            className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700"
                          >
                            <div className="flex justify-between items-start">
                              <div>
                                <h5 className="font-medium text-gray-900 dark:text-white">{medicine.name}</h5>
                                <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">{medicine.dosage}</p>
                                <p className="text-sm text-gray-600 dark:text-gray-300">{medicine.frequency}</p>
                                {medicine.instructions && (
                                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 italic">
                                    {medicine.instructions}
                                  </p>
                                )}
                              </div>
                              <div className="text-right">
                                <p className="text-sm font-medium text-gray-900 dark:text-white">
                                  {medicine.timings.length} × {t('daily', state.language)}
                                </p>
                                <div className="flex space-x-1 mt-1">
                                  {medicine.timings.map((timing, index) => (
                                    <span
                                      key={index}
                                      className="px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-xs rounded"
                                    >
                                      {timing}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
