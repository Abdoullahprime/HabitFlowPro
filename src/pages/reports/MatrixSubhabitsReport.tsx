import React, { useEffect, useState, useMemo } from 'react';
import { User } from 'firebase/auth';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { Habit, SubHabit, getDoneKey } from '../../lib/habits';
import { 
  getMonthDays, 
  fetchMonthlyCheckins, 
  cellColorSubhabit, 
  getDayKey
} from '../../lib/reports';
import { 
  ChevronLeft, 
  BarChart3, 
  Loader2,
  Search,
  Filter,
  Info
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';

import { toZonedTime } from 'date-fns-tz';

interface MatrixSubhabitsReportProps {
  user: User;
  timezone: string;
}

interface FlattenedSubHabit extends SubHabit {
  parentTitle: string;
  parentId: string;
}

export const MatrixSubhabitsReport: React.FC<MatrixSubhabitsReportProps> = ({ user, timezone }) => {
  const now = toZonedTime(new Date(), timezone);
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [checkins, setCheckins] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  
  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedHabitId, setSelectedHabitId] = useState<string>('all');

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
      console.error("Error loading subhabits matrix data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, [user.uid, year, month]);

  const flattenedSubhabits = useMemo(() => {
    const list: FlattenedSubHabit[] = [];
    habits.forEach(habit => {
      if (selectedHabitId !== 'all' && habit.id !== selectedHabitId) return;
      
      (habit.subhabits || []).forEach(sub => {
        if (searchQuery && !sub.title.toLowerCase().includes(searchQuery.toLowerCase())) return;
        
        list.push({
          ...sub,
          parentTitle: habit.title,
          parentId: habit.id
        });
      });
    });
    return list;
  }, [habits, selectedHabitId, searchQuery]);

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

        <header className="mb-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-purple-50 text-purple-500 rounded-xl">
                  <BarChart3 size={24} />
                </div>
                <h1 className="text-4xl font-black tracking-tighter">Monthly Matrix (Subhabits)</h1>
              </div>
              <p className="text-zinc-500 font-medium">Drill down into the specific sub-tasks of your habits.</p>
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
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-white p-4 rounded-3xl border border-zinc-200 shadow-sm">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
              <input 
                type="text"
                placeholder="Search subhabits..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-12 pr-4 py-3 bg-zinc-50 border-none rounded-2xl text-sm font-medium focus:ring-2 focus:ring-zinc-900 transition-all"
              />
            </div>
            <div className="relative">
              <Filter className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
              <select
                value={selectedHabitId}
                onChange={(e) => setSelectedHabitId(e.target.value)}
                className="w-full pl-12 pr-4 py-3 bg-zinc-50 border-none rounded-2xl text-sm font-bold appearance-none cursor-pointer focus:ring-2 focus:ring-zinc-900 transition-all"
              >
                <option value="all">All Habits</option>
                {habits.map(h => (
                  <option key={h.id} value={h.id}>{h.title}</option>
                ))}
              </select>
            </div>
          </div>
        </header>

        <div className="bg-white border border-zinc-200 rounded-[32px] overflow-hidden shadow-xl shadow-zinc-200/50">
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-zinc-50/50">
                  <th className="sticky left-0 z-30 bg-zinc-50 p-4 text-left border-b border-r border-zinc-200 min-w-[180px] md:min-w-[300px] shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)]">
                    <span className="text-xs font-black uppercase tracking-widest text-zinc-400">Subhabit / Day</span>
                  </th>
                  {days.map(day => (
                    <th key={day.getTime()} className="p-2 border-b border-zinc-200 min-w-[36px] md:min-w-[40px] text-center">
                      <span className="text-[10px] font-black text-zinc-400">{format(day, 'd')}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {flattenedSubhabits.length === 0 ? (
                  <tr>
                    <td colSpan={days.length + 1} className="p-20 text-center">
                      <div className="flex flex-col items-center gap-4">
                        <div className="w-16 h-16 bg-zinc-50 rounded-2xl flex items-center justify-center">
                          <BarChart3 className="text-zinc-200" size={32} />
                        </div>
                        <p className="text-zinc-400 font-bold uppercase tracking-widest text-xs">No subhabits found</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  flattenedSubhabits.map(sub => (
                    <tr key={sub.id} className="group hover:bg-zinc-50/30 transition-colors">
                      <td className="sticky left-0 z-20 bg-white group-hover:bg-zinc-50 p-4 border-b border-r border-zinc-200 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)]">
                        <div className="flex flex-col min-w-0">
                          <span className="text-[8px] md:text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-0.5 truncate">{sub.parentTitle}</span>
                          <span className="font-bold text-xs md:text-sm text-zinc-900 truncate">{sub.title}</span>
                        </div>
                      </td>
                      {days.map(day => {
                        const dateKey = getDayKey(day);
                        const doneMap = checkins[dateKey] || {};
                        const isDone = !!doneMap[getDoneKey(sub.parentId, sub.id)];
                        const color = cellColorSubhabit(isDone);

                        return (
                          <td key={dateKey} className="p-1 border-b border-zinc-100">
                            <div 
                              className={`w-full aspect-square rounded-md ${color} transition-all hover:scale-110 cursor-help`}
                              title={`${sub.parentTitle} → ${sub.title}: ${isDone ? 'Done' : 'Not Done'}`}
                            />
                          </td>
                        );
                      })}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="mt-12 flex flex-wrap items-center gap-8 justify-center bg-white p-6 rounded-3xl border border-zinc-200">
          <div className="flex items-center gap-3">
            <div className="w-4 h-4 rounded bg-red-500" />
            <span className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Not Done</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-4 h-4 rounded bg-green-500" />
            <span className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Done</span>
          </div>
          <div className="w-px h-4 bg-zinc-200" />
          <div className="flex items-center gap-2 text-zinc-400">
            <Info size={14} />
            <span className="text-[10px] font-bold uppercase tracking-widest">Showing {flattenedSubhabits.length} subhabits</span>
          </div>
        </div>
      </div>
    </div>
  );
};
