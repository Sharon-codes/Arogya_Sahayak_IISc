import React, { useEffect, useState } from 'react';
import { Plus, X, Clock, Pill, User, StickyNote } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { MedicineTrack, Medicine } from '../../types';
import { format } from 'date-fns';
import { DurationSelector } from '../Tracks/DurationSelector';
import { commonMedicines } from '../../data/commonMedicines';
import { useNavigate, useSearchParams } from 'react-router-dom';

export function AddTrackView() {
  const { state, dispatch } = useApp();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  
  const doctor = state.doctors.find(d => d.id === state.user?.id);
  const doctorPatientIds = doctor?.patients || [];
  const patientOptions = state.users.filter(u => u.userType === 'patient' && doctorPatientIds.includes(u.id));

  const [patientId, setPatientId] = useState('');
  const [condition, setCondition] = useState('');
  const [startDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [notes, setNotes] = useState('');
  const [medicines, setMedicines] = useState<Partial<Medicine>[]>([
    { name: '', dosage: '', frequency: '', timings: ['08:00'], instructions: '' },
  ]);

  const addMedicine = () => setMedicines([...medicines, { name: '', dosage: '', frequency: '', timings: ['08:00'], instructions: '' }]);
  const removeMedicine = (index: number) => { if (medicines.length > 1) setMedicines(medicines.filter((_, i) => i !== index)); };
  const updateMedicine = (index: number, field: keyof Medicine, value: any) => {
    const updated = [...medicines];
    updated[index] = { ...updated[index], [field]: value };
    setMedicines(updated);
  };
  const addTiming = (medIndex: number) => {
    const updated = [...medicines];
    updated[medIndex] = { ...updated[medIndex], timings: [...(updated[medIndex].timings || []), ''] };
    setMedicines(updated);
  };
  const removeTiming = (medIndex: number, timeIndex: number) => {
    const updated = [...medicines];
    const timings = updated[medIndex].timings || [];
    if (timings.length > 1) {
      updated[medIndex] = { ...updated[medIndex], timings: timings.filter((_, i) => i !== timeIndex) };
      setMedicines(updated);
    }
  };
  const updateTiming = (medIndex: number, timeIndex: number, value: string) => {
    const updated = [...medicines];
    const timings = [...(updated[medIndex].timings || [])];
    timings[timeIndex] = value;
    updated[medIndex] = { ...updated[medIndex], timings };
    setMedicines(updated);
  };

  // Time helpers: convert between 24h 'HH:mm' and 12h parts
  const parse24To12 = (time: string) => {
    if (!time || !/^\d{2}:\d{2}$/.test(time)) return { hour12: '8', minute: '00', ampm: 'AM' };
    const [hStr, mStr] = time.split(':');
    let h = parseInt(hStr, 10);
    const ampm = h >= 12 ? 'PM' : 'AM';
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

  const handleTimePartChange = (
    medIndex: number,
    timeIndex: number,
    part: 'hour' | 'minute' | 'ampm',
    value: string
  ) => {
    const current = (medicines[medIndex].timings || [])[timeIndex] || '08:00';
    const parsed = parse24To12(current);
    const next = {
      hour12: part === 'hour' ? value : parsed.hour12,
      minute: part === 'minute' ? value : parsed.minute,
      ampm: (part === 'ampm' ? value : parsed.ampm) as 'AM' | 'PM',
    };
    const new24 = format12To24(next.hour12, next.minute, next.ampm);
    updateTiming(medIndex, timeIndex, new24);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!condition || !patientId || medicines.some(med => !med.name || !med.dosage || !med.frequency)) {
      alert('Please fill in all required fields, including patient, condition, and medicine details.');
      return;
    }

    // Determine course end date from medicines' selected durations (latest among them)
    const endDateISOValues = medicines
      .map(m => (m as any).endDateISO as string | undefined)
      .filter(Boolean) as string[];
    let trackEndDate: Date | undefined = undefined;
    if (endDateISOValues.length > 0) {
      const latestISO = endDateISOValues.reduce((max, cur) => (cur > max ? cur : max));
      trackEndDate = new Date(latestISO);
    }

    const track: MedicineTrack = {
      id: Date.now().toString(),
      patientId,
      condition,
      startDate: new Date(startDate),
      ...(trackEndDate ? { endDate: trackEndDate } : {}),
      isActive: true,
      completionRate: 0,
      medicines: medicines.map(med => ({
        id: Date.now().toString() + Math.random(),
        name: med.name!,
        dosage: med.dosage!,
        frequency: med.frequency!,
        timings: med.timings!.filter(timing => timing),
        instructions: med.instructions,
        ...(med as any).endDateISO ? { endDate: new Date((med as any).endDateISO) } : {},
      })),
      assignedBy: state.user!.id,
      notes,
      updatedAt: new Date(),
    };

    dispatch({ type: 'ADD_TRACK', payload: track });
    alert('Prescription track created successfully!');
    navigate('/tracks');
  };

  useEffect(() => {
    const qpPatient = searchParams.get('patientId');
    const qpNotes = searchParams.get('notes');
    if (qpPatient) setPatientId(qpPatient);
    if (qpNotes) setNotes(qpNotes);
  }, [searchParams]);

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg">
      <div className="p-6 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg">
            <Plus className="w-6 h-6 text-green-600 dark:text-green-300" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Create New Prescription</h1>
            <p className="text-gray-600 dark:text-gray-300">Assign a new medication track to a patient</p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-8">
        <div className="space-y-6">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Track Information</h2>
          
          <div>
            <label htmlFor="patient" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Select Patient *
            </label>
            <div className="relative">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
              <select
                id="patient"
                required
                value={patientId}
                onChange={(e) => setPatientId(e.target.value)}
                className="w-full pl-12 pr-4 py-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-lg"
              >
                <option value="">-- Choose a patient --</option>
                {patientOptions.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.id})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="condition" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Health Condition / Track Name *
            </label>
            <input id="condition" type="text" required value={condition} onChange={(e) => setCondition(e.target.value)} className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-lg" placeholder="e.g., Hypertension, Post-Op Knee Recovery" />
          </div>

          {/* Start date removed from Track Information as requested */}

          <div>
            <label htmlFor="notes" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Surgery Details / General Notes
            </label>
            <div className="relative">
              <StickyNote className="absolute left-4 top-4 h-5 w-5 text-gray-400" />
              <textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} className="w-full pl-12 pr-4 py-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-lg" placeholder="e.g., Right knee arthroscopy on Jan 15, 2025. Follow up in 2 weeks."></textarea>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">Medications</h2>
            <button type="button" onClick={addMedicine} className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"><Plus className="w-4 h-4" /><span>Add Medicine</span></button>
          </div>
          {medicines.map((medicine, medIndex) => (
            <div key={medIndex} className="p-6 border-2 border-gray-200 rounded-xl space-y-4">
              <div className="flex items-center justify-between"><div className="flex items-center space-x-2"><Pill className="w-5 h-5 text-blue-600" /><h3 className="font-medium text-gray-900">Medicine {medIndex + 1}</h3></div>{medicines.length > 1 && (<button type="button" onClick={() => removeMedicine(medIndex)} className="p-1 text-red-500 hover:text-red-700 transition-colors"><X className="w-5 h-5" /></button>)}</div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Medicine Name *</label>
                    <input list="medicines-list" type="text" required value={medicine.name || ''} onChange={(e) => updateMedicine(medIndex, 'name', e.target.value)} className="w-full h-12 px-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" placeholder="e.g., Metformin" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Dosage *</label>
                    <input type="text" required value={medicine.dosage || ''} onChange={(e) => updateMedicine(medIndex, 'dosage', e.target.value)} className="w-full h-12 px-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" placeholder="e.g., 500mg" />
                  </div>
                </div>
                <div className="md:col-span-1">
                  <DurationSelector startDateISO={startDate} endDateISO={(medicine as any).endDateISO || ''} onEndDateChange={(iso) => updateMedicine(medIndex, 'endDateISO' as any, iso)} variant="compact" />
                </div>
              </div>
              <datalist id="medicines-list">
                {commonMedicines.map(med => <option key={med} value={med} />)}
              </datalist>
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Frequency *</label><select required value={medicine.frequency || ''} onChange={(e) => {
                const value = e.target.value;
                setMedicines(prev => {
                  const next = [...prev];
                  const current = next[medIndex] || {};
                  // Auto-adjust timings count based on frequency
                  let count = 1;
                  const lower = value.toLowerCase();
                  if (lower.includes('twice')) count = 2;
                  else if (lower.includes('three')) count = 3;
                  else if (lower.includes('once')) count = 1;
                  if (!lower.includes('as needed')) {
                    const currentTimings = (current.timings as string[] | undefined) || [];
                    const newTimings = Array.from({ length: count }, (_, i) => currentTimings[i] || '08:00');
                    next[medIndex] = { ...current, frequency: value, timings: newTimings };
                  } else {
                    next[medIndex] = { ...current, frequency: value, timings: [] };
                  }
                  return next;
                });
              }} className="w-full h-12 px-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"><option value="">Select frequency</option><option value="Once daily">Once daily</option><option value="Twice daily">Twice daily</option><option value="Three times daily">Three times daily</option><option value="As needed">As needed</option></select></div>
              <div>
                {!((medicine.frequency || '').toLowerCase().includes('as needed')) && (
                  <>
                    <div className="flex items-center justify-between mb-2"><label className="block text-sm font-medium text-gray-700">Daily Timings *</label><button type="button" onClick={() => addTiming(medIndex)} className="flex items-center space-x-1 text-sm text-blue-700 bg-blue-50 border border-blue-200 px-3 py-1 rounded-full hover:bg-blue-100"><Clock className="w-4 h-4" /><span>Add Time</span></button></div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  {(medicine.timings || ['']).map((timing, timeIndex) => (
                    <div key={timeIndex} className="w-full pl-3 pr-3 py-2 border-2 border-gray-200 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-800 focus-within:ring-1 focus-within:ring-blue-500 focus-within:border-transparent text-sm flex items-center space-x-2">
                      {(() => {
                        const { hour12, minute, ampm } = parse24To12(timing);
                        return (
                          <>
                            <select value={hour12} onChange={(e) => handleTimePartChange(medIndex, timeIndex, 'hour', e.target.value)} className="px-2 py-1 border border-gray-300 dark:border-gray-600 rounded text-sm dark:bg-gray-700 dark:text-white">
                              {Array.from({ length: 12 }, (_, i) => String(i + 1)).map(h => (
                                <option key={h} value={h}>{h}</option>
                              ))}
                            </select>
                            <span className="text-gray-500">:</span>
                            <select value={minute} onChange={(e) => handleTimePartChange(medIndex, timeIndex, 'minute', e.target.value)} className="px-2 py-1 border border-gray-300 dark:border-gray-600 rounded text-sm dark:bg-gray-700 dark:text-white">
                              {['00','15','30','45'].map(m => (
                                <option key={m} value={m}>{m}</option>
                              ))}
                            </select>
                            <select value={ampm} onChange={(e) => handleTimePartChange(medIndex, timeIndex, 'ampm', e.target.value)} className="px-2 py-1 border border-gray-300 dark:border-gray-600 rounded text-sm dark:bg-gray-700 dark:text-white">
                              <option value="AM">AM</option>
                              <option value="PM">PM</option>
                            </select>
                          </>
                        );
                      })()}
                      {(medicine.timings || []).length > 1 && (
                        <button type="button" title="Remove time" onClick={() => removeTiming(medIndex, timeIndex)} className="p-1 text-red-500 hover:text-red-700 transition-colors"><X className="w-3 h-3" /></button>
                      )}
                    </div>
                  ))}
                    </div>
                  </>
                )}
              </div>
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Instructions (Optional)</label><textarea value={medicine.instructions || ''} onChange={(e) => updateMedicine(medIndex, 'instructions', e.target.value)} rows={2} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" placeholder="e.g., Take with food" /></div>
            </div>
          ))}
        </div>
        <div className="flex justify-end"><button type="submit" className="px-8 py-3 bg-green-600 text-white rounded-lg text-lg font-medium hover:bg-green-700 transition-colors">Create Prescription</button></div>
      </form>
    </div>
  );
}
