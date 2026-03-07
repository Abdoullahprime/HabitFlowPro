import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { User } from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, serverTimestamp, collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Reminder } from '../lib/habits';
import { ChevronLeft, Bell, Save } from 'lucide-react';

interface ReminderSettingsProps {
  user: User;
}

export const ReminderSettings: React.FC<ReminderSettingsProps> = ({ user }) => {
  const { type, id } = useParams<{ type: string; id: string }>();
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [reminder, setReminder] = useState<Partial<Reminder>>({
    enabled: false,
    frequency: 'daily',
    time: '09:00',
    daysOfWeek: [1, 2, 3, 4, 5],
    dayOfMonth: 1,
  });
  const [targetTitle, setTargetTitle] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      if (!id || !type) return;

      try {
        // Fetch target title (habit or subhabit)
        if (type === 'habit') {
          const habitDoc = await getDoc(doc(db, 'habits', id));
          if (habitDoc.exists()) {
            setTargetTitle(habitDoc.data().title);
          }
        } else {
          // For subhabits, we'd ideally search all habits to find the subhabit title
          // To keep it performant, we'll just query all habits for this user
          const habitsRef = collection(db, 'habits');
          const q = query(habitsRef, where('uid', '==', user.uid));
          const querySnapshot = await getDocs(q);
          let found = false;
          querySnapshot.forEach(doc => {
            const data = doc.data();
            const sub = data.subhabits?.find((s: any) => s.id === id);
            if (sub) {
              setTargetTitle(sub.title);
              found = true;
            }
          });
          if (!found) setTargetTitle('Sub-habit');
        }

        // Fetch existing reminder
        const remindersRef = collection(db, 'reminders');
        const q = query(
          remindersRef, 
          where('uid', '==', user.uid),
          where('targetType', '==', type),
          where('targetId', '==', id)
        );
        const querySnapshot = await getDocs(q);
        
        if (!querySnapshot.empty) {
          const docData = querySnapshot.docs[0].data() as Reminder;
          setReminder({ ...docData, id: querySnapshot.docs[0].id });
        }
      } catch (error) {
        console.error("Error fetching reminder:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [id, type, user.uid]);

  const handleSave = async () => {
    if (!id || !type) return;
    setSaving(true);

    try {
      const reminderData = {
        ...reminder,
        uid: user.uid,
        targetType: type as "habit" | "subhabit",
        targetId: id,
        updatedAt: serverTimestamp(),
      };

      if (reminder.id) {
        await updateDoc(doc(db, 'reminders', reminder.id), reminderData);
      } else {
        const newReminderRef = doc(collection(db, 'reminders'));
        await setDoc(newReminderRef, {
          ...reminderData,
          createdAt: serverTimestamp(),
        });
        setReminder(prev => ({ ...prev, id: newReminderRef.id }));
      }
      navigate(-1);
    } catch (error) {
      console.error("Error saving reminder:", error);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-zinc-900"></div>
      </div>
    );
  }

  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  return (
    <div className="min-h-screen bg-zinc-50 pb-20">
      <div className="max-w-2xl mx-auto px-4 pt-8">
        <button 
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-zinc-500 hover:text-zinc-900 transition-colors mb-6 group"
        >
          <ChevronLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
          <span className="text-sm font-medium">Back to Habits</span>
        </button>

        <div className="bg-white border border-zinc-200 rounded-3xl overflow-hidden shadow-sm">
          <div className="p-6 border-b border-zinc-100 flex items-center gap-4">
            <div className="w-12 h-12 bg-zinc-900 rounded-2xl flex items-center justify-center text-white shrink-0">
              <Bell size={24} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-zinc-900">Reminder Settings</h1>
              <p className="text-sm text-zinc-500">Configure notifications for <span className="font-semibold text-zinc-700">{targetTitle}</span></p>
            </div>
          </div>

          <div className="p-6 space-y-8">
            {/* Enable/Disable */}
            <section className="space-y-4">
              <h2 className="text-xs font-black uppercase tracking-[0.2em] text-zinc-400">Enable Reminder</h2>
              <div className="flex gap-4">
                <button
                  onClick={() => setReminder(prev => ({ ...prev, enabled: false }))}
                  className={`flex-1 py-3 px-4 rounded-2xl border-2 transition-all flex items-center justify-center gap-2 font-bold text-sm ${
                    !reminder.enabled 
                      ? 'border-zinc-900 bg-zinc-900 text-white' 
                      : 'border-zinc-100 bg-zinc-50 text-zinc-400 hover:border-zinc-200'
                  }`}
                >
                  No Reminder
                </button>
                <button
                  onClick={() => setReminder(prev => ({ ...prev, enabled: true }))}
                  className={`flex-1 py-3 px-4 rounded-2xl border-2 transition-all flex items-center justify-center gap-2 font-bold text-sm ${
                    reminder.enabled 
                      ? 'border-zinc-900 bg-zinc-900 text-white' 
                      : 'border-zinc-100 bg-zinc-50 text-zinc-400 hover:border-zinc-200'
                  }`}
                >
                  Enable Reminder
                </button>
              </div>
            </section>

            {reminder.enabled && (
              <>
                {/* Frequency */}
                <section className="space-y-4">
                  <h2 className="text-xs font-black uppercase tracking-[0.2em] text-zinc-400">Frequency</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[
                      { id: 'daily', label: 'Daily' },
                      { id: 'weekly', label: 'Weekly' },
                      { id: 'bi-weekly', label: 'Bi-Weekly' },
                      { id: 'monthly', label: 'Monthly' },
                      { id: 'multiple-days', label: 'Multiple Days' }
                    ].map((freq) => (
                      <button
                        key={freq.id}
                        onClick={() => setReminder(prev => ({ ...prev, frequency: freq.id as any }))}
                        className={`py-3 px-4 rounded-2xl border-2 transition-all text-left font-bold text-sm ${
                          reminder.frequency === freq.id 
                            ? 'border-zinc-900 bg-zinc-50 text-zinc-900' 
                            : 'border-zinc-100 bg-white text-zinc-400 hover:border-zinc-200'
                        }`}
                      >
                        {freq.label}
                      </button>
                    ))}
                  </div>
                </section>

                {/* Time Selection */}
                <section className="space-y-4">
                  <h2 className="text-xs font-black uppercase tracking-[0.2em] text-zinc-400">Time</h2>
                  <input 
                    type="time"
                    value={reminder.time}
                    onChange={(e) => setReminder(prev => ({ ...prev, time: e.target.value }))}
                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl text-lg font-bold outline-none focus:ring-2 focus:ring-zinc-900"
                  />
                </section>

                {/* Conditional Fields */}
                {reminder.frequency === 'weekly' && (
                  <section className="space-y-4">
                    <h2 className="text-xs font-black uppercase tracking-[0.2em] text-zinc-400">Day of Week</h2>
                    <div className="flex flex-wrap gap-2">
                      {days.map((day, idx) => (
                        <button
                          key={day}
                          onClick={() => setReminder(prev => ({ ...prev, daysOfWeek: [idx] }))}
                          className={`w-12 h-12 rounded-xl border-2 transition-all font-bold text-xs ${
                            reminder.daysOfWeek?.[0] === idx
                              ? 'border-zinc-900 bg-zinc-900 text-white'
                              : 'border-zinc-100 bg-zinc-50 text-zinc-400 hover:border-zinc-200'
                          }`}
                        >
                          {day}
                        </button>
                      ))}
                    </div>
                  </section>
                )}

                {reminder.frequency === 'multiple-days' && (
                  <section className="space-y-4">
                    <h2 className="text-xs font-black uppercase tracking-[0.2em] text-zinc-400">Select Days</h2>
                    <div className="flex flex-wrap gap-2">
                      {days.map((day, idx) => {
                        const isSelected = reminder.daysOfWeek?.includes(idx);
                        return (
                          <button
                            key={day}
                            onClick={() => {
                              const current = reminder.daysOfWeek || [];
                              const next = isSelected 
                                ? current.filter(d => d !== idx)
                                : [...current, idx].sort();
                              setReminder(prev => ({ ...prev, daysOfWeek: next }));
                            }}
                            className={`w-12 h-12 rounded-xl border-2 transition-all font-bold text-xs ${
                              isSelected
                                ? 'border-zinc-900 bg-zinc-900 text-white'
                                : 'border-zinc-100 bg-zinc-50 text-zinc-400 hover:border-zinc-200'
                            }`}
                          >
                            {day}
                          </button>
                        );
                      })}
                    </div>
                  </section>
                )}

                {reminder.frequency === 'monthly' && (
                  <section className="space-y-4">
                    <h2 className="text-xs font-black uppercase tracking-[0.2em] text-zinc-400">Day of Month</h2>
                    <select
                      value={reminder.dayOfMonth}
                      onChange={(e) => setReminder(prev => ({ ...prev, dayOfMonth: parseInt(e.target.value) }))}
                      className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl font-bold outline-none focus:ring-2 focus:ring-zinc-900"
                    >
                      {Array.from({ length: 31 }, (_, i) => i + 1).map(day => (
                        <option key={day} value={day}>Day {day}</option>
                      ))}
                    </select>
                  </section>
                )}

                {reminder.frequency === 'bi-weekly' && (
                  <section className="space-y-4">
                    <h2 className="text-xs font-black uppercase tracking-[0.2em] text-zinc-400">Start Date</h2>
                    <input 
                      type="date"
                      value={reminder.specificDate || ''}
                      onChange={(e) => setReminder(prev => ({ ...prev, specificDate: e.target.value }))}
                      className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl font-bold outline-none focus:ring-2 focus:ring-zinc-900"
                    />
                    <p className="text-[10px] text-zinc-400 italic">Reminder will trigger every 14 days starting from this date.</p>
                  </section>
                )}
              </>
            )}

            <button
              onClick={handleSave}
              disabled={saving}
              className="w-full py-4 bg-zinc-900 text-white rounded-2xl font-bold hover:bg-zinc-800 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-zinc-200"
            >
              {saving ? (
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
              ) : (
                <>
                  <Save size={20} />
                  Save Reminder
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
