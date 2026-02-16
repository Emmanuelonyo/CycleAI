import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useCycleStore } from '@/stores/cycleStore';
import { getCalendarDays, type CalendarDay } from '@/lib/predictions';
import { format, addMonths, subMonths } from 'date-fns';
import { cn } from '@/lib/utils';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function Calendar() {
  const { 
    logs, 
    prediction, 
    currentMonth, 
    setCurrentMonth, 
    setSelectedDate,
    settings 
  } = useCycleStore();

  const currentDate = new Date(currentMonth.year, currentMonth.month, 1);

  const days = getCalendarDays(
    currentMonth.year,
    currentMonth.month,
    logs,
    prediction,
    settings.firstDayOfWeek
  );

  const goToPrevMonth = () => {
    const prev = subMonths(currentDate, 1);
    setCurrentMonth(prev.getFullYear(), prev.getMonth());
  };

  const goToNextMonth = () => {
    const next = addMonths(currentDate, 1);
    setCurrentMonth(next.getFullYear(), next.getMonth());
  };

  const handleDayClick = (day: CalendarDay) => {
    setSelectedDate(day.date);
  };

  return (
    <div className="card">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={goToPrevMonth}
          className="p-2 rounded-lg hover:bg-surface-light transition-colors"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        
        <h3 className="text-lg font-semibold">
          {format(currentDate, 'MMMM yyyy')}
        </h3>
        
        <button
          onClick={goToNextMonth}
          className="p-2 rounded-lg hover:bg-surface-light transition-colors"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Weekday headers */}
      <div className="grid grid-cols-7 gap-1 mb-2">
        {WEEKDAYS.map(day => (
          <div key={day} className="text-center text-xs text-gray-500 py-1">
            {day}
          </div>
        ))}
      </div>

      {/* Days grid */}
      <div className="grid grid-cols-7 gap-1">
        <AnimatePresence mode="wait">
          {days.map((day, index) => (
            <motion.button
              key={day.date}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: index * 0.01 }}
              onClick={() => handleDayClick(day)}
              className={cn(
                'aspect-square rounded-lg flex flex-col items-center justify-center relative transition-all',
                !day.isCurrentMonth && 'opacity-30',
                day.isToday && 'ring-2 ring-primary',
                day.isPeriod && 'bg-red-500/20',
                day.isPredictedPeriod && !day.isPeriod && 'bg-red-500/10 border border-dashed border-red-400/50',
                day.isFertile && !day.isPeriod && 'bg-green-500/10',
                day.isOvulation && 'bg-green-500/20',
                'hover:bg-surface-light'
              )}
            >
              <span className={cn(
                'text-sm',
                day.isToday && 'font-bold text-primary',
                day.isPeriod && 'font-semibold text-red-400'
              )}>
                {day.dayOfMonth}
              </span>
              
              {/* Indicators */}
              <div className="flex gap-0.5 mt-0.5">
                {day.isPeriod && (
                  <div className="w-1.5 h-1.5 rounded-full bg-red-500" />
                )}
                {day.isFertile && !day.isPeriod && (
                  <div className="w-1.5 h-1.5 rounded-full bg-green-500" />
                )}
                {day.isOvulation && (
                  <div className="w-1.5 h-1.5 rounded-full bg-yellow-500" />
                )}
              </div>
            </motion.button>
          ))}
        </AnimatePresence>
      </div>

      {/* Legend */}
      <div className="flex items-center justify-center gap-4 mt-4 text-xs text-gray-400">
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 rounded-full bg-red-500" />
          <span>Period</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 rounded-full bg-green-500" />
          <span>Fertile</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 rounded-full bg-yellow-500" />
          <span>Ovulation</span>
        </div>
      </div>
    </div>
  );
}
