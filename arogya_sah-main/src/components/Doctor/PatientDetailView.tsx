import React, { useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { format } from 'date-fns';
import { User, Calendar, Pill, Stethoscope, Edit } from 'lucide-react';

export function PatientDetailView() {
  const { state } = useApp();
  const { patientId } = useParams();

  const patient = useMemo(() => state.users.find(u => u.id === patientId), [state.users, patientId]);
  const appointments = useMemo(() => state.appointments
    .filter(a => a.patientId === patientId)
    .sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()), [state.appointments, patientId]);
  const tracks = useMemo(() => state.tracks.filter(t => t.patientId === patientId), [state.tracks, patientId]);

  if (!patient) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-8">
        <p className="text-gray-700 dark:text-gray-200">Patient not found.</p>
        <Link to="/doctor/patients" className="text-blue-600">Back to Patients</Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-brand-light/30 rounded-lg">
              <User className="w-6 h-6 text-brand-dark" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{patient.name}</h1>
              <p className="text-gray-600 dark:text-gray-300">ID: {patient.id}</p>
            </div>
          </div>
          <Link to="/doctor/patients" className="text-blue-600">Back</Link>
        </div>
        <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 space-y-2">
            <div className="text-sm text-gray-600 dark:text-gray-300">Email</div>
            <div className="font-medium text-gray-900 dark:text-white">{patient.email || 'N/A'}</div>
            <div className="text-sm text-gray-600 dark:text-gray-300 mt-3">Assigned Doctor</div>
            <div className="font-medium text-gray-900 dark:text-white flex items-center"><Stethoscope className="w-4 h-4 mr-2" />{state.doctors.find(d => d.id === patient.assignedDoctor)?.name || 'N/A'}</div>
          </div>
          <div className="md:col-span-2 bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
            <div className="text-md font-semibold text-gray-900 dark:text-white mb-2 flex items-center"><Calendar className="w-4 h-4 mr-2" />Appointments</div>
            {appointments.length === 0 ? (
              <div className="text-sm text-gray-600 dark:text-gray-300">No appointments</div>
            ) : (
              <ul className="space-y-2">
                {appointments.map(a => (
                  <li key={a.id} className="p-3 bg-white dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700">
                    <div className="flex items-center justify-between">
                      <div className="font-medium text-gray-900 dark:text-white">{a.title}</div>
                      <div className="text-sm text-gray-600 dark:text-gray-300">{format(new Date(a.date), 'PPpp')}</div>
                    </div>
                    {a.notes && <div className="text-sm text-gray-700 dark:text-gray-200 mt-1">{a.notes}</div>}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-6">
        <div className="text-md font-semibold text-gray-900 dark:text-white mb-3 flex items-center"><Pill className="w-4 h-4 mr-2" />Prescriptions</div>
        {tracks.length === 0 ? (
          <div className="text-sm text-gray-600 dark:text-gray-300">No prescriptions</div>
        ) : (
          <div className="space-y-3">
            {tracks.map(track => (
              <div key={track.id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                <div className="flex items-center justify-between mb-1">
                  <div className="font-medium text-gray-900 dark:text-white">{track.condition}</div>
                  <Link 
                    to={`/doctor/prescription/${track.id}/edit`}
                    className="flex items-center space-x-1 px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-lg hover:bg-blue-200 dark:hover:bg-blue-900/50 transition-colors text-sm"
                  >
                    <Edit className="w-3 h-3" />
                    <span>Edit</span>
                  </Link>
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-300 mb-2">{format(new Date(track.startDate), 'PP')}{track.endDate ? ` - ${format(new Date(track.endDate), 'PP')}` : ' - ongoing'}</div>
                <ul className="list-disc ml-5 space-y-1">
                  {track.medicines.map(m => (
                    <li key={m.id} className="text-sm text-gray-800 dark:text-gray-200">{m.name} {m.dosage} • {m.frequency} {m.timings.length ? `• [${m.timings.join(', ')}]` : ''}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}


