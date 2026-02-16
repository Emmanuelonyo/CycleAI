import { motion } from 'framer-motion';
import { useCycleStore } from '@/stores/cycleStore';
import type { Insight } from '@/types';
import { cn } from '@/lib/utils';

export function InsightCards() {
  const { insights } = useCycleStore();

  if (insights.length === 0) {
    return null;
  }

  return (
    <div className="space-y-3">
      <h3 className="text-lg font-semibold">Insights</h3>
      
      <div className="space-y-2">
        {insights.map((insight, index) => (
          <InsightCard key={insight.id} insight={insight} index={index} />
        ))}
      </div>
    </div>
  );
}

function InsightCard({ insight, index }: { insight: Insight; index: number }) {
  const typeStyles = {
    prediction: 'bg-primary/10 border-primary/30',
    pattern: 'bg-cyan-500/10 border-cyan-500/30',
    tip: 'bg-purple-500/10 border-purple-500/30',
    alert: 'bg-amber-500/10 border-amber-500/30',
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.1 }}
      className={cn(
        'p-4 rounded-xl border',
        typeStyles[insight.type]
      )}
    >
      <div className="flex items-start gap-3">
        <span className="text-2xl">{insight.icon}</span>
        <div className="flex-1">
          <h4 className="font-medium">{insight.title}</h4>
          <p className="text-sm text-gray-400 mt-1">{insight.description}</p>
        </div>
      </div>
    </motion.div>
  );
}
