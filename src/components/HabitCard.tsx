import React from 'react';
import { CheckCircle2, ChevronDown, ChevronRight } from 'lucide-react';
import { Habit, computeHabitStatus, toggleAllSubhabitsForHabit, getDoneKey, toggleSubhabit } from '../lib/habits';
import { cn } from '../lib/utils';

interface HabitCardProps {
  habit: Habit;
  doneMap: Record<string, boolean>;
  uid: string;
  date: string;
}

export const HabitCard: React.FC<HabitCardProps> = ({ habit, doneMap, uid, date }) => {
  const [isExpanded, setIsExpanded] = React.useState(false);
  const { done, total, color } = computeHabitStatus(habit, doneMap);
  
  const isAllDone = total > 0 && done === total;

  const activeSubhabits = habit.subhabits?.filter(sub => !sub.archived) || [];
  const hasSubhabits = activeSubhabits.length > 0;

  return (
    <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden shadow-sm mb-4 active:scale-[0.99] transition-transform">
      <div className="p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          {hasSubhabits ? (
            <button 
              onClick={() => setIsExpanded(!isExpanded)}
              className="p-2 hover:bg-zinc-100 rounded-xl transition-colors shrink-0"
            >
              {isExpanded ? <ChevronDown size={20} className="text-zinc-400" /> : <ChevronRight size={20} className="text-zinc-400" />}
            </button>
          ) : (
            <div className="w-10 h-10 shrink-0" />
          )}
          
          <div 
            className={cn(
              "w-10 h-10 rounded-xl flex items-center justify-center text-white font-black text-xs transition-colors shrink-0 shadow-sm",
              color
            )}
          >
            {done}/{total}
          </div>
          
          <div className="flex-1 min-w-0">
            <h3 className={cn("font-bold text-base md:text-lg truncate", isAllDone && "text-zinc-400 line-through")}>
              {habit.title}
            </h3>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => toggleAllSubhabitsForHabit(uid, date, habit, !isAllDone)}
            className={cn(
              "w-10 h-10 rounded-xl border-2 flex items-center justify-center transition-all shrink-0",
              isAllDone 
                ? "bg-zinc-900 border-zinc-900 text-white" 
                : "border-zinc-200 text-transparent hover:border-zinc-400"
            )}
          >
            <CheckCircle2 size={20} />
          </button>
        </div>
      </div>

      {isExpanded && hasSubhabits && (
        <div className="border-t border-zinc-100 bg-zinc-50/30 divide-y divide-zinc-100">
          {activeSubhabits.map((sub) => {
            const isDone = !!doneMap[getDoneKey(habit.id, sub.id)];
            return (
              <div 
                key={sub.id}
                className="flex items-center justify-between p-4 pl-14 hover:bg-zinc-100/50 transition-colors cursor-pointer active:bg-zinc-100"
                onClick={() => toggleSubhabit(uid, date, habit.id, sub.id, !isDone)}
              >
                <span className={cn("text-zinc-700 font-bold text-sm", isDone && "text-zinc-400 line-through")}>
                  {sub.title}
                </span>
                <div className="flex items-center gap-3">
                  <div className={cn(
                    "w-7 h-7 rounded-lg border-2 flex items-center justify-center transition-colors shrink-0",
                    isDone ? "bg-zinc-900 border-zinc-900 text-white" : "border-zinc-200"
                  )}>
                    {isDone && <CheckCircle2 size={16} />}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
