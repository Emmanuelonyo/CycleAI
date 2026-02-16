import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Droplet, Check } from 'lucide-react';
import { useCycleStore } from '@/stores/cycleStore';
import { type Symptom, type Mood, SYMPTOM_LABELS, MOOD_LABELS, FLOW_LABELS, type PeriodLog } from '@/types';
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';

export function LogModal() {
  const { selectedDate, setSelectedDate, logs, logDay, updateLog, startPeriod, cycles } = useCycleStore();
  
  const existingLog = selectedDate ? logs.find(l => l.date === selectedDate) : null;
  
  const [flowIntensity, setFlowIntensity] = useState<PeriodLog['flowIntensity']>(
    existingLog?.flowIntensity || 'medium'
  );
  const [selectedSymptoms, setSelectedSymptoms] = useState<Symptom[]>(
    existingLog?.symptoms || []
  );
  const [selectedMood, setSelectedMood] = useState<Mood | null>(
    existingLog?.mood || null
  );
  const [notes, setNotes] = useState(existingLog?.notes || '');
  const [isPeriodDay, setIsPeriodDay] = useState(!!existingLog);

  if (!selectedDate) return null;

  const handleClose = () => {
    setSelectedDate(null);
  };

  const toggleSymptom = (symptom: Symptom) => {
    setSelectedSymptoms(prev => 
      prev.includes(symptom)
        ? prev.filter(s => s !== symptom)
        : [...prev, symptom]
    );
  };

  const handleSave = async () => {
    if (isPeriodDay) {
      // Check if this should start a new period
      const currentCycle = cycles.find(c => c.endDate === null);
      const isNewPeriod = !currentCycle || 
        (new Date(selectedDate).getTime() - new Date(currentCycle.startDate).getTime()) > (35 * 24 * 60 * 60 * 1000);
      
      if (isNewPeriod) {
        await startPeriod(selectedDate);
      }
    }

    if (existingLog) {
      await updateLog(existingLog.id, {
        flowIntensity,
        symptoms: selectedSymptoms,
        mood: selectedMood,
        notes,
      });
    } else if (isPeriodDay) {
      await logDay({
        date: selectedDate,
        flowIntensity,
        symptoms: selectedSymptoms,
        mood: selectedMood,
        notes,
      });
    }

    handleClose();
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-end justify-center sm:items-center"
        onClick={handleClose}
      >
        <motion.div
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          className="w-full max-w-lg bg-surface rounded-t-3xl sm:rounded-3xl p-6 max-h-[85vh] overflow-y-auto"
          onClick={e => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl font-bold">
                {format(parseISO(selectedDate), 'EEEE, MMMM d')}
              </h2>
              <p className="text-sm text-gray-400">
                {existingLog ? 'Edit log' : 'Log your day'}
              </p>
            </div>
            <button
              onClick={handleClose}
              className="p-2 rounded-full hover:bg-surface-light transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Period toggle */}
          <div className="mb-6">
            <button
              onClick={() => setIsPeriodDay(!isPeriodDay)}
              className={cn(
                'w-full p-4 rounded-xl border-2 flex items-center justify-center gap-3 transition-all',
                isPeriodDay
                  ? 'border-red-500 bg-red-500/20 text-red-400'
                  : 'border-gray-600 hover:border-gray-500'
              )}
            >
              <Droplet className={cn('w-6 h-6', isPeriodDay && 'fill-red-400')} />
              <span className="font-semibold">
                {isPeriodDay ? 'Period Day' : 'Mark as Period Day'}
              </span>
            </button>
          </div>

          {/* Flow intensity (only if period day) */}
          {isPeriodDay && (
            <div className="mb-6">
              <h3 className="text-sm font-medium text-gray-400 mb-3">Flow Intensity</h3>
              <div className="grid grid-cols-4 gap-2">
                {(Object.keys(FLOW_LABELS) as PeriodLog['flowIntensity'][]).map(flow => (
                  <button
                    key={flow}
                    onClick={() => setFlowIntensity(flow)}
                    className={cn(
                      'p-3 rounded-xl border-2 text-center transition-all',
                      flowIntensity === flow
                        ? 'border-red-500 bg-red-500/20'
                        : 'border-gray-600 hover:border-gray-500'
                    )}
                  >
                    <div 
                      className="w-4 h-4 rounded-full mx-auto mb-1"
                      style={{ backgroundColor: FLOW_LABELS[flow].color }}
                    />
                    <span className="text-xs">{FLOW_LABELS[flow].label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Symptoms */}
          <div className="mb-6">
            <h3 className="text-sm font-medium text-gray-400 mb-3">Symptoms</h3>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(SYMPTOM_LABELS) as Symptom[]).map(symptom => (
                <button
                  key={symptom}
                  onClick={() => toggleSymptom(symptom)}
                  className={cn(
                    'px-3 py-2 rounded-full text-sm border transition-all',
                    selectedSymptoms.includes(symptom)
                      ? 'border-primary bg-primary/20 text-primary-light'
                      : 'border-gray-600 hover:border-gray-500'
                  )}
                >
                  {selectedSymptoms.includes(symptom) && (
                    <Check className="w-3 h-3 inline mr-1" />
                  )}
                  {SYMPTOM_LABELS[symptom]}
                </button>
              ))}
            </div>
          </div>

          {/* Mood */}
          <div className="mb-6">
            <h3 className="text-sm font-medium text-gray-400 mb-3">Mood</h3>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(MOOD_LABELS) as Mood[]).map(mood => (
                <button
                  key={mood}
                  onClick={() => setSelectedMood(selectedMood === mood ? null : mood)}
                  className={cn(
                    'px-3 py-2 rounded-full text-sm border transition-all',
                    selectedMood === mood
                      ? 'border-accent bg-accent/20 text-accent-light'
                      : 'border-gray-600 hover:border-gray-500'
                  )}
                >
                  {MOOD_LABELS[mood].emoji} {MOOD_LABELS[mood].label}
                </button>
              ))}
            </div>
          </div>

          {/* Notes */}
          <div className="mb-6">
            <h3 className="text-sm font-medium text-gray-400 mb-3">Notes</h3>
            <textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="Any other observations..."
              className="w-full p-4 rounded-xl bg-surface-light border border-gray-600 focus:border-primary focus:outline-none resize-none h-24"
            />
          </div>

          {/* Save button */}
          <button
            onClick={handleSave}
            className="btn-primary w-full text-lg"
          >
            Save
          </button>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
