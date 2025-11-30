import React, { useState } from 'react';
import { Calendar, User, Clock, StickyNote, Plus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useNavigate } from 'react-router-dom';
import { Appointment } from '../../types';

export function AddAppointmentView() {
  const { state, dispatch } = useApp();
  const navigate = useNavigate();
  
  const doctor = state.doctors.find(d => d.id === state.user?.id);
  const doctorPatientIds = doctor?.patients || [];
  const patientOptions = state.users.filter(u => u.userType === 'patient' && doctorPatientIds.includes(u.id));

  const [patientId, setPatientId] = useState('');
  const [title, setTitle] = useState('Follow-up Consultation');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('09:00');
  const [notes, setNotes] = useState('');

  const parse24To12 = (t: string) => {
    if (!t || !/^\d{2}:\d{2}$/.test(t)) return { hour12: '9', minute: '00', ampm: 'AM' as 'AM' | 'PM' };
    const [hStr, mStr] = t.split(':');
    let h = parseInt(hStr, 10);
    const ampm: 'AM' | 'PM' = h >= 12 ? 'PM' : 'AM';
    h = h % 12;
    if (h === 0) h = 12;
    return { hour12: String(h), minute: mStr, ampm };
  };

  const format12To24 = (hour12: string, minute: string, ampm: 'AM' | 'PM') => {
    let h = parseInt(hour12 || '12', 10);
    if (ampm === 'AM') {
      if (h === 12) h = 0;
    } else {
      if (h !== 12) h = h + 12;
    }
    const hStr = String(h).padStart(2, '0');
    const mStr = String(parseInt(minute || '0', 10)).padStart(2, '0');
    return `${hStr}:${mStr}`;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientId || !title || !date || !time) {
      alert('Please fill in all required fields.');
      return;
    }

    const [year, month, day] = date.split('-').map(Number);
    const [hours, minutes] = time.split(':').map(Number);
    const appointmentDate = new Date(year, month - 1, day, hours, minutes);
    const now = new Date();

    // Check if appointment is in the past
    if (appointmentDate <= now) {
      alert('Cannot schedule an appointment in the past. Please select a future date and time.');
      return;
    }

    const newAppointment: Appointment = {
      id: Date.now().toString(),
      patientId,
      doctorId: state.user!.id,
      title,
      date: appointmentDate,
      notes,
    };

    dispatch({ type: 'ADD_APPOINTMENT', payload: newAppointment });
    alert('Appointment scheduled successfully!');
    navigate('/doctor/dashboard');
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg">
      <div className="p-6 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
            <Calendar className="w-6 h-6 text-purple-600 dark:text-purple-300" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Schedule Appointment</h1>
            <p className="text-gray-600 dark:text-gray-300">Book a new appointment for a patient</p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-6">
        <div>
          <label htmlFor="patient" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Select Patient *</label>
          <div className="relative">
            <User className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
            <select id="patient" required value={patientId} onChange={(e) => setPatientId(e.target.value)} className="w-full pl-12 pr-4 py-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-lg">
              <option value="">-- Choose a patient --</option>
              {patientOptions.map(p => (
                <option key={p.id} value={p.id}>{p.name} ({p.id})</option>
              ))}
            </select>
          </div>
        </div>
        
        <div>
          <label htmlFor="title" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Appointment Title *</label>
          <input id="title" type="text" required value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-lg" placeholder="e.g., Follow-up Consultation" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label htmlFor="date" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Date *</label>
            <div className="relative">
              <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input id="date" type="date" required value={date} onChange={(e) => setDate(e.target.value)} min={new Date().toISOString().split('T')[0]} className="w-full pl-12 pr-4 py-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-lg" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Time *</label>
            <div className="w-full pl-12 pr-4 py-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-transparent text-lg flex items-center space-x-2 relative">
              <Clock className="absolute left-4 h-5 w-5 text-gray-400" />
              {(() => {
                const { hour12, minute, ampm } = parse24To12(time);
                return (
                  <>
                    <select value={hour12} onChange={(e) => setTime(format12To24(e.target.value, minute, ampm))} className="px-2 py-1 border border-gray-300 dark:border-gray-600 rounded text-sm dark:bg-gray-700 dark:text-white">
                      {Array.from({ length: 12 }, (_, i) => String(i + 1)).map(h => (
                        <option key={h} value={h}>{h}</option>
                      ))}
                    </select>
                    <span className="text-gray-500">:</span>
                    <select value={minute} onChange={(e) => setTime(format12To24(hour12, e.target.value, ampm))} className="px-2 py-1 border border-gray-300 dark:border-gray-600 rounded text-sm dark:bg-gray-700 dark:text-white">
                      {['00','15','30','45'].map(m => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                    <select value={ampm} onChange={(e) => setTime(format12To24(hour12, minute, e.target.value as 'AM' | 'PM'))} className="px-2 py-1 border border-gray-300 dark:border-gray-600 rounded text-sm dark:bg-gray-700 dark:text-white">
                      <option value="AM">AM</option>
                      <option value="PM">PM</option>
                    </select>
                  </>
                );
              })()}
            </div>
          </div>
        </div>

        <div>
          <label htmlFor="notes" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Notes (Optional)</label>
          <div className="relative">
            <StickyNote className="absolute left-4 top-4 h-5 w-5 text-gray-400" />
            <textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} className="w-full pl-12 pr-4 py-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-lg" placeholder="e.g., Discuss recent lab results."></textarea>
          </div>
        </div>

        <div className="flex justify-end">
          <button type="submit" className="flex items-center space-x-2 px-8 py-3 bg-purple-600 text-white rounded-lg text-lg font-medium hover:bg-purple-700 transition-colors">
            <Plus />
            <span>Schedule Appointment</span>
          </button>
        </div>
      </form>
    </div>
  );
}
