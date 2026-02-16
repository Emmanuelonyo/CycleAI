import { motion } from 'framer-motion';
import { useCycleStore } from '@/stores/cycleStore';
import { PHASE_INFO } from '@/types';
import { format, parseISO, differenceInDays } from 'date-fns';

export function CycleRing() {
  const { prediction, stats } = useCycleStore();

  if (!prediction) {
    return (
      <div className="flex flex-col items-center justify-center py-8">
        <div className="relative w-64 h-64">
          <svg className="w-full h-full" viewBox="0 0 200 200">
            <circle
              cx="100"
              cy="100"
              r="90"
              fill="none"
              stroke="var(--surface-light)"
              strokeWidth="12"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <p className="text-2xl font-bold">No Data</p>
            <p className="text-sm text-gray-400 mt-1">Log your period to start</p>
          </div>
        </div>
      </div>
    );
  }

  const cycleLength = stats?.averageCycleLength || 28;
  const currentDay = prediction.cycleDay;
  const progress = Math.min((currentDay / cycleLength) * 100, 100);
  const phase = PHASE_INFO[prediction.currentPhase];

  // Calculate stroke dasharray for progress
  const circumference = 2 * Math.PI * 90;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  const daysUntilPeriod = differenceInDays(
    parseISO(prediction.nextPeriodStart),
    new Date()
  );

  return (
    <div className="flex flex-col items-center justify-center py-4">
      <div className="relative w-64 h-64">
        {/* Background circle */}
        <svg className="w-full h-full -rotate-90" viewBox="0 0 200 200">
          <circle
            cx="100"
            cy="100"
            r="90"
            fill="none"
            stroke="var(--surface-light)"
            strokeWidth="12"
          />
          {/* Progress arc */}
          <motion.circle
            cx="100"
            cy="100"
            r="90"
            fill="none"
            stroke={phase.color}
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset }}
            transition={{ duration: 1, ease: 'easeOut' }}
          />
        </svg>

        {/* Center content */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.3 }}
          >
            <p className="text-sm text-gray-400 uppercase tracking-wider">Day</p>
            <p className="text-5xl font-bold" style={{ color: phase.color }}>
              {currentDay}
            </p>
            <p className="text-lg font-medium mt-1">{phase.label}</p>
          </motion.div>
        </div>

        {/* Phase indicator dots */}
        <div className="absolute inset-0">
          {[0, 25, 50, 75].map((percent, i) => {
            const angle = (percent / 100) * 360 - 90;
            const x = 100 + 90 * Math.cos((angle * Math.PI) / 180);
            const y = 100 + 90 * Math.sin((angle * Math.PI) / 180);
            return (
              <div
                key={i}
                className="absolute w-3 h-3 rounded-full bg-surface-light"
                style={{
                  left: `${(x / 200) * 100}%`,
                  top: `${(y / 200) * 100}%`,
                  transform: 'translate(-50%, -50%)',
                }}
              />
            );
          })}
        </div>
      </div>

      {/* Info below ring */}
      <motion.div
        className="mt-6 text-center"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
      >
        {daysUntilPeriod > 0 ? (
          <>
            <p className="text-lg">
              <span className="font-semibold text-primary-light">
                {daysUntilPeriod} day{daysUntilPeriod !== 1 ? 's' : ''}
              </span>{' '}
              until next period
            </p>
            <p className="text-sm text-gray-400 mt-1">
              Expected {format(parseISO(prediction.nextPeriodStart), 'MMM d')}
            </p>
          </>
        ) : daysUntilPeriod === 0 ? (
          <p className="text-lg text-accent">Period expected today</p>
        ) : (
          <p className="text-lg">
            Period is{' '}
            <span className="font-semibold text-accent">
              {Math.abs(daysUntilPeriod)} day{Math.abs(daysUntilPeriod) !== 1 ? 's' : ''}
            </span>{' '}
            late
          </p>
        )}
        
        <p className="text-xs text-gray-500 mt-2">
          {Math.round(prediction.confidence * 100)}% confidence
        </p>
      </motion.div>
    </div>
  );
}
