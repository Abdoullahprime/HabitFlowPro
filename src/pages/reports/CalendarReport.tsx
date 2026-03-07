import React, { useEffect, useState, useMemo } from 'react';
import { User } from 'firebase/auth';
import { collection, query, where, getDocs, doc, getDoc, orderBy } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { Habit, SubHabit, getCheckinId, getDoneKey } from '../../lib/habits';
import { getDayKey, computeHabitStatus } from '../../lib/reports';
import { 
  ChevronLeft, 
  ChevronRight, 
  Calendar as CalendarIcon, 
  X,
  CheckCircle2,
  Circle,
  Clock
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { 
  format, 
  startOfMonth, 
  endOfMonth, 
  eachDayOfInterval, 
  isSameDay, 
  addMonths, 
  subMonths,
  startOfWeek,
  endOfWeek,
  isToday
} from 'date-fns';
import { motion, AnimatePresence } from 'motion/react';

import { toZonedTime } from 'date-fns-tz';

interface CalendarReportProps {
  user: User;
  timezone: string;
}

export const CalendarReport: React.FC<CalendarReportProps> = ({ user, timezone }) => {
  const [currentDate, setCurrentDate] = useState(() => toZonedTime(new Date(), timezone));
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDateCheckin, setSelectedDateCheckin] = useState<Record<string, boolean>>({});
  const [fetchingCheckin, setFetchingCheckin] = useState(false);

  // Fetch all active habits and their subhabits once
  useEffect(() => {
    const fetchHabits = async () => {
      setLoading(true);
      try {
        const q = query(
          collection(db, "habits"), 
          where("uid", "==", user.uid)
        );
        const snapshot = await getDocs(q);
        const habitList: Habit[] = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Habit));
        
        // Fetch subhabits for each habit
        const habitsWithSubs = await Promise.all(habitList.map(async (habit) => {
          const subQ = query(collection(db, "habits", habit.id, "subhabits"), orderBy("order", "asc"));
          const subSnap = await getDocs(subQ);
          const subhabits = subSnap.docs
            .map(sd => ({ id: sd.id, ...sd.data() } as SubHabit));
          return { ...habit, subhabits };
        }));

        // Sort by order
        habitsWithSubs.sort((a, b) => (a.order || 0) - (b.order || 0));
        setHabits(habitsWithSubs);
      } catch (error) {
        console.error("Error fetching habits:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchHabits();
  }, [user.uid]);

  // Fetch checkin for selected date
  useEffect(() => {
    if (!selectedDate) return;

    const fetchCheckin = async () => {
      setFetchingCheckin(true);
      try {
        const dateStr = getDayKey(selectedDate);
        const checkinId = getCheckinId(user.uid, dateStr);
        const checkinRef = doc(db, "checkins", checkinId);
        const snap = await getDoc(checkinRef);
        
        if (snap.exists()) {
          setSelectedDateCheckin(snap.data().done || {});
        } else {
          setSelectedDateCheckin({});
        }
      } catch (error) {
        console.error("Error fetching checkin:", error);
        setSelectedDateCheckin({});
      } finally {
        setFetchingCheckin(false);
      }
    };

    fetchCheckin();
  }, [selectedDate, user.uid]);

  const monthDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(currentDate));
    const end = endOfWeek(endOfMonth(currentDate));
    return eachDayOfInterval({ start, end });
  }, [currentDate]);

  const nextMonth = () => setCurrentDate(addMonths(currentDate, 1));
  const prevMonth = () => setCurrentDate(subMonths(currentDate, 1));

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50">
        <div className="w-12 h-12 border-4 border-zinc-200 border-t-zinc-900 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-12">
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
            <div className="p-2 bg-blue-50 text-blue-500 rounded-xl">
              <CalendarIcon size={24} />
            </div>
            <h1 className="text-4xl font-black tracking-tighter">Calendar Report</h1>
          </div>
          <p className="text-zinc-500 font-medium">Visualizing your consistency across the month.</p>
        </div>

        <div className="flex items-center gap-4 bg-white p-2 rounded-2xl border border-zinc-200">
          <button onClick={prevMonth} className="p-2 hover:bg-zinc-50 rounded-xl transition-colors">
            <ChevronLeft size={20} />
          </button>
          <span className="text-lg font-black tracking-tight min-w-[140px] text-center">
            {format(currentDate, 'MMMM yyyy')}
          </span>
          <button onClick={nextMonth} className="p-2 hover:bg-zinc-50 rounded-xl transition-colors">
            <ChevronRight size={20} />
          </button>
        </div>
      </header>

      <div className="grid grid-cols-7 gap-px bg-zinc-200 border border-zinc-200 rounded-3xl overflow-hidden shadow-xl shadow-zinc-200/50">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
          <div key={day} className="bg-zinc-50 py-4 text-center text-xs font-black uppercase tracking-widest text-zinc-400">
            {day}
          </div>
        ))}
        {monthDays.map((day, idx) => {
          const isCurrentMonth = day.getMonth() === currentDate.getMonth();
          const isSelected = selectedDate && isSameDay(day, selectedDate);
          const zonedToday = toZonedTime(new Date(), timezone);
          const isTodayInTz = isSameDay(day, zonedToday);
          
          return (
            <button
              key={idx}
              onClick={() => setSelectedDate(day)}
              className={`
                relative h-16 md:h-32 p-2 md:p-4 bg-white transition-all hover:z-10 hover:shadow-inner
                ${!isCurrentMonth ? 'bg-zinc-50/50' : ''}
                ${isSelected ? 'ring-2 ring-inset ring-zinc-900 z-10' : ''}
              `}
            >
              <span className={`
                text-xs md:text-sm font-bold
                ${!isCurrentMonth ? 'text-zinc-300' : 'text-zinc-900'}
                ${isTodayInTz ? 'bg-zinc-900 text-white w-5 h-5 md:w-6 md:h-6 inline-flex items-center justify-center rounded-full' : ''}
              `}>
                {format(day, 'd')}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-8 flex items-center gap-6 justify-center">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-red-500" />
          <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider">0% Done</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-yellow-500" />
          <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Partial</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-green-500" />
          <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider">100% Done</span>
        </div>
      </div>

      <AnimatePresence>
        {selectedDate && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedDate(null)}
              className="absolute inset-0 bg-zinc-900/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-2xl bg-white rounded-[40px] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
            >
              <div className="p-6 md:p-8 border-b border-zinc-100 flex items-center justify-between shrink-0">
                <div>
                  <h2 className="text-2xl md:text-3xl font-black tracking-tighter">
                    {format(selectedDate, 'EEEE, MMMM do')}
                  </h2>
                  <p className="text-zinc-500 font-medium text-sm">Daily Performance Details</p>
                </div>
                <button 
                  onClick={() => setSelectedDate(null)}
                  className="p-2 md:p-3 hover:bg-zinc-100 rounded-2xl transition-colors"
                >
                  <X size={24} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 md:p-8">
                {fetchingCheckin ? (
                  <div className="flex flex-col items-center justify-center py-20 gap-4">
                    <div className="w-8 h-8 border-3 border-zinc-200 border-t-zinc-900 rounded-full animate-spin" />
                    <p className="text-zinc-400 font-bold text-sm uppercase tracking-widest">Fetching Data...</p>
                  </div>
                ) : habits.length === 0 ? (
                  <div className="text-center py-20">
                    <p className="text-zinc-400 font-medium">No active habits found.</p>
                  </div>
                ) : (
                  <div className="space-y-8">
                    {habits.map(habit => {
                      const subIds = (habit.subhabits || []).map(s => s.id);
                      const status = computeHabitStatus(habit.id, subIds, selectedDateCheckin);
                      
                      return (
                        <div key={habit.id} className="group">
                          <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-4">
                              <div className={`w-12 h-12 ${status.color} rounded-2xl flex items-center justify-center text-white shadow-lg shadow-current/20`}>
                                <CheckCircle2 size={24} />
                              </div>
                              <div>
                                <h3 className="text-xl font-bold leading-none mb-1">{habit.title}</h3>
                                <div className="flex items-center gap-2">
                                  <span className="text-xs font-black uppercase tracking-widest text-zinc-400">
                                    {habit.category || 'Uncategorized'}
                                  </span>
                                  <span className="w-1 h-1 rounded-full bg-zinc-200" />
                                  <span className={`text-xs font-bold ${status.textColor}`}>
                                    {status.doneCount}/{status.total} Completed ({status.percent}%)
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:pl-16">
                            {(habit.subhabits && habit.subhabits.length > 0) ? (
                              habit.subhabits.map(sub => {
                                const isDone = selectedDateCheckin[getDoneKey(habit.id, sub.id)];
                                return (
                                  <div 
                                    key={sub.id}
                                    className={`
                                      flex items-center gap-3 p-3 rounded-xl border transition-all
                                      ${isDone 
                                        ? 'bg-green-50/50 border-green-100 text-green-700' 
                                        : 'bg-red-50/50 border-red-100 text-red-700'}
                                    `}
                                  >
                                    {isDone ? (
                                      <CheckCircle2 size={16} className="shrink-0" />
                                    ) : (
                                      <Circle size={16} className="shrink-0 opacity-40" />
                                    )}
                                    <span className="text-sm font-bold truncate">{sub.title}</span>
                                  </div>
                                );
                              })
                            ) : (
                              <div 
                                className={`
                                  flex items-center gap-3 p-3 rounded-xl border transition-all
                                  ${selectedDateCheckin[getDoneKey(habit.id, "__main__")]
                                    ? 'bg-green-50/50 border-green-100 text-green-700' 
                                    : 'bg-red-50/50 border-red-100 text-red-700'}
                                `}
                              >
                                {selectedDateCheckin[getDoneKey(habit.id, "__main__")] ? (
                                  <CheckCircle2 size={16} className="shrink-0" />
                                ) : (
                                  <Circle size={16} className="shrink-0 opacity-40" />
                                )}
                                <span className="text-sm font-bold truncate">Main Habit</span>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="p-6 md:p-8 bg-zinc-50 border-t border-zinc-100 shrink-0">
                <div className="flex items-center justify-between">
                  <div className="hidden sm:flex items-center gap-2 text-zinc-400">
                    <Clock size={16} />
                    <span className="text-xs font-bold uppercase tracking-widest">Snapshot View</span>
                  </div>
                  <button 
                    onClick={() => setSelectedDate(null)}
                    className="w-full sm:w-auto px-6 py-3 bg-zinc-900 text-white text-sm font-bold rounded-2xl hover:bg-zinc-800 transition-all shadow-xl shadow-zinc-900/20"
                  >
                    Close Details
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
