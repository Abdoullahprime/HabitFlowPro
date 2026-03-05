import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { collection, query, where, onSnapshot, orderBy, doc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Habit, SubHabit, Checkin, getTodayStr, seedHabits } from '../lib/habits';
import { HabitCard } from '../components/HabitCard';
import { format } from 'date-fns';
import { LayoutDashboard, Plus, RefreshCw, Settings2, Github } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getUserSettings } from '../lib/user';
import { toggleAllSubhabitsForHabit } from '../lib/habits';

import { toZonedTime } from 'date-fns-tz';

interface TodayPageProps {
  user: User;
  timezone: string;
}

export const TodayPage: React.FC<TodayPageProps> = ({ user, timezone }) => {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [checkin, setCheckin] = useState<Checkin | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [githubToken, setGithubToken] = useState<string | null>(null);
  const todayStr = getTodayStr(timezone);
  const zonedNow = toZonedTime(new Date(), timezone);

  useEffect(() => {
    const q = query(
      collection(db, "habits"), 
      where("uid", "==", user.uid)
    );

    const unsubHabits = onSnapshot(q, (snapshot) => {
      const habitList: Habit[] = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Habit));
      
      // Sort client-side to avoid needing a composite index
      habitList.sort((a, b) => (a.order || 0) - (b.order || 0));

      // For each habit, listen to subhabits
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

    const checkinRef = doc(db, "checkins", `${user.uid}_${todayStr}`);
    const unsubCheckin = onSnapshot(checkinRef, (doc) => {
      if (doc.exists()) {
        setCheckin(doc.data() as Checkin);
      } else {
        setCheckin(null);
      }
    });

    const fetchSettings = async () => {
      const settings = await getUserSettings(user.uid);
      if (settings?.githubToken) {
        setGithubToken(settings.githubToken);
      } else {
        setGithubToken(null);
      }
    };
    fetchSettings();

    return () => {
      unsubHabits();
      unsubCheckin();
    };
  }, [user.uid, todayStr]);

  const handleGithubSync = async () => {
    if (!githubToken) return;
    setSyncing(true);
    try {
      const res = await fetch('/api/github/events', {
        headers: { Authorization: `Bearer ${githubToken}` }
      });
      const events = await res.json();
      
      // Check for activity today in user's timezone
      const hasActivityToday = events.some((event: any) => {
        const eventDate = new Date(event.created_at);
        const eventDateStr = format(toZonedTime(eventDate, timezone), 'yyyy-MM-dd');
        return eventDateStr === todayStr;
      });

      if (hasActivityToday) {
        const habitsToSync = habits.filter(h => h.githubSync);
        for (const habit of habitsToSync) {
          await toggleAllSubhabitsForHabit(user.uid, todayStr, habit, true);
        }
        alert(`Synced! Found GitHub activity for today. ${habitsToSync.length} habits updated.`);
      } else {
        alert("No GitHub activity found for today yet.");
      }
    } catch (error) {
      console.error("Sync error:", error);
      alert("Failed to sync with GitHub.");
    } finally {
      setSyncing(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-zinc-200 border-t-zinc-900 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto py-8 md:py-12 px-4 pb-32">
      <header className="mb-8 md:mb-12 flex items-center justify-between">
        <div>
          <h1 className="text-3xl md:text-4xl font-black tracking-tight text-zinc-900">Today</h1>
          <p className="text-zinc-500 font-bold uppercase tracking-widest text-[10px] md:text-xs mt-1">{format(zonedNow, 'EEEE, MMMM do')}</p>
        </div>
        
        <div className="flex items-center gap-3">
          {githubToken && (
            <button
              onClick={handleGithubSync}
              disabled={syncing}
              className={`p-2 rounded-xl transition-all ${
                syncing ? 'text-zinc-300 animate-spin' : 'text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100'
              }`}
              title="Sync GitHub Activity"
            >
              <Github size={24} />
            </button>
          )}
          {habits.length > 0 && (
            <Link 
              to="/habits"
              className="p-2 text-zinc-400 hover:text-zinc-900 transition-colors"
              title="Manage Habits"
            >
              <Settings2 size={24} />
            </Link>
          )}
        </div>
      </header>

      <div className="space-y-12">
        {habits.length === 0 ? (
          <div className="text-center py-20 border-2 border-dashed border-zinc-200 rounded-3xl">
            <LayoutDashboard className="mx-auto text-zinc-300 mb-4" size={48} />
            <p className="text-zinc-500 font-medium">No habits yet.</p>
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
                    date={todayStr} 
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
