import React, { useEffect, useState, useMemo } from 'react';
import { User } from 'firebase/auth';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { Habit, SubHabit, getDoneKey } from '../../lib/habits';
import { 
  getMonthDays, 
  fetchMonthlyCheckins, 
  cellColorHabit, 
  cellColorSubhabit,
  getDayKey
} from '../../lib/reports';
import { 
  ChevronLeft, 
  ChevronDown, 
  ChevronRight, 
  Layers, 
  Loader2,
  Info
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { motion, AnimatePresence } from 'motion/react';

import { toZonedTime } from 'date-fns-tz';

interface MatrixAllReportProps {
  user: User;
  timezone: string;
}

export const MatrixAllReport: React.FC<MatrixAllReportProps> = ({ user, timezone }) => {
  const now = toZonedTime(new Date(), timezone);
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [checkins, setCheckins] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [expandedHabits, setExpandedHabits] = useState<Record<string, boolean>>({});

  const years = useMemo(() => {
    const currentYear = toZonedTime(new Date(), timezone).getFullYear();
    return Array.from({ length: 11 }, (_, i) => currentYear - 5 + i);
  }, [timezone]);

  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  const days = useMemo(() => getMonthDays(year, month), [year, month]);

  const fetchAllData = async () => {
    setLoading(true);
    try {
      // Fetch habits
      const q = query(
        collection(db, "habits"), 
        where("uid", "==", user.uid)
      );
      const snapshot = await getDocs(q);
      const habitList: Habit[] = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Habit));
      
      const habitsWithSubs = await Promise.all(habitList.map(async (habit) => {
        const subQ = query(collection(db, "habits", habit.id, "subhabits"), orderBy("order", "asc"));
        const subSnap = await getDocs(subQ);
        const subhabits = subSnap.docs
          .map(sd => ({ id: sd.id, ...sd.data() } as SubHabit));
        return { ...habit, subhabits };
      }));
      habitsWithSubs.sort((a, b) => (a.order || 0) - (b.order || 0));
      setHabits(habitsWithSubs);

      // Fetch checkins
      const monthlyCheckins = await fetchMonthlyCheckins(user.uid, year, month);
      setCheckins(monthlyCheckins);
    } catch (error) {
      console.error("Error loading matrix data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, [user.uid, year, month]);

  const toggleHabit = (id: string) => {
    setExpandedHabits(prev => ({ ...prev, [id]: !prev[id] }));
  };

  if (loading && habits.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-12 h-12 text-zinc-900 animate-spin" />
          <p className="text-zinc-500 font-bold uppercase tracking-widest text-xs">Loading Matrix...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[100vw] overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 py-12">
        <Link 
          to="/reports" 
          className="inline-flex items-center gap-2 text-zinc-400 hover:text-zinc-900 font-bold mb-8 transition-colors"
        >
          <ChevronLeft size={20} />
          Back to Reports
        </Link>

        <header className="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-emerald-50 text-emerald-500 rounded-xl">
                <Layers size={24} />
              </div>
              <h1 className="text-4xl font-black tracking-tighter">Monthly Matrix</h1>
            </div>
            <p className="text-zinc-500 font-medium">Habits & Subhabits performance overview.</p>
          </div>

          <div className="flex items-center gap-3 bg-white p-2 rounded-2xl border border-zinc-200 shadow-sm">
            <select 
              value={month}
              onChange={(e) => setMonth(parseInt(e.target.value))}
              className="bg-transparent font-bold text-sm px-3 py-2 rounded-xl hover:bg-zinc-50 transition-colors cursor-pointer outline-none"
            >
              {months.map((name, i) => (
                <option key={name} value={i + 1}>{name}</option>
              ))}
            </select>
            <div className="w-px h-4 bg-zinc-200" />
            <select 
              value={year}
              onChange={(e) => setYear(parseInt(e.target.value))}
              className="bg-transparent font-bold text-sm px-3 py-2 rounded-xl hover:bg-zinc-50 transition-colors cursor-pointer outline-none"
            >
              {years.map(y => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>
        </header>

        <div className="bg-white border border-zinc-200 rounded-[32px] overflow-hidden shadow-xl shadow-zinc-200/50">
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-zinc-50/50">
                  <th className="sticky left-0 z-30 bg-zinc-50 p-4 text-left border-b border-r border-zinc-200 min-w-[160px] md:min-w-[240px] shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)]">
                    <span className="text-xs font-black uppercase tracking-widest text-zinc-400">Habit / Day</span>
                  </th>
                  {days.map(day => (
                    <th key={day.getTime()} className="p-2 border-b border-zinc-200 min-w-[36px] md:min-w-[40px] text-center">
                      <span className="text-[10px] font-black text-zinc-400">{format(day, 'd')}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {habits.map(habit => {
                  const isExpanded = expandedHabits[habit.id];
                  const subhabits = habit.subhabits || [];

                  return (
                    <React.Fragment key={habit.id}>
                      {/* Habit Row */}
                      <tr className="group hover:bg-zinc-50/30 transition-colors">
                        <td 
                          className="sticky left-0 z-20 bg-white group-hover:bg-zinc-50 p-4 border-b border-r border-zinc-200 cursor-pointer shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)]"
                          onClick={() => toggleHabit(habit.id)}
                        >
                          <div className="flex items-center gap-2">
                            <div className="text-zinc-400 shrink-0">
                              {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                            </div>
                            <span className="font-bold text-xs md:text-sm text-zinc-900 truncate">{habit.title}</span>
                          </div>
                        </td>
                        {days.map(day => {
                          const dateKey = getDayKey(day);
                          const doneMap = checkins[dateKey] || {};
                          let total = subhabits.length;
                          let doneCount = subhabits.filter(s => doneMap[getDoneKey(habit.id, s.id)]).length;
                          
                          if (total === 0) {
                            total = 1;
                            doneCount = doneMap[getDoneKey(habit.id, "__main__")] ? 1 : 0;
                          }
                          
                          const color = cellColorHabit(doneCount, total);

                          return (
                            <td key={dateKey} className="p-1 border-b border-zinc-100">
                              <div 
                                className={`w-full aspect-square rounded-md ${color} transition-all hover:scale-110 cursor-help`}
                                title={`${habit.title}: ${doneCount}/${total} (${total > 0 ? Math.round((doneCount/total)*100) : 0}%)`}
                              />
                            </td>
                          );
                        })}
                      </tr>

                      {/* Subhabit Rows */}
                      <AnimatePresence>
                        {isExpanded && subhabits.map(sub => (
                          <motion.tr 
                            key={sub.id}
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="bg-zinc-50/20"
                          >
                            <td className="sticky left-0 z-20 bg-zinc-50 p-4 pl-8 md:pl-10 border-b border-r border-zinc-200 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)]">
                              <span className="text-[10px] md:text-xs font-medium text-zinc-500 truncate block">{sub.title}</span>
                            </td>
                            {days.map(day => {
                              const dateKey = getDayKey(day);
                              const doneMap = checkins[dateKey] || {};
                              const isDone = !!doneMap[getDoneKey(habit.id, sub.id)];
                              const color = cellColorSubhabit(isDone);

                              return (
                                <td key={dateKey} className="p-1 border-b border-zinc-100">
                                  <div 
                                    className={`w-full aspect-square rounded-md ${color} opacity-40 transition-all hover:scale-110 cursor-help`}
                                    title={`${sub.title}: ${isDone ? 'Done' : 'Not Done'}`}
                                  />
                                </td>
                              );
                            })}
                          </motion.tr>
                        ))}
                      </AnimatePresence>
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="mt-12 flex flex-wrap items-center gap-8 justify-center bg-white p-6 rounded-3xl border border-zinc-200">
          <div className="flex items-center gap-3">
            <div className="w-4 h-4 rounded bg-red-500" />
            <span className="text-xs font-bold text-zinc-500 uppercase tracking-widest">0% Done</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-4 h-4 rounded bg-yellow-500" />
            <span className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Partial</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-4 h-4 rounded bg-green-500" />
            <span className="text-xs font-bold text-zinc-500 uppercase tracking-widest">100% Done</span>
          </div>
          <div className="w-px h-4 bg-zinc-200" />
          <div className="flex items-center gap-2 text-zinc-400">
            <Info size={14} />
            <span className="text-[10px] font-bold uppercase tracking-widest">Subhabits show at 40% opacity</span>
          </div>
        </div>
      </div>
    </div>
  );
};
