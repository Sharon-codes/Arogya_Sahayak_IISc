import React, { useMemo, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { format } from 'date-fns';
import { Clock, Pill, X } from 'lucide-react';
import { Medicine, MedicineTrack } from '../../types';
import { DurationSelector } from '../Tracks/DurationSelector';

export function EditPrescriptionView() {
  const { state, dispatch } = useApp();
  const { trackId } = useParams();
  const navigate = useNavigate();
  const track = useMemo(() => state.tracks.find(t => t.id === trackId), [state.tracks, trackId]);
  const [condition, setCondition] = useState(track?.condition || '');
  const [medicines, setMedicines] = useState<Partial<Medicine>[]>(() => track ? track.medicines.map(m => ({ ...m })) : [{ name: '', dosage: '', frequency: '', timings: ['08:00'], instructions: '' }]);

  if (!track) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-8">
        <p className="text-gray-700 dark:text-gray-200">Prescription not found.</p>
        <Link to="/doctor/dashboard" className="text-blue-600">Back to Dashboard</Link>
      </div>
    );
  }

  const addMedicine = () => setMedicines(prev => [...prev, { name: '', dosage: '', frequency: '', timings: ['08:00'], instructions: '' }]);
  const removeMedicine = (idx: number) => { if (medicines.length > 1) setMedicines(medicines.filter((_, i) => i !== idx)); };
  const updateMedicine = (index: number, field: keyof Medicine, value: any) => {
    const updated = [...medicines];
    updated[index] = { ...updated[index], [field]: value };
    setMedicines(updated);
  };

  const parse24To12 = (time: string) => {
    if (!time || !/^\d{2}:\d{2}$/.test(time)) return { hour12: '8', minute: '00', ampm: 'AM' as 'AM' | 'PM' };
    const [hStr, mStr] = time.split(':');
    let h = parseInt(hStr, 10);
    const ampm: 'AM' | 'PM' = h >= 12 ? 'PM' : 'AM';
    h = h % 12;
    if (h === 0) h = 12;
    return { hour12: String(h), minute: mStr, ampm };
  };
  const format12To24 = (hour12: string, minute: string, ampm: 'AM' | 'PM') => {
    let h = parseInt(hour12 || '12', 10);
    if (ampm === 'AM') { if (h === 12) h = 0; } else { if (h !== 12) h = h + 12; }
    const hStr = String(h).padStart(2, '0');
    const mStr = String(parseInt(minute || '0', 10)).padStart(2, '0');
    return `${hStr}:${mStr}`;
  };
  const handleTimePartChange = (medIndex: number, timeIndex: number, part: 'hour' | 'minute' | 'ampm', value: string) => {
    const current = ((medicines[medIndex].timings as string[] | undefined) || ['08:00'])[timeIndex];
    const parsed = parse24To12(current || '08:00');
    const next = { hour12: part === 'hour' ? value : parsed.hour12, minute: part === 'minute' ? value : parsed.minute, ampm: (part === 'ampm' ? value : parsed.ampm) as 'AM' | 'PM' };
    const new24 = format12To24(next.hour12, next.minute, next.ampm);
    const updated = [...medicines];
    const timings = [ ...(((updated[medIndex].timings as string[] | undefined) || [])) ];
    timings[timeIndex] = new24;
    updated[medIndex] = { ...updated[medIndex], timings };
    setMedicines(updated);
  };

  const save = () => {
    if (!condition.trim() || medicines.some(m => !m.name || !m.dosage || !m.frequency)) {
      alert('Fill condition and all medicine fields.');
      return;
    }
    // Determine course end date from medicines' selected end dates (latest among them)
    const endDateISOValues = medicines
      .map(m => (m as any).endDateISO as string | undefined)
      .filter(Boolean) as string[];
    let trackEndDate: Date | undefined = undefined;
    if (endDateISOValues.length > 0) {
      const latestISO = endDateISOValues.reduce((max, cur) => (cur > max ? cur : max));
      trackEndDate = new Date(latestISO);
    }
    const updated: MedicineTrack = {
      ...track,
      condition,
      medicines: medicines.map(m => ({
        id: (m as any).id || Date.now().toString() + Math.random(),
        name: m.name!,
        dosage: m.dosage!,
        frequency: m.frequency!,
        timings: (m.timings || []).filter(Boolean) as string[],
        instructions: m.instructions,
        ...(m as any).endDateISO ? { endDate: new Date((m as any).endDateISO) } : {},
      })),
      ...(trackEndDate ? { endDate: trackEndDate } : {}),
      updatedAt: new Date(),
    };
    dispatch({ type: 'UPDATE_TRACK', payload: updated });
    alert('Prescription updated.');
    navigate(-1);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Edit Prescription</h1>
          <p className="text-gray-600 dark:text-gray-300">Patient: {track.patientId} • Started {format(new Date(track.startDate), 'PP')}</p>
        </div>
        <div className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Condition / Track Name</label>
            <input value={condition} onChange={(e) => setCondition(e.target.value)} className="w-full h-12 px-3 border rounded" />
          </div>
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Medicines</h2>
            <button onClick={addMedicine} className="px-4 py-2 bg-blue-600 text-white rounded-lg">Add Medicine</button>
          </div>
          {medicines.map((m, idx) => (
            <div key={idx} className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2"><Pill className="w-4 h-4 text-blue-600" /><span className="font-medium">Medicine {idx + 1}</span></div>
                {medicines.length > 1 && <button onClick={() => removeMedicine(idx)} className="text-red-600 flex items-center space-x-1"><X className="w-3 h-3" /><span>Remove</span></button>}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
                <select value={m.name || ''} onChange={(e) => updateMedicine(idx, 'name', e.target.value)} className="h-12 px-3 border rounded dark:bg-gray-700 dark:text-white dark:border-gray-600">
                  <option value="">Select medicine</option>
                  {['Metformin','Atorvastatin','Amlodipine','Losartan','Omeprazole','Paracetamol','Azithromycin'].map(opt => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
                <input placeholder="Dosage" value={m.dosage || ''} onChange={(e) => updateMedicine(idx, 'dosage', e.target.value)} className="h-12 px-3 border rounded dark:bg-gray-700 dark:text-white dark:border-gray-600" />
                <DurationSelector startDateISO={format(new Date(track.startDate), 'yyyy-MM-dd')} endDateISO={(m as any).endDateISO || ''} onEndDateChange={(iso) => updateMedicine(idx, 'endDateISO' as any, iso)} variant="compact" />
              </div>
              <select value={m.frequency || ''} onChange={(e) => updateMedicine(idx, 'frequency', e.target.value)} className="h-12 px-3 border rounded dark:bg-gray-700 dark:text-white dark:border-gray-600">
                <option value="">Select frequency</option>
                <option value="Once daily">Once daily</option>
                <option value="Twice daily">Twice daily</option>
                <option value="Three times daily">Three times daily</option>
                <option value="As needed">As needed</option>
              </select>
              {!(String(m.frequency || '').toLowerCase().includes('as needed')) && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Daily Timings</label>
                    <button onClick={() => updateMedicine(idx, 'timings' as any, [ ...(((m.timings as string[] | undefined) || [])), '08:00'])} className="flex items-center space-x-1 text-blue-700 bg-blue-50 border border-blue-200 px-3 py-1 rounded-full hover:bg-blue-100"><Clock className="w-4 h-4" /><span>Add Time</span></button>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                    {((m.timings as string[] | undefined) || ['08:00']).map((timing, timeIndex) => {
                      const { hour12, minute, ampm } = parse24To12(timing);
                      return (
                        <div key={timeIndex} className="w-full pl-3 pr-3 py-2 border-2 border-gray-200 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-800 focus-within:ring-1 focus-within:ring-blue-500 focus-within:border-transparent text-sm flex items-center space-x-2">
                          <select value={hour12} onChange={(e) => handleTimePartChange(idx, timeIndex, 'hour', e.target.value)} className="px-2 py-1 border border-gray-300 dark:border-gray-600 rounded text-sm dark:bg-gray-700 dark:text-white">
                            {Array.from({ length: 12 }, (_, i) => String(i + 1)).map(h => (
                              <option key={h} value={h}>{h}</option>
                            ))}
                          </select>
                          <span className="text-gray-500">:</span>
                          <select value={minute} onChange={(e) => handleTimePartChange(idx, timeIndex, 'minute', e.target.value)} className="px-2 py-1 border border-gray-300 dark:border-gray-600 rounded text-sm dark:bg-gray-700 dark:text-white">
                            {['00','15','30','45'].map(mn => (
                              <option key={mn} value={mn}>{mn}</option>
                            ))}
                          </select>
                          <select value={ampm} onChange={(e) => handleTimePartChange(idx, timeIndex, 'ampm', e.target.value)} className="px-2 py-1 border border-gray-300 dark:border-gray-600 rounded text-sm dark:bg-gray-700 dark:text-white">
                            <option value="AM">AM</option>
                            <option value="PM">PM</option>
                          </select>
                          {(((m.timings as string[] | undefined) || []).length > 1) && (
                            <button onClick={() => updateMedicine(idx, 'timings' as any, (m.timings || []).filter((_, i) => i !== timeIndex))} className="p-1 text-red-500 hover:text-red-700"><X className="w-3 h-3" /></button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
              <input placeholder="Instructions" value={m.instructions || ''} onChange={(e) => updateMedicine(idx, 'instructions', e.target.value)} className="w-full px-3 py-2 border rounded dark:bg-gray-700 dark:text-white dark:border-gray-600" />
            </div>
          ))}
          <div className="flex justify-between">
            <button onClick={() => { if (medicines.length > 0) removeMedicine(medicines.length - 1); }} className="px-6 py-3 bg-red-600 text-white rounded-lg">Delete Medicine</button>
            <button onClick={save} className="px-6 py-3 bg-green-600 text-white rounded-lg">Save Changes</button>
          </div>
        </div>
      </div>
    </div>
  );
}


