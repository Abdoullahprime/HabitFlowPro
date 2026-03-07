import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { collection, query, where, onSnapshot, orderBy, doc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Habit, SubHabit, Checkin, getTodayStr } from '../lib/habits';
import { HabitCard } from '../components/HabitCard';
import { format, parseISO } from 'date-fns';
import { LayoutDashboard, ChevronLeft, Calendar as CalendarIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toZonedTime } from 'date-fns-tz';

interface HistoryPageProps {
  user: User;
  timezone: string;
}

export const HistoryPage: React.FC<HistoryPageProps> = ({ user, timezone }) => {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [checkin, setCheckin] = useState<Checkin | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(getTodayStr(timezone));
  
  useEffect(() => {
    setLoading(true);
    const q = query(
      collection(db, "habits"), 
      where("uid", "==", user.uid)
    );

    const unsubHabits = onSnapshot(q, (snapshot) => {
      const habitList: Habit[] = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Habit));
      habitList.sort((a, b) => (a.order || 0) - (b.order || 0));

      habitList.forEach(habit => {
        const subQ = query(collection(db, "habits", habit.id, "subhabits"), orderBy("order", "asc"));
        onSnapshot(subQ, (subSnap) => {
          const subhabits = subSnap.docs.map(sd => ({ id: sd.id, ...sd.data() } as SubHabit));
          setHabits(prev => prev.map(h => h.id === habit.id ? { ...h, subhabits } : h));
        });
      });
      
      setHabits(habitList);
      setLoading(false);
    });

    return () => unsubHabits();
  }, [user.uid]);

  useEffect(() => {
    const checkinRef = doc(db, "checkins", `${user.uid}_${selectedDate}`);
    const unsubCheckin = onSnapshot(checkinRef, (doc) => {
      if (doc.exists()) {
        setCheckin(doc.data() as Checkin);
      } else {
        setCheckin(null);
      }
    });

    return () => unsubCheckin();
  }, [user.uid, selectedDate]);

  const displayDate = parseISO(selectedDate);
  const zonedDisplayDate = toZonedTime(displayDate, timezone);

  return (
    <div className="max-w-2xl mx-auto py-8 md:py-12 px-4 pb-32">
      <header className="mb-8 md:mb-12">
        <div className="flex items-center justify-between mb-6">
          <Link 
            to="/today" 
            className="inline-flex items-center gap-2 text-zinc-400 hover:text-zinc-900 font-bold text-sm transition-colors"
          >
            <ChevronLeft size={18} />
            Back to Today
          </Link>
          <div className="relative">
            <input 
              type="date" 
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="absolute inset-0 opacity-0 cursor-pointer z-10"
            />
            <button className="flex items-center gap-2 bg-white border border-zinc-200 px-4 py-2 rounded-xl font-bold text-sm hover:bg-zinc-50 transition-all">
              <CalendarIcon size={16} className="text-zinc-400" />
              {format(zonedDisplayDate, 'MMM d, yyyy')}
            </button>
          </div>
        </div>

        <div>
          <h1 className="text-3xl md:text-4xl font-black tracking-tight text-zinc-900">History</h1>
          <p className="text-zinc-500 font-bold uppercase tracking-widest text-[10px] md:text-xs mt-1">
            Viewing records for {format(zonedDisplayDate, 'EEEE, MMMM do')}
          </p>
        </div>
      </header>

      <div className="space-y-12">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-12 h-12 border-4 border-zinc-200 border-t-zinc-900 rounded-full animate-spin" />
          </div>
        ) : habits.length === 0 ? (
          <div className="text-center py-20 border-2 border-dashed border-zinc-200 rounded-3xl">
            <LayoutDashboard className="mx-auto text-zinc-300 mb-4" size={48} />
            <p className="text-zinc-500 font-medium">No habits found.</p>
          </div>
        ) : (
          (Object.entries(
            habits.reduce((acc, habit) => {
              const cat = habit.category || "Uncategorized";
              if (!acc[cat]) acc[cat] = [];
              acc[cat].push(habit);
              return acc;
            }, {} as Record<string, Habit[]>)
          ) as [string, Habit[]][])
            .sort((a, b) => {
              const minA = Math.min(...a[1].map(h => h.order || 0));
              const minB = Math.min(...b[1].map(h => h.order || 0));
              return minA - minB;
            })
            .map(([category, categoryHabits]) => (
            <section key={category} className="space-y-4">
              <div className="flex items-center gap-3 px-1">
                <h2 className="text-xs font-black uppercase tracking-[0.2em] text-zinc-400">{category}</h2>
                <div className="h-px bg-zinc-100 flex-1" />
              </div>
              <div className="space-y-4">
                {categoryHabits.map(habit => (
                  <HabitCard 
                    key={habit.id} 
                    habit={habit} 
                    doneMap={checkin?.done || {}} 
                    uid={user.uid} 
                    date={selectedDate} 
                  />
                ))}
              </div>
            </section>
          ))
        )}
      </div>
    </div>
  );
};
