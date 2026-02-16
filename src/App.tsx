import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Home, 
  Calendar as CalendarIcon, 
  TrendingUp, 
  Settings,
  Plus,
  Droplet
} from 'lucide-react';
import { useCycleStore } from '@/stores/cycleStore';
import { CycleRing } from '@/components/CycleRing';
import { Calendar } from '@/components/Calendar';
import { InsightCards } from '@/components/InsightCards';
import { LogModal } from '@/components/LogModal';
import { cn } from '@/lib/utils';
import type { Cycle } from '@/types';
import { format } from 'date-fns';

type Tab = 'home' | 'calendar' | 'insights' | 'settings';

export function App() {
  const [activeTab, setActiveTab] = useState<Tab>('home');
  const { 
    initialize, 
    isLoading, 
    selectedDate, 
    setSelectedDate,
    startPeriod,
    cycles,
    settings,
    updateSettings
  } = useCycleStore();

  useEffect(() => {
    initialize();
  }, [initialize]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
        >
          <Droplet className="w-12 h-12 text-primary" />
        </motion.div>
      </div>
    );
  }

  // Onboarding check
  if (!settings.hasCompletedOnboarding) {
    return <Onboarding onComplete={() => updateSettings({ hasCompletedOnboarding: true })} />;
  }

  return (
    <div className="min-h-screen flex flex-col safe-area-top safe-area-bottom">
      {/* Header */}
      <header className="p-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            Bloom
          </h1>
          <p className="text-xs text-gray-400">{format(new Date(), 'EEEE, MMMM d')}</p>
        </div>
        
        {/* Quick log button */}
        <button
          onClick={() => setSelectedDate(format(new Date(), 'yyyy-MM-dd'))}
          className="btn-primary flex items-center gap-2 py-2 px-4"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Log Today</span>
        </button>
      </header>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto px-4 pb-24">
        <AnimatePresence mode="wait">
          {activeTab === 'home' && (
            <motion.div
              key="home"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              <CycleRing />
              
              {/* Quick start period button (if no active cycle) */}
              {!cycles.find((c: Cycle) => c.endDate === null) && (
                <button
                  onClick={() => startPeriod(format(new Date(), 'yyyy-MM-dd'))}
                  className="w-full p-4 rounded-xl border-2 border-dashed border-red-400/50 text-red-400 hover:bg-red-500/10 transition-all flex items-center justify-center gap-2"
                >
                  <Droplet className="w-5 h-5" />
                  <span>Start Period Today</span>
                </button>
              )}
              
              <InsightCards />
            </motion.div>
          )}

          {activeTab === 'calendar' && (
            <motion.div
              key="calendar"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <Calendar />
            </motion.div>
          )}

          {activeTab === 'insights' && (
            <motion.div
              key="insights"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              <StatsCard />
              <InsightCards />
            </motion.div>
          )}

          {activeTab === 'settings' && (
            <motion.div
              key="settings"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <SettingsPage />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Bottom navigation */}
      <nav className="fixed bottom-0 left-0 right-0 glass border-t border-white/10 safe-area-bottom">
        <div className="flex justify-around py-2">
          {([
            { id: 'home', icon: Home, label: 'Home' },
            { id: 'calendar', icon: CalendarIcon, label: 'Calendar' },
            { id: 'insights', icon: TrendingUp, label: 'Insights' },
            { id: 'settings', icon: Settings, label: 'Settings' },
          ] as const).map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'flex flex-col items-center gap-1 px-4 py-2 rounded-lg transition-all',
                activeTab === tab.id
                  ? 'text-primary'
                  : 'text-gray-400 hover:text-gray-200'
              )}
            >
              <tab.icon className={cn('w-5 h-5', activeTab === tab.id && 'fill-primary/20')} />
              <span className="text-xs">{tab.label}</span>
            </button>
          ))}
        </div>
      </nav>

      {/* Log modal */}
      {selectedDate && <LogModal />}
    </div>
  );
}

function StatsCard() {
  const { stats } = useCycleStore();

  if (!stats || stats.totalCycles === 0) {
    return (
      <div className="card text-center py-8">
        <p className="text-gray-400">Track more cycles to see statistics</p>
      </div>
    );
  }

  return (
    <div className="card">
      <h3 className="text-lg font-semibold mb-4">Your Cycle Stats</h3>
      
      <div className="grid grid-cols-2 gap-4">
        <div className="text-center p-3 rounded-xl bg-surface-light">
          <p className="text-2xl font-bold text-primary">{stats.averageCycleLength}</p>
          <p className="text-xs text-gray-400">Avg Cycle Length</p>
        </div>
        <div className="text-center p-3 rounded-xl bg-surface-light">
          <p className="text-2xl font-bold text-accent">{stats.averagePeriodLength}</p>
          <p className="text-xs text-gray-400">Avg Period Length</p>
        </div>
        <div className="text-center p-3 rounded-xl bg-surface-light">
          <p className="text-2xl font-bold">{stats.shortestCycle}-{stats.longestCycle}</p>
          <p className="text-xs text-gray-400">Cycle Range</p>
        </div>
        <div className="text-center p-3 rounded-xl bg-surface-light">
          <p className="text-2xl font-bold">{stats.totalCycles}</p>
          <p className="text-xs text-gray-400">Cycles Tracked</p>
        </div>
      </div>
    </div>
  );
}

function SettingsPage() {
  const { settings, updateSettings, exportData, clearAllData } = useCycleStore();
  const [showExport, setShowExport] = useState(false);
  const [exportedData, setExportedData] = useState('');

  const handleExport = async () => {
    const data = await exportData();
    setExportedData(data);
    setShowExport(true);
  };

  const handleClear = async () => {
    if (confirm('Are you sure you want to delete all data? This cannot be undone.')) {
      await clearAllData();
    }
  };

  return (
    <div className="space-y-6">
      <div className="card">
        <h3 className="text-lg font-semibold mb-4">Cycle Settings</h3>
        
        <div className="space-y-4">
          <div>
            <label className="text-sm text-gray-400">Average Cycle Length</label>
            <input
              type="number"
              value={settings.cycleLength}
              onChange={e => updateSettings({ cycleLength: parseInt(e.target.value) || 28 })}
              className="w-full mt-1 p-3 rounded-xl bg-surface-light border border-gray-600 focus:border-primary focus:outline-none"
              min={21}
              max={45}
            />
          </div>
          
          <div>
            <label className="text-sm text-gray-400">Average Period Length</label>
            <input
              type="number"
              value={settings.periodLength}
              onChange={e => updateSettings({ periodLength: parseInt(e.target.value) || 5 })}
              className="w-full mt-1 p-3 rounded-xl bg-surface-light border border-gray-600 focus:border-primary focus:outline-none"
              min={2}
              max={10}
            />
          </div>
          
          <div>
            <label className="text-sm text-gray-400">Luteal Phase Length</label>
            <input
              type="number"
              value={settings.lutealPhaseLength}
              onChange={e => updateSettings({ lutealPhaseLength: parseInt(e.target.value) || 14 })}
              className="w-full mt-1 p-3 rounded-xl bg-surface-light border border-gray-600 focus:border-primary focus:outline-none"
              min={10}
              max={16}
            />
          </div>
        </div>
      </div>

      <div className="card">
        <h3 className="text-lg font-semibold mb-4">Data</h3>
        
        <div className="space-y-3">
          <button
            onClick={handleExport}
            className="w-full p-3 rounded-xl bg-surface-light hover:bg-primary/20 transition-colors text-left"
          >
            Export Data
          </button>
          
          <button
            onClick={handleClear}
            className="w-full p-3 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 transition-colors text-left"
          >
            Delete All Data
          </button>
        </div>
      </div>

      <div className="card">
        <h3 className="text-lg font-semibold mb-2">About</h3>
        <p className="text-sm text-gray-400">
          Bloom - AI-Powered Period Tracking<br />
          Version 1.0.0<br /><br />
          Your data stays on your device. No account required.
        </p>
      </div>

      {/* Export modal */}
      {showExport && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-surface rounded-xl p-6 max-w-lg w-full max-h-[80vh] overflow-auto">
            <h3 className="text-lg font-bold mb-4">Exported Data</h3>
            <textarea
              value={exportedData}
              readOnly
              className="w-full h-48 p-3 rounded-lg bg-surface-light text-xs font-mono"
            />
            <div className="flex gap-3 mt-4">
              <button
                onClick={() => {
                  navigator.clipboard.writeText(exportedData);
                }}
                className="btn-primary flex-1"
              >
                Copy
              </button>
              <button
                onClick={() => setShowExport(false)}
                className="flex-1 p-3 rounded-xl border border-gray-600"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Onboarding({ onComplete }: { onComplete: () => void }) {
  const [step, setStep] = useState(0);
  const { updateSettings } = useCycleStore();
  const [cycleLength, setCycleLength] = useState(28);
  const [periodLength, setPeriodLength] = useState(5);

  const steps = [
    {
      title: 'Welcome to Bloom 🌸',
      description: 'Your private, AI-powered cycle tracker. All data stays on your device.',
    },
    {
      title: 'Personalize Your Tracking',
      description: 'Tell us about your typical cycle to get accurate predictions.',
      input: true,
    },
    {
      title: "You're All Set! ✨",
      description: 'Start logging your period to receive personalized predictions and insights.',
    },
  ];

  const handleNext = async () => {
    if (step === 1) {
      await updateSettings({ cycleLength, periodLength });
    }
    
    if (step === steps.length - 1) {
      onComplete();
    } else {
      setStep(step + 1);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6">
      <motion.div
        key={step}
        initial={{ opacity: 0, x: 50 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -50 }}
        className="text-center max-w-md"
      >
        <h1 className="text-3xl font-bold mb-4">{steps[step].title}</h1>
        <p className="text-gray-400 mb-8">{steps[step].description}</p>

        {step === 1 && (
          <div className="space-y-6 mb-8">
            <div>
              <label className="text-sm text-gray-400">Typical cycle length (days)</label>
              <input
                type="range"
                min={21}
                max={40}
                value={cycleLength}
                onChange={e => setCycleLength(parseInt(e.target.value))}
                className="w-full mt-2"
              />
              <p className="text-2xl font-bold text-primary">{cycleLength} days</p>
            </div>
            
            <div>
              <label className="text-sm text-gray-400">Typical period length (days)</label>
              <input
                type="range"
                min={2}
                max={10}
                value={periodLength}
                onChange={e => setPeriodLength(parseInt(e.target.value))}
                className="w-full mt-2"
              />
              <p className="text-2xl font-bold text-accent">{periodLength} days</p>
            </div>
          </div>
        )}

        <button onClick={handleNext} className="btn-primary text-lg px-12">
          {step === steps.length - 1 ? 'Get Started' : 'Continue'}
        </button>

        {/* Progress dots */}
        <div className="flex justify-center gap-2 mt-8">
          {steps.map((_, i) => (
            <div
              key={i}
              className={cn(
                'w-2 h-2 rounded-full transition-all',
                i === step ? 'bg-primary w-6' : 'bg-gray-600'
              )}
            />
          ))}
        </div>
      </motion.div>
    </div>
  );
}

export default App;
