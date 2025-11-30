import React, { useEffect, useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useNavigate, useParams, useSearchParams, Link } from 'react-router-dom';
import { Calendar, FileText, Save, CalendarClock } from 'lucide-react';
import { format } from 'date-fns';
import { Medicine, MedicineTrack, Appointment } from '../../types';

export function FollowUpVisitView() {
  const { state, dispatch } = useApp();
  const navigate = useNavigate();
  const { appointmentId } = useParams();
  const [searchParams] = useSearchParams();

  const appointment = useMemo(() => state.appointments.find(a => a.id === appointmentId), [state.appointments, appointmentId]);
  const patient = useMemo(() => state.users.find(u => u.id === appointment?.patientId), [state.users, appointment?.patientId]);
  const pastAppointments = useMemo(() => state.appointments
    .filter(a => a.patientId === appointment?.patientId && a.id !== appointment?.id)
    .sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()), [state.appointments, appointment]);
  const patientTracks = useMemo(() => state.tracks.filter(t => t.patientId === appointment?.patientId), [state.tracks, appointment?.patientId]);

  const [visitNotes, setVisitNotes] = useState<string>(appointment?.notes || '');
  const patientActiveTracks = useMemo(() => state.tracks.filter(t => t.patientId === appointment?.patientId && t.isActive), [state.tracks, appointment?.patientId]);
  const [condition, setCondition] = useState<string>('');

  if (!appointment || !patient) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-8">
        <p className="text-gray-700 dark:text-gray-200">Appointment not found.</p>
        <Link to="/doctor/dashboard" className="text-blue-600">Back to Dashboard</Link>
      </div>
    );
  }

  // Medication editing moved to dedicated EditPrescriptionView

  useEffect(() => {
    if (!appointment) return;
    setCondition('');
  }, [appointment]);

  const handleSaveNotes = () => {
    const updated: Appointment = { ...appointment, notes: visitNotes };
    dispatch({ type: 'UPDATE_APPOINTMENT', payload: updated });
    alert('Visit notes saved');
  };

  // Prescription creation/edit moved out

  const handleScheduleNextVisit = () => {
    const params = new URLSearchParams();
    params.set('patientId', appointment.patientId);
    params.set('title', 'Follow-up Consultation');
    if (visitNotes) params.set('notes', visitNotes);
    navigate(`/doctor/add-appointment?${params.toString()}`);
  };

  return (
    <div className="space-y-8">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                <Calendar className="w-6 h-6 text-blue-600 dark:text-blue-300" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Follow-up Visit</h1>
                <p className="text-gray-600 dark:text-gray-300">{patient.name} • {format(new Date(appointment.date), 'EEE, MMM d, yyyy p')}</p>
              </div>
            </div>
            <Link to="/doctor/dashboard" className="text-blue-600">Back</Link>
          </div>
        </div>
        <div className="p-6 space-y-8">
          <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
            <h3 className="text-md font-semibold text-gray-900 dark:text-white mb-2">Patient History</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <div className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Past Visits</div>
                {pastAppointments.length === 0 ? (
                  <div className="text-sm text-gray-600 dark:text-gray-300">No past visits</div>
                ) : (
                  <ul className="space-y-2">
                    {pastAppointments.slice(0,5).map(a => (
                      <li key={a.id} className="text-sm text-gray-800 dark:text-gray-200">
                        {format(new Date(a.date), 'PPpp')} • {a.title}{a.notes ? ` — ${a.notes}` : ''}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div>
                <div className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Prescriptions</div>
                {patientTracks.length === 0 ? (
                  <div className="text-sm text-gray-600 dark:text-gray-300">No prescriptions</div>
                ) : (
                  <ul className="space-y-2">
                    {patientTracks.map(t => (
                      <li key={t.id} className="text-sm text-gray-800 dark:text-gray-200">
                        <span className="font-medium">{t.condition}</span> • {format(new Date(t.startDate), 'PP')}{t.endDate ? ` - ${format(new Date(t.endDate), 'PP')}` : ' - ongoing'}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Visit Notes</h3>
              <button onClick={handleSaveNotes} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center space-x-2"><Save className="w-4 h-4" /><span>Save Notes</span></button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Clinical Notes</label>
                <div className="relative">
                  <FileText className="absolute left-4 top-4 h-5 w-5 text-gray-400" />
                  <textarea value={visitNotes} onChange={(e) => setVisitNotes(e.target.value)} rows={6} className="w-full pl-12 pr-4 py-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-lg" placeholder="Add clinical notes..." />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Condition / Diagnosis</label>
                <textarea value={condition} onChange={(e) => setCondition(e.target.value)} rows={6} className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-lg" placeholder="e.g., Hypertension" />
              </div>
            </div>
          </div>
          <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Existing Prescriptions</h3>
              <button className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700" onClick={() => {
                const params = new URLSearchParams();
                params.set('patientId', appointment.patientId);
                if (visitNotes) params.set('notes', visitNotes);
                navigate(`/add-track?${params.toString()}`);
              }}>Create New Prescription</button>
            </div>
            {patientActiveTracks.length === 0 ? (
              <div className="text-sm text-gray-600 dark:text-gray-300">No active prescriptions</div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {patientActiveTracks.map(t => (
                  <div key={t.id} className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer" onClick={() => navigate(`/doctor/prescription/${t.id}/edit`)}>
                    <div className="font-medium text-gray-900 dark:text-white">{t.condition}</div>
                    <div className="text-sm text-gray-600 dark:text-gray-300">{t.medicines.length} medicines</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Schedule Next Visit</h3>
                <p className="text-sm text-gray-600 dark:text-gray-300">Set up a follow-up appointment</p>
              </div>
              <button onClick={handleScheduleNextVisit} className="flex items-center space-x-2 px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700"><CalendarClock className="w-4 h-4" /><span>Schedule</span></button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


