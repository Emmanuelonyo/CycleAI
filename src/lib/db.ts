/**
 * IndexedDB storage for offline-first cycle tracking
 */

import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import { type Cycle, type PeriodLog, type UserSettings, DEFAULT_SETTINGS } from '@/types';

interface CycleDB extends DBSchema {
  cycles: {
    key: string;
    value: Cycle;
    indexes: { 'by-start': string };
  };
  logs: {
    key: string;
    value: PeriodLog;
    indexes: { 'by-date': string; 'by-cycle': string };
  };
  settings: {
    key: string;
    value: UserSettings;
  };
}

const DB_NAME = 'bloom-cycle-db';
const DB_VERSION = 1;

let dbInstance: IDBPDatabase<CycleDB> | null = null;

async function getDB(): Promise<IDBPDatabase<CycleDB>> {
  if (dbInstance) return dbInstance;

  dbInstance = await openDB<CycleDB>(DB_NAME, DB_VERSION, {
    upgrade(db) {
      // Cycles store
      if (!db.objectStoreNames.contains('cycles')) {
        const cycleStore = db.createObjectStore('cycles', { keyPath: 'id' });
        cycleStore.createIndex('by-start', 'startDate');
      }

      // Period logs store
      if (!db.objectStoreNames.contains('logs')) {
        const logStore = db.createObjectStore('logs', { keyPath: 'id' });
        logStore.createIndex('by-date', 'date');
      }

      // Settings store
      if (!db.objectStoreNames.contains('settings')) {
        db.createObjectStore('settings', { keyPath: 'id' });
      }
    },
  });

  return dbInstance;
}

// ============================================================
// CYCLES
// ============================================================

export async function getAllCycles(): Promise<Cycle[]> {
  const db = await getDB();
  const cycles = await db.getAllFromIndex('cycles', 'by-start');
  return cycles.sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime());
}

export async function getCycle(id: string): Promise<Cycle | undefined> {
  const db = await getDB();
  return db.get('cycles', id);
}

export async function saveCycle(cycle: Cycle): Promise<void> {
  const db = await getDB();
  await db.put('cycles', cycle);
}

export async function deleteCycle(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('cycles', id);
}

export async function getLatestCycle(): Promise<Cycle | undefined> {
  const cycles = await getAllCycles();
  return cycles[0];
}

// ============================================================
// PERIOD LOGS
// ============================================================

export async function getAllLogs(): Promise<PeriodLog[]> {
  const db = await getDB();
  return db.getAllFromIndex('logs', 'by-date');
}

export async function getLogsByDateRange(startDate: string, endDate: string): Promise<PeriodLog[]> {
  const db = await getDB();
  const allLogs = await db.getAllFromIndex('logs', 'by-date');
  return allLogs.filter(log => log.date >= startDate && log.date <= endDate);
}

export async function getLogByDate(date: string): Promise<PeriodLog | undefined> {
  const db = await getDB();
  const allLogs = await db.getAllFromIndex('logs', 'by-date');
  return allLogs.find(log => log.date === date);
}

export async function saveLog(log: PeriodLog): Promise<void> {
  const db = await getDB();
  await db.put('logs', log);
}

export async function deleteLog(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('logs', id);
}

// ============================================================
// SETTINGS
// ============================================================

export async function getSettings(): Promise<UserSettings> {
  const db = await getDB();
  const settings = await db.get('settings', 'user-settings');
  return settings || DEFAULT_SETTINGS;
}

export async function saveSettings(settings: UserSettings): Promise<void> {
  const db = await getDB();
  await db.put('settings', { ...settings, id: 'user-settings' } as UserSettings & { id: string });
}

// ============================================================
// DATA EXPORT/IMPORT
// ============================================================

export interface ExportData {
  version: number;
  exportedAt: string;
  cycles: Cycle[];
  logs: PeriodLog[];
  settings: UserSettings;
}

export async function exportAllData(): Promise<ExportData> {
  const [cycles, logs, settings] = await Promise.all([
    getAllCycles(),
    getAllLogs(),
    getSettings(),
  ]);

  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    cycles,
    logs,
    settings,
  };
}

export async function importData(data: ExportData): Promise<void> {
  const db = await getDB();

  // Clear existing data
  await db.clear('cycles');
  await db.clear('logs');

  // Import cycles
  for (const cycle of data.cycles) {
    await db.put('cycles', cycle);
  }

  // Import logs
  for (const log of data.logs) {
    await db.put('logs', log);
  }

  // Import settings (merge with defaults)
  await saveSettings({ ...DEFAULT_SETTINGS, ...data.settings });
}

export async function clearAllData(): Promise<void> {
  const db = await getDB();
  await db.clear('cycles');
  await db.clear('logs');
  await saveSettings(DEFAULT_SETTINGS);
}
