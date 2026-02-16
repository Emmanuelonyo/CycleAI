/**
 * AI-Powered Cycle Prediction Engine
 * 
 * Uses historical data to predict:
 * - Next period start date
 * - Ovulation window
 * - Cycle patterns
 */

import type { 
  Cycle, 
  CyclePrediction, 
  CycleStats, 
  CyclePhase,
  Insight,
  PeriodLog,
  Symptom 
} from '@/types';
import { 
  addDays, 
  differenceInDays, 
  format, 
  parseISO, 
  isWithinInterval,
  startOfDay 
} from 'date-fns';

// ============================================================
// CYCLE STATISTICS
// ============================================================

export function calculateCycleStats(cycles: Cycle[]): CycleStats {
  const completeCycles = cycles.filter(c => c.length !== null && c.length > 0);
  
  if (completeCycles.length === 0) {
    return {
      averageCycleLength: 28,
      averagePeriodLength: 5,
      shortestCycle: 28,
      longestCycle: 28,
      cycleVariation: 0,
      totalCycles: 0,
      lastPeriodStart: cycles[0]?.startDate || null,
    };
  }

  const cycleLengths = completeCycles.map(c => c.length!);
  const periodLengths = completeCycles.map(c => c.periodLength);

  const avgCycle = cycleLengths.reduce((a, b) => a + b, 0) / cycleLengths.length;
  const avgPeriod = periodLengths.reduce((a, b) => a + b, 0) / periodLengths.length;

  // Standard deviation for cycle variation
  const variance = cycleLengths.reduce((sum, len) => sum + Math.pow(len - avgCycle, 2), 0) / cycleLengths.length;
  const stdDev = Math.sqrt(variance);

  return {
    averageCycleLength: Math.round(avgCycle),
    averagePeriodLength: Math.round(avgPeriod),
    shortestCycle: Math.min(...cycleLengths),
    longestCycle: Math.max(...cycleLengths),
    cycleVariation: Math.round(stdDev * 10) / 10,
    totalCycles: completeCycles.length,
    lastPeriodStart: cycles[0]?.startDate || null,
  };
}

// ============================================================
// CYCLE PREDICTION
// ============================================================

export function predictCycle(
  cycles: Cycle[],
  settings: { cycleLength: number; periodLength: number; lutealPhaseLength: number }
): CyclePrediction | null {
  if (cycles.length === 0) {
    return null;
  }

  const stats = calculateCycleStats(cycles);
  const latestCycle = cycles[0];
  const lastPeriodStart = parseISO(latestCycle.startDate);
  const today = startOfDay(new Date());

  // Use weighted average: more recent cycles have higher weight
  const predictedCycleLength = calculateWeightedAverage(cycles, settings.cycleLength);
  const predictedPeriodLength = stats.averagePeriodLength || settings.periodLength;

  // Luteal phase is typically consistent (12-14 days)
  // Ovulation = Cycle length - Luteal phase length
  const lutealLength = settings.lutealPhaseLength;
  const ovulationDay = predictedCycleLength - lutealLength;

  // Calculate dates
  const nextPeriodStart = addDays(lastPeriodStart, predictedCycleLength);
  const nextPeriodEnd = addDays(nextPeriodStart, predictedPeriodLength - 1);
  const ovulationDate = addDays(lastPeriodStart, ovulationDay);
  const fertileWindowStart = addDays(ovulationDate, -5); // 5 days before ovulation
  const fertileWindowEnd = addDays(ovulationDate, 1); // 1 day after ovulation

  // Current cycle day
  const cycleDay = differenceInDays(today, lastPeriodStart) + 1;

  // Calculate confidence based on data quality
  const confidence = calculateConfidence(cycles, stats);

  // Determine current phase
  const currentPhase = determinePhase(cycleDay, predictedPeriodLength, ovulationDay);

  return {
    nextPeriodStart: format(nextPeriodStart, 'yyyy-MM-dd'),
    nextPeriodEnd: format(nextPeriodEnd, 'yyyy-MM-dd'),
    ovulationDate: format(ovulationDate, 'yyyy-MM-dd'),
    fertileWindowStart: format(fertileWindowStart, 'yyyy-MM-dd'),
    fertileWindowEnd: format(fertileWindowEnd, 'yyyy-MM-dd'),
    confidence,
    cycleDay: Math.max(1, cycleDay),
    currentPhase,
  };
}

function calculateWeightedAverage(cycles: Cycle[], defaultLength: number): number {
  const completeCycles = cycles.filter(c => c.length !== null).slice(0, 6); // Last 6 cycles
  
  if (completeCycles.length === 0) return defaultLength;
  if (completeCycles.length === 1) return completeCycles[0].length!;

  // Weights: most recent = 1.0, oldest = 0.5
  let weightedSum = 0;
  let totalWeight = 0;

  completeCycles.forEach((cycle, index) => {
    const weight = 1 - (index * 0.1); // Decreasing weight
    weightedSum += cycle.length! * weight;
    totalWeight += weight;
  });

  return Math.round(weightedSum / totalWeight);
}

function calculateConfidence(_cycles: Cycle[], stats: CycleStats): number {
  let confidence = 0.5; // Base confidence

  // More cycles = higher confidence (up to +0.3)
  const cycleBonus = Math.min(stats.totalCycles * 0.05, 0.3);
  confidence += cycleBonus;

  // Low variation = higher confidence (up to +0.2)
  if (stats.cycleVariation <= 2) {
    confidence += 0.2;
  } else if (stats.cycleVariation <= 4) {
    confidence += 0.1;
  }

  return Math.min(Math.round(confidence * 100) / 100, 0.95);
}

function determinePhase(cycleDay: number, periodLength: number, ovulationDay: number): CyclePhase {
  if (cycleDay <= periodLength) {
    return 'period';
  } else if (cycleDay >= ovulationDay - 2 && cycleDay <= ovulationDay + 1) {
    return 'ovulation';
  } else if (cycleDay < ovulationDay - 2) {
    return 'follicular';
  } else {
    return 'luteal';
  }
}

// ============================================================
// INSIGHTS GENERATION
// ============================================================

export function generateInsights(
  cycles: Cycle[],
  logs: PeriodLog[],
  prediction: CyclePrediction | null
): Insight[] {
  const insights: Insight[] = [];
  const today = format(new Date(), 'yyyy-MM-dd');

  if (!prediction) {
    insights.push({
      id: 'no-data',
      type: 'tip',
      title: 'Start Tracking',
      description: 'Log your period to get personalized predictions and insights.',
      icon: '📊',
      date: today,
    });
    return insights;
  }

  // Upcoming period alert
  const daysUntilPeriod = differenceInDays(parseISO(prediction.nextPeriodStart), new Date());
  if (daysUntilPeriod > 0 && daysUntilPeriod <= 3) {
    insights.push({
      id: 'period-soon',
      type: 'prediction',
      title: `Period in ${daysUntilPeriod} day${daysUntilPeriod === 1 ? '' : 's'}`,
      description: `Your period is expected to start on ${format(parseISO(prediction.nextPeriodStart), 'MMMM d')}.`,
      icon: '🩸',
      date: today,
    });
  }

  // Ovulation window
  const isInFertileWindow = isWithinInterval(new Date(), {
    start: parseISO(prediction.fertileWindowStart),
    end: parseISO(prediction.fertileWindowEnd),
  });

  if (isInFertileWindow) {
    insights.push({
      id: 'fertile-window',
      type: 'alert',
      title: 'Fertile Window',
      description: 'You are currently in your fertile window. Peak fertility is around ovulation day.',
      icon: '🌸',
      date: today,
    });
  }

  // Phase-specific tips
  const phaseTips: Record<CyclePhase, Insight> = {
    period: {
      id: 'period-tip',
      type: 'tip',
      title: 'Period Care',
      description: 'Stay hydrated, get rest, and try gentle movement. Iron-rich foods can help replenish energy.',
      icon: '💜',
      date: today,
    },
    follicular: {
      id: 'follicular-tip',
      type: 'tip',
      title: 'Rising Energy',
      description: 'Great time for new projects and challenging workouts. Your body is building up energy!',
      icon: '⚡',
      date: today,
    },
    ovulation: {
      id: 'ovulation-tip',
      type: 'tip',
      title: 'Peak Performance',
      description: 'Energy and mood are at their highest. Perfect for social activities and important tasks.',
      icon: '✨',
      date: today,
    },
    luteal: {
      id: 'luteal-tip',
      type: 'tip',
      title: 'Wind Down',
      description: 'Focus on self-care and rest. Reduce caffeine and increase complex carbs to manage PMS.',
      icon: '🌙',
      date: today,
    },
  };

  insights.push(phaseTips[prediction.currentPhase]);

  // Pattern analysis
  if (cycles.length >= 3) {
    const stats = calculateCycleStats(cycles);
    
    if (stats.cycleVariation <= 2) {
      insights.push({
        id: 'regular-cycle',
        type: 'pattern',
        title: 'Regular Cycles',
        description: `Your cycles are very consistent (${stats.averageCycleLength} days ± ${stats.cycleVariation}). This makes predictions more accurate!`,
        icon: '📈',
        date: today,
      });
    } else if (stats.cycleVariation >= 5) {
      insights.push({
        id: 'irregular-cycle',
        type: 'pattern',
        title: 'Cycle Variation',
        description: `Your cycles vary between ${stats.shortestCycle}-${stats.longestCycle} days. This is normal for many people.`,
        icon: '📊',
        date: today,
      });
    }
  }

  // Symptom patterns (if we have enough data)
  const symptomPattern = analyzeSymptomPatterns(logs);
  if (symptomPattern) {
    insights.push(symptomPattern);
  }

  return insights;
}

function analyzeSymptomPatterns(logs: PeriodLog[]): Insight | null {
  if (logs.length < 10) return null;

  const symptomCounts: Record<Symptom, number> = {} as Record<Symptom, number>;
  
  logs.forEach(log => {
    log.symptoms.forEach(symptom => {
      symptomCounts[symptom] = (symptomCounts[symptom] || 0) + 1;
    });
  });

  const sortedSymptoms = Object.entries(symptomCounts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 3);

  if (sortedSymptoms.length === 0) return null;

  const topSymptom = sortedSymptoms[0][0];
  const frequency = Math.round((sortedSymptoms[0][1] / logs.length) * 100);

  if (frequency >= 50) {
    return {
      id: 'symptom-pattern',
      type: 'pattern',
      title: 'Common Symptom',
      description: `${topSymptom.replace('_', ' ')} appears in ${frequency}% of your logged days. Track more to see patterns.`,
      icon: '🔍',
      date: format(new Date(), 'yyyy-MM-dd'),
    };
  }

  return null;
}

// ============================================================
// CALENDAR HELPERS
// ============================================================

export interface CalendarDay {
  date: string;
  dayOfMonth: number;
  isToday: boolean;
  isCurrentMonth: boolean;
  isPeriod: boolean;
  isPredictedPeriod: boolean;
  isOvulation: boolean;
  isFertile: boolean;
  log: PeriodLog | null;
  phase: CyclePhase | null;
}

export function getCalendarDays(
  year: number,
  month: number,
  logs: PeriodLog[],
  prediction: CyclePrediction | null,
  firstDayOfWeek: 0 | 1 = 1
): CalendarDay[] {
  const days: CalendarDay[] = [];
  const today = format(new Date(), 'yyyy-MM-dd');
  
  const firstOfMonth = new Date(year, month, 1);
  const lastOfMonth = new Date(year, month + 1, 0);
  
  // Get the day of week for the first day
  let startPadding = firstOfMonth.getDay() - firstDayOfWeek;
  if (startPadding < 0) startPadding += 7;

  // Add padding days from previous month
  for (let i = startPadding - 1; i >= 0; i--) {
    const date = addDays(firstOfMonth, -i - 1);
    days.push(createCalendarDay(date, today, false, logs, prediction));
  }

  // Add days of current month
  for (let day = 1; day <= lastOfMonth.getDate(); day++) {
    const date = new Date(year, month, day);
    days.push(createCalendarDay(date, today, true, logs, prediction));
  }

  // Add padding days for next month to complete the grid
  const remaining = 42 - days.length; // 6 rows * 7 days
  for (let i = 1; i <= remaining; i++) {
    const date = addDays(lastOfMonth, i);
    days.push(createCalendarDay(date, today, false, logs, prediction));
  }

  return days;
}

function createCalendarDay(
  date: Date,
  today: string,
  isCurrentMonth: boolean,
  logs: PeriodLog[],
  prediction: CyclePrediction | null
): CalendarDay {
  const dateStr = format(date, 'yyyy-MM-dd');
  const log = logs.find(l => l.date === dateStr) || null;

  // Check if it's an actual logged period day
  const isPeriod = log !== null;

  // Check predictions
  let isPredictedPeriod = false;
  let isOvulation = false;
  let isFertile = false;

  if (prediction) {
    isPredictedPeriod = dateStr >= prediction.nextPeriodStart && dateStr <= prediction.nextPeriodEnd;
    isOvulation = dateStr === prediction.ovulationDate;
    isFertile = dateStr >= prediction.fertileWindowStart && dateStr <= prediction.fertileWindowEnd;
  }

  return {
    date: dateStr,
    dayOfMonth: date.getDate(),
    isToday: dateStr === today,
    isCurrentMonth,
    isPeriod,
    isPredictedPeriod,
    isOvulation,
    isFertile,
    log,
    phase: null, // Could be calculated if needed
  };
}
