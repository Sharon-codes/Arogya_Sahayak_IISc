import React, { useMemo } from 'react';

interface DurationSelectorProps {
  startDateISO: string; // 'yyyy-MM-dd'
  onEndDateChange: (endDateISO: string) => void;
  endDateISO?: string;
  variant?: 'default' | 'compact';
}

export function DurationSelector({ startDateISO, onEndDateChange, endDateISO, variant = 'default' }: DurationSelectorProps) {
  const options = useMemo(() => (
    [
      { label: 'No end date', days: 0 },
      { label: '3 days', days: 3 },
      { label: '5 days', days: 5 },
      { label: '7 days', days: 7 },
      { label: '10 days', days: 10 },
      { label: '14 days', days: 14 },
      { label: '1 week', days: 7 },
      { label: '2 weeks', days: 14 },
      { label: '4 weeks', days: 28 },
      { label: '6 weeks', days: 42 },
      { label: '8 weeks', days: 56 },
      { label: '1 month', days: 30 },
      { label: '2 months', days: 60 },
      { label: '3 months', days: 90 },
      { label: '6 months', days: 180 },
    ]
  ), []);

  const computeEndDate = (days: number) => {
    if (!startDateISO) return '';
    if (days <= 0) return '';
    const [y, m, d] = startDateISO.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    // Subtract 1 so a 7-day course starting today ends 6 days later inclusively
    dt.setDate(dt.getDate() + days - 1);
    const iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    return iso;
  };

  const handleSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const days = parseInt(e.target.value, 10);
    const iso = computeEndDate(days);
    onEndDateChange(iso);
  };

  if (variant === 'compact') {
    return (
      <div className="grid grid-cols-2 gap-2">
        <select onChange={handleSelect} className="w-full h-12 px-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg">
          <option value="0">Duration</option>
          {options.map(opt => (
            <option key={opt.label} value={opt.days}>{opt.label}</option>
          ))}
        </select>
        <input aria-label="End Date (auto)" type="date" value={endDateISO || ''} onChange={(e) => onEndDateChange(e.target.value)} className="w-full h-12 px-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg" />
      </div>
    );
  }

  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Duration</label>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
        <select onChange={handleSelect} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg">
          <option value="0">Select duration</option>
          {options.map(opt => (
            <option key={opt.label} value={opt.days}>{opt.label}</option>
          ))}
        </select>
        <div>
          <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">End Date (auto)</label>
          <input type="date" value={endDateISO || ''} onChange={(e) => onEndDateChange(e.target.value)} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg" />
        </div>
      </div>
      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Pick a duration or fine-tune the end date.</p>
    </div>
  );
}



