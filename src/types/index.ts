// Cycle types and interfaces

export interface PeriodLog {
  id: string;
  date: string; // ISO date string YYYY-MM-DD
  flowIntensity: 'spotting' | 'light' | 'medium' | 'heavy';
  symptoms: Symptom[];
  mood: Mood | null;
  notes: string;
  createdAt: number;
  updatedAt: number;
}

export type Symptom = 
  | 'cramps'
  | 'headache'
  | 'backache'
  | 'bloating'
  | 'fatigue'
  | 'nausea'
  | 'breast_tenderness'
  | 'acne'
  | 'insomnia'
  | 'hot_flashes'
  | 'cravings'
  | 'diarrhea'
  | 'constipation';

export type Mood =
  | 'happy'
  | 'calm'
  | 'energetic'
  | 'anxious'
  | 'irritable'
  | 'sad'
  | 'stressed'
  | 'tired'
  | 'focused'
  | 'emotional';

export interface Cycle {
  id: string;
  startDate: string;
  endDate: string | null;
  length: number | null;
  periodLength: number;
  ovulationDay: number | null; // Day of cycle (1-indexed)
  logs: PeriodLog[];
}

export interface CyclePrediction {
  nextPeriodStart: string;
  nextPeriodEnd: string;
  ovulationDate: string;
  fertileWindowStart: string;
  fertileWindowEnd: string;
  confidence: number; // 0-1
  cycleDay: number;
  currentPhase: CyclePhase;
}

export type CyclePhase = 
  | 'period'      // Days 1-5 (menstruation)
  | 'follicular'  // Days 6-13 (pre-ovulation)
  | 'ovulation'   // Days 14-16 (fertile window)
  | 'luteal';     // Days 17-28 (post-ovulation)

export interface CycleStats {
  averageCycleLength: number;
  averagePeriodLength: number;
  shortestCycle: number;
  longestCycle: number;
  cycleVariation: number; // Standard deviation
  totalCycles: number;
  lastPeriodStart: string | null;
}

export interface Insight {
  id: string;
  type: 'prediction' | 'pattern' | 'tip' | 'alert';
  title: string;
  description: string;
  icon: string;
  date: string;
}

export interface UserSettings {
  cycleLength: number;
  periodLength: number;
  lutealPhaseLength: number;
  notifications: {
    periodReminder: boolean;
    periodReminderDays: number;
    ovulationReminder: boolean;
    dailyCheck: boolean;
  };
  theme: 'dark' | 'light' | 'auto';
  firstDayOfWeek: 0 | 1; // 0 = Sunday, 1 = Monday
  hasCompletedOnboarding: boolean;
}

export const DEFAULT_SETTINGS: UserSettings = {
  cycleLength: 28,
  periodLength: 5,
  lutealPhaseLength: 14,
  notifications: {
    periodReminder: true,
    periodReminderDays: 2,
    ovulationReminder: true,
    dailyCheck: false,
  },
  theme: 'dark',
  firstDayOfWeek: 1,
  hasCompletedOnboarding: false,
};

export const SYMPTOM_LABELS: Record<Symptom, string> = {
  cramps: 'Cramps',
  headache: 'Headache',
  backache: 'Backache',
  bloating: 'Bloating',
  fatigue: 'Fatigue',
  nausea: 'Nausea',
  breast_tenderness: 'Breast Tenderness',
  acne: 'Acne',
  insomnia: 'Insomnia',
  hot_flashes: 'Hot Flashes',
  cravings: 'Cravings',
  diarrhea: 'Diarrhea',
  constipation: 'Constipation',
};

export const MOOD_LABELS: Record<Mood, { label: string; emoji: string }> = {
  happy: { label: 'Happy', emoji: '😊' },
  calm: { label: 'Calm', emoji: '😌' },
  energetic: { label: 'Energetic', emoji: '⚡' },
  anxious: { label: 'Anxious', emoji: '😰' },
  irritable: { label: 'Irritable', emoji: '😤' },
  sad: { label: 'Sad', emoji: '😢' },
  stressed: { label: 'Stressed', emoji: '😫' },
  tired: { label: 'Tired', emoji: '😴' },
  focused: { label: 'Focused', emoji: '🎯' },
  emotional: { label: 'Emotional', emoji: '🥺' },
};

export const FLOW_LABELS: Record<PeriodLog['flowIntensity'], { label: string; color: string }> = {
  spotting: { label: 'Spotting', color: '#FCA5A5' },
  light: { label: 'Light', color: '#F87171' },
  medium: { label: 'Medium', color: '#EF4444' },
  heavy: { label: 'Heavy', color: '#DC2626' },
};

export const PHASE_INFO: Record<CyclePhase, { label: string; color: string; description: string }> = {
  period: {
    label: 'Period',
    color: '#EF4444',
    description: 'Menstruation phase. Take it easy and stay hydrated.',
  },
  follicular: {
    label: 'Follicular',
    color: '#06B6D4',
    description: 'Energy levels rising. Great time for new projects!',
  },
  ovulation: {
    label: 'Ovulation',
    color: '#10B981',
    description: 'Peak fertility window. Energy and mood at their highest.',
  },
  luteal: {
    label: 'Luteal',
    color: '#8B5CF6',
    description: 'Wind down phase. Practice self-care and rest.',
  },
};
