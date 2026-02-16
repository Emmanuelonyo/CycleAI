/**
 * Global state management with Zustand
 */

import { create } from 'zustand';
import { 
  type Cycle, 
  type PeriodLog, 
  type UserSettings, 
  type CyclePrediction,
  type CycleStats,
  type Insight,
  DEFAULT_SETTINGS 
} from '@/types';
import * as db from '@/lib/db';
import { predictCycle, calculateCycleStats, generateInsights } from '@/lib/predictions';

interface CycleStore {
  // Data
  cycles: Cycle[];
  logs: PeriodLog[];
  settings: UserSettings;
  
  // Computed
  prediction: CyclePrediction | null;
  stats: CycleStats | null;
  insights: Insight[];
  
  // UI state
  isLoading: boolean;
  selectedDate: string | null;
  currentMonth: { year: number; month: number };
  
  // Actions
  initialize: () => Promise<void>;
  
  // Cycle actions
  startPeriod: (date: string) => Promise<void>;
  endPeriod: (date: string) => Promise<void>;
  
  // Log actions
  logDay: (log: Omit<PeriodLog, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateLog: (id: string, updates: Partial<PeriodLog>) => Promise<void>;
  deleteLog: (id: string) => Promise<void>;
  
  // Settings
  updateSettings: (settings: Partial<UserSettings>) => Promise<void>;
  
  // UI
  setSelectedDate: (date: string | null) => void;
  setCurrentMonth: (year: number, month: number) => void;
  
  // Data management
  exportData: () => Promise<string>;
  importData: (jsonData: string) => Promise<void>;
  clearAllData: () => Promise<void>;
}

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export const useCycleStore = create<CycleStore>()((set, get) => ({
  // Initial state
  cycles: [],
  logs: [],
  settings: DEFAULT_SETTINGS,
  prediction: null,
  stats: null,
  insights: [],
  isLoading: true,
  selectedDate: null,
  currentMonth: {
    year: new Date().getFullYear(),
    month: new Date().getMonth(),
  },

  // Initialize from IndexedDB
  initialize: async () => {
    try {
      const [cycles, logs, settings] = await Promise.all([
        db.getAllCycles(),
        db.getAllLogs(),
        db.getSettings(),
      ]);

      const prediction = predictCycle(cycles, settings);
      const stats = calculateCycleStats(cycles);
      const insights = generateInsights(cycles, logs, prediction);

      set({
        cycles,
        logs,
        settings,
        prediction,
        stats,
        insights,
        isLoading: false,
      });
    } catch (error) {
      console.error('Failed to initialize store:', error);
      set({ isLoading: false });
    }
  },

  // Start a new period
  startPeriod: async (date: string) => {
    const { cycles, settings } = get();
    
    // Check if there's an open cycle
    const openCycle = cycles.find(c => c.endDate === null);
    
    if (openCycle) {
      // Close the previous cycle
      const previousCycleLength = Math.round(
        (new Date(date).getTime() - new Date(openCycle.startDate).getTime()) / (1000 * 60 * 60 * 24)
      );
      
      const updatedCycle: Cycle = {
        ...openCycle,
        endDate: date,
        length: previousCycleLength,
      };
      
      await db.saveCycle(updatedCycle);
    }

    // Create new cycle
    const newCycle: Cycle = {
      id: generateId(),
      startDate: date,
      endDate: null,
      length: null,
      periodLength: 0,
      ovulationDay: null,
      logs: [],
    };

    await db.saveCycle(newCycle);

    // Also log the start day
    const existingLog = await db.getLogByDate(date);
    if (!existingLog) {
      const newLog: PeriodLog = {
        id: generateId(),
        date,
        flowIntensity: 'medium',
        symptoms: [],
        mood: null,
        notes: '',
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      await db.saveLog(newLog);
    }

    // Refresh state
    const allCycles = await db.getAllCycles();
    const allLogs = await db.getAllLogs();
    const prediction = predictCycle(allCycles, settings);
    const stats = calculateCycleStats(allCycles);
    const insights = generateInsights(allCycles, allLogs, prediction);

    set({ cycles: allCycles, logs: allLogs, prediction, stats, insights });
  },

  // End current period
  endPeriod: async (date: string) => {
    const { cycles, settings, logs } = get();
    const currentCycle = cycles.find(c => c.endDate === null);

    if (!currentCycle) return;

    // Calculate period length
    const periodLength = Math.round(
      (new Date(date).getTime() - new Date(currentCycle.startDate).getTime()) / (1000 * 60 * 60 * 24)
    ) + 1;

    const updatedCycle: Cycle = {
      ...currentCycle,
      periodLength,
    };

    await db.saveCycle(updatedCycle);

    const allCycles = await db.getAllCycles();
    const prediction = predictCycle(allCycles, settings);
    const stats = calculateCycleStats(allCycles);
    const insights = generateInsights(allCycles, logs, prediction);

    set({ cycles: allCycles, prediction, stats, insights });
  },

  // Log a day
  logDay: async (logData) => {
    const { settings, cycles } = get();
    
    const newLog: PeriodLog = {
      ...logData,
      id: generateId(),
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    await db.saveLog(newLog);

    const allLogs = await db.getAllLogs();
    const prediction = predictCycle(cycles, settings);
    const insights = generateInsights(cycles, allLogs, prediction);

    set({ logs: allLogs, insights });
  },

  // Update a log
  updateLog: async (id, updates) => {
    const { logs, cycles, settings } = get();
    const existingLog = logs.find(l => l.id === id);

    if (!existingLog) return;

    const updatedLog: PeriodLog = {
      ...existingLog,
      ...updates,
      updatedAt: Date.now(),
    };

    await db.saveLog(updatedLog);

    const allLogs = await db.getAllLogs();
    const prediction = predictCycle(cycles, settings);
    const insights = generateInsights(cycles, allLogs, prediction);

    set({ logs: allLogs, insights });
  },

  // Delete a log
  deleteLog: async (id) => {
    const { cycles, settings } = get();
    
    await db.deleteLog(id);

    const allLogs = await db.getAllLogs();
    const prediction = predictCycle(cycles, settings);
    const insights = generateInsights(cycles, allLogs, prediction);

    set({ logs: allLogs, insights });
  },

  // Update settings
  updateSettings: async (updates) => {
    const { settings, cycles, logs } = get();
    
    const newSettings: UserSettings = {
      ...settings,
      ...updates,
    };

    await db.saveSettings(newSettings);

    const prediction = predictCycle(cycles, newSettings);
    const stats = calculateCycleStats(cycles);
    const insights = generateInsights(cycles, logs, prediction);

    set({ settings: newSettings, prediction, stats, insights });
  },

  // UI actions
  setSelectedDate: (date) => set({ selectedDate: date }),
  
  setCurrentMonth: (year, month) => set({ currentMonth: { year, month } }),

  // Export data
  exportData: async () => {
    const data = await db.exportAllData();
    return JSON.stringify(data, null, 2);
  },

  // Import data
  importData: async (jsonData: string) => {
    try {
      const data = JSON.parse(jsonData);
      await db.importData(data);
      await get().initialize();
    } catch (error) {
      console.error('Failed to import data:', error);
      throw new Error('Invalid data format');
    }
  },

  // Clear all data
  clearAllData: async () => {
    await db.clearAllData();
    set({
      cycles: [],
      logs: [],
      settings: DEFAULT_SETTINGS,
      prediction: null,
      stats: null,
      insights: [],
    });
  },
}));
