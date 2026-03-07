import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { collection, query, where, onSnapshot, orderBy, addDoc, serverTimestamp, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Habit, SubHabit } from '../lib/habits';
import { LayoutDashboard, Plus, Trash2, ChevronRight, ChevronDown, Tag, Edit2, Check, X, Bell, Archive, ArchiveRestore } from 'lucide-react';
import { Link } from 'react-router-dom';

interface HabitsPageProps {
  user: User;
}

export const HabitsPage: React.FC<HabitsPageProps> = ({ user }) => {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [loading, setLoading] = useState(true);
  const [newHabitTitle, setNewHabitTitle] = useState('');
  const [newHabitCategory, setNewHabitCategory] = useState('');
  const [expandedHabit, setExpandedHabit] = useState<string | null>(null);
  const [newSubhabitTitle, setNewSubhabitTitle] = useState('');
  const [editingHabitId, setEditingHabitId] = useState<string | null>(null);
  const [editingSubhabitId, setEditingSubhabitId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editSubTitle, setEditSubTitle] = useState('');
  const [showArchived, setShowArchived] = useState(false);

  useEffect(() => {
    const q = query(
      collection(db, "habits"), 
      where("uid", "==", user.uid)
    );

    const subUnsubs: { [key: string]: () => void } = {};

    const unsubHabits = onSnapshot(q, (snapshot) => {
      const habitList: Habit[] = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Habit));
      habitList.sort((a, b) => (a.order || 0) - (b.order || 0));

      setHabits(prev => {
        // Preserve existing subhabits when habit list updates
        return habitList.map(newHabit => {
          const existing = prev.find(h => h.id === newHabit.id);
          return {
            ...newHabit,
            subhabits: existing?.subhabits || []
          };
        });
      });

      // Setup/cleanup subhabit listeners
      habitList.forEach(habit => {
        if (!subUnsubs[habit.id]) {
          const subQ = query(collection(db, "habits", habit.id, "subhabits"), orderBy("order", "asc"));
          subUnsubs[habit.id] = onSnapshot(subQ, (subSnap) => {
            const subhabits = subSnap.docs.map(sd => ({ id: sd.id, ...sd.data() } as SubHabit));
            setHabits(current => current.map(h => h.id === habit.id ? { ...h, subhabits } : h));
          });
        }
      });

      // Cleanup listeners for habits that were removed
      Object.keys(subUnsubs).forEach(id => {
        if (!habitList.find(h => h.id === id)) {
          subUnsubs[id]();
          delete subUnsubs[id];
        }
      });
      
      setLoading(false);
    });

    return () => {
      unsubHabits();
      Object.values(subUnsubs).forEach(unsub => unsub());
    };
  }, [user.uid]);

  const addHabit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHabitTitle.trim()) return;

    await addDoc(collection(db, "habits"), {
      uid: user.uid,
      title: newHabitTitle,
      category: newHabitCategory || "Uncategorized",
      order: habits.length,
      createdAt: serverTimestamp()
    });

    setNewHabitTitle('');
    setNewHabitCategory('');
  };

  const startEditing = (habit: Habit) => {
    setEditingHabitId(habit.id);
    setEditTitle(habit.title);
    setEditCategory(habit.category || 'Uncategorized');
  };

  const saveEdit = async (id: string) => {
    if (!editTitle.trim()) return;
    await updateDoc(doc(db, "habits", id), {
      title: editTitle,
      category: editCategory || "Uncategorized"
    });
    setEditingHabitId(null);
  };

  const startEditingSubhabit = (sub: SubHabit) => {
    setEditingSubhabitId(sub.id);
    setEditSubTitle(sub.title);
  };

  const saveSubhabitEdit = async (habitId: string, subId: string) => {
    if (!editSubTitle.trim()) return;
    await updateDoc(doc(db, "habits", habitId, "subhabits", subId), {
      title: editSubTitle
    });
    setEditingSubhabitId(null);
  };

  const deleteSubhabit = async (habitId: string, subId: string) => {
    if (window.confirm("Delete this sub-habit?")) {
      await deleteDoc(doc(db, "habits", habitId, "subhabits", subId));
    }
  };

  const deleteHabit = async (id: string) => {
    if (window.confirm("Are you sure you want to delete this habit and all its subhabits?")) {
      await deleteDoc(doc(db, "habits", id));
    }
  };

  const archiveHabit = async (id: string) => {
    await updateDoc(doc(db, "habits", id), {
      archived: true
    });
  };

  const unarchiveHabit = async (id: string) => {
    await updateDoc(doc(db, "habits", id), {
      archived: false
    });
  };

  const archiveSubhabit = async (habitId: string, subId: string) => {
    await updateDoc(doc(db, "habits", habitId, "subhabits", subId), {
      archived: true
    });
  };

  const unarchiveSubhabit = async (habitId: string, subId: string) => {
    await updateDoc(doc(db, "habits", habitId, "subhabits", subId), {
      archived: false
    });
  };

  const moveCategory = async (category: string, direction: 'up' | 'down') => {
    const sortedEntries = (Object.entries(groupedHabits) as [string, Habit[]][])
      .sort((a, b) => {
        const minA = Math.min(...a[1].map(h => h.order || 0));
        const minB = Math.min(...b[1].map(h => h.order || 0));
        return minA - minB;
      });
    
    const categories = sortedEntries.map(e => e[0]);
    const index = categories.indexOf(category);
    
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === categories.length - 1) return;

    const otherCategory = direction === 'up' ? categories[index - 1] : categories[index + 1];
    
    const currentCatHabits = groupedHabits[category];
    const otherCatHabits = groupedHabits[otherCategory];

    // We need to swap the order ranges.
    // Find the min/max orders for both categories
    const currentOrders = currentCatHabits.map(h => h.order || 0).sort((a, b) => a - b);
    const otherOrders = otherCatHabits.map(h => h.order || 0).sort((a, b) => a - b);

    // This is a bit tricky. A simpler way:
    // Just shift all habits in the other category by the size of the current category, and vice versa.
    // But since we are using absolute order numbers, let's just re-assign them.
    
    const batch: Promise<void>[] = [];
    
    if (direction === 'up') {
      // Move current category habits to the start of other category's range
      const startOrder = otherOrders[0];
      currentCatHabits.forEach((h, i) => {
        batch.push(updateDoc(doc(db, "habits", h.id), { order: startOrder + i }));
      });
      // Move other category habits after current category
      const otherStartOrder = startOrder + currentCatHabits.length;
      otherCatHabits.forEach((h, i) => {
        batch.push(updateDoc(doc(db, "habits", h.id), { order: otherStartOrder + i }));
      });
    } else {
      // Move other category habits to the start of current category's range
      const startOrder = currentOrders[0];
      otherCatHabits.forEach((h, i) => {
        batch.push(updateDoc(doc(db, "habits", h.id), { order: startOrder + i }));
      });
      // Move current category habits after other category
      const currentStartOrder = startOrder + otherCatHabits.length;
      currentCatHabits.forEach((h, i) => {
        batch.push(updateDoc(doc(db, "habits", h.id), { order: currentStartOrder + i }));
      });
    }

    await Promise.all(batch);
  };

  const moveSubhabit = async (habitId: string, sub: SubHabit, direction: 'up' | 'down') => {
    const habit = habits.find(h => h.id === habitId);
    if (!habit || !habit.subhabits) return;

    const index = habit.subhabits.findIndex(s => s.id === sub.id);
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === habit.subhabits.length - 1) return;

    const otherSub = direction === 'up' ? habit.subhabits[index - 1] : habit.subhabits[index + 1];
    
    const currentOrder = sub.order || 0;
    const otherOrder = otherSub.order || 0;

    await updateDoc(doc(db, "habits", habitId, "subhabits", sub.id), { order: otherOrder });
    await updateDoc(doc(db, "habits", habitId, "subhabits", otherSub.id), { order: currentOrder });
  };

  const addSubhabit = async (habitId: string) => {
    if (!newSubhabitTitle.trim()) return;

    const habit = habits.find(h => h.id === habitId);
    const order = habit?.subhabits?.length || 0;

    await addDoc(collection(db, "habits", habitId, "subhabits"), {
      title: newSubhabitTitle,
      order
    });

    setNewSubhabitTitle('');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-zinc-200 border-t-zinc-900 rounded-full animate-spin" />
      </div>
    );
  }

  const filteredHabits = habits.filter(h => !!h.archived === showArchived);

  const groupedHabits = filteredHabits.reduce((acc, habit) => {
    const cat = habit.category || "Uncategorized";
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(habit);
    return acc;
  }, {} as Record<string, Habit[]>);

  return (
    <div className="max-w-3xl mx-auto py-12 px-4">
      <header className="mb-12 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
        <div>
          <h1 className="text-4xl font-black tracking-tight text-zinc-900">Manage Habits</h1>
          <p className="text-zinc-500 font-medium mt-1">Configure your routines and categories.</p>
        </div>
        <button
          onClick={() => setShowArchived(!showArchived)}
          className={`flex items-center gap-2 px-4 py-2 rounded-2xl text-sm font-bold transition-all border-2 ${
            showArchived 
              ? 'bg-zinc-900 border-zinc-900 text-white' 
              : 'bg-white border-zinc-100 text-zinc-400 hover:border-zinc-200'
          }`}
        >
          {showArchived ? <ArchiveRestore size={18} /> : <Archive size={18} />}
          {showArchived ? 'View Active' : 'View Archived'}
        </button>
      </header>

      <div className="bg-white border border-zinc-200 rounded-3xl p-6 mb-12 shadow-sm">
        <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
          <Plus size={20} /> Add New Habit
        </h2>
        <form onSubmit={addHabit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider ml-1">Habit Title</label>
            <input 
              type="text" 
              placeholder="e.g. Morning Routine"
              className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl focus:ring-2 focus:ring-zinc-900 outline-none transition-all"
              value={newHabitTitle}
              onChange={(e) => setNewHabitTitle(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider ml-1">Category</label>
            <div className="relative">
              <Tag className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-300" size={16} />
              <input 
                type="text" 
                placeholder="e.g. Health"
                className="w-full pl-10 pr-4 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl focus:ring-2 focus:ring-zinc-900 outline-none transition-all"
                value={newHabitCategory}
                onChange={(e) => setNewHabitCategory(e.target.value)}
              />
            </div>
          </div>
          <button 
            type="submit"
            className="sm:col-span-2 py-3.5 bg-zinc-900 text-white rounded-2xl font-bold hover:bg-zinc-800 transition-all shadow-lg shadow-zinc-100"
          >
            Create Habit
          </button>
        </form>
      </div>

      <div className="space-y-12">
        {Object.entries(groupedHabits).length === 0 ? (
          <div className="text-center py-20 border-2 border-dashed border-zinc-200 rounded-3xl">
            <LayoutDashboard className="mx-auto text-zinc-300 mb-4" size={48} />
            <p className="text-zinc-500 font-medium">No habits yet.</p>
          </div>
        ) : (
          (Object.entries(groupedHabits) as [string, Habit[]][])
            .sort((a, b) => {
              const minA = Math.min(...a[1].map(h => h.order || 0));
              const minB = Math.min(...b[1].map(h => h.order || 0));
              return minA - minB;
            })
            .map(([category, categoryHabits]) => (
            <section key={category} className="space-y-4">
              <div className="flex items-center gap-3 px-1">
                <h2 className="text-xs font-black uppercase tracking-[0.2em] text-zinc-400">{category}</h2>
                <div className="flex items-center gap-1">
                  <button 
                    onClick={() => moveCategory(category, 'up')}
                    className="p-2 text-zinc-300 hover:text-zinc-600 hover:bg-zinc-50 rounded-xl transition-all active:bg-zinc-100"
                    title="Move Category Up"
                  >
                    <ChevronDown className="rotate-180" size={16} />
                  </button>
                  <button 
                    onClick={() => moveCategory(category, 'down')}
                    className="p-2 text-zinc-300 hover:text-zinc-600 hover:bg-zinc-50 rounded-xl transition-all active:bg-zinc-100"
                    title="Move Category Down"
                  >
                    <ChevronDown size={16} />
                  </button>
                </div>
                <div className="h-px bg-zinc-100 flex-1" />
              </div>
              <div className="space-y-3">
                {categoryHabits.map(habit => (
                  <div key={habit.id} className="bg-white border border-zinc-200 rounded-2xl overflow-hidden shadow-sm">
                    <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        {editingHabitId === habit.id ? (
                          <div className="flex flex-col gap-2">
                            <input 
                              type="text" 
                              className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-sm font-bold outline-none focus:ring-2 focus:ring-zinc-900"
                              value={editTitle}
                              onChange={(e) => setEditTitle(e.target.value)}
                              placeholder="Habit Title"
                            />
                            <div className="relative">
                              <Tag className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-300" size={14} />
                              <input 
                                type="text" 
                                className="w-full pl-9 pr-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-zinc-900"
                                value={editCategory}
                                onChange={(e) => setEditCategory(e.target.value)}
                                placeholder="Category"
                              />
                            </div>
                          </div>
                        ) : (
                          <button 
                            onClick={() => setExpandedHabit(expandedHabit === habit.id ? null : habit.id)}
                            className="flex items-center gap-3 font-bold text-zinc-900 hover:text-zinc-600 transition-colors text-left w-full"
                          >
                            {expandedHabit === habit.id ? <ChevronDown size={20} className="shrink-0" /> : <ChevronRight size={20} className="shrink-0" />}
                            <span className="truncate">{habit.title}</span>
                            <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400 bg-zinc-50 px-2 py-0.5 rounded-full shrink-0">
                              {habit.subhabits?.length || 0}
                            </span>
                          </button>
                        )}
                      </div>
                      
                      <div className="flex items-center gap-1 sm:border-l sm:border-zinc-100 sm:pl-4 ml-auto">
                        {editingHabitId === habit.id ? (
                          <>
                            <button 
                              onClick={() => saveEdit(habit.id)}
                              className="p-2.5 text-emerald-500 hover:bg-emerald-50 rounded-xl transition-colors active:bg-emerald-100"
                            >
                              <Check size={20} />
                            </button>
                            <button 
                              onClick={() => setEditingHabitId(null)}
                              className="p-2.5 text-zinc-400 hover:bg-zinc-50 rounded-xl transition-colors active:bg-zinc-100"
                            >
                              <X size={20} />
                            </button>
                          </>
                        ) : (
                          <>
                            <Link 
                              to={`/reminder/habit/${habit.id}`}
                              className="p-2.5 text-zinc-300 hover:text-zinc-600 transition-colors active:bg-zinc-50 rounded-xl"
                              title="Reminders"
                            >
                              <Bell size={20} />
                            </Link>
                            <button 
                              onClick={() => habit.archived ? unarchiveHabit(habit.id) : archiveHabit(habit.id)}
                              className="p-2.5 text-zinc-300 hover:text-zinc-600 transition-colors active:bg-zinc-50 rounded-xl"
                              title={habit.archived ? "Unarchive" : "Archive"}
                            >
                              {habit.archived ? <ArchiveRestore size={20} /> : <Archive size={20} />}
                            </button>
                            <button 
                              onClick={() => startEditing(habit)}
                              className="p-2.5 text-zinc-300 hover:text-zinc-600 transition-colors active:bg-zinc-50 rounded-xl"
                            >
                              <Edit2 size={20} />
                            </button>
                            <button 
                              onClick={() => deleteHabit(habit.id)}
                              className="p-2.5 text-zinc-300 hover:text-red-500 transition-colors active:bg-red-50 rounded-xl"
                            >
                              <Trash2 size={20} />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                    
                    {expandedHabit === habit.id && (
                      <div className="px-4 pb-4 pt-2 border-t border-zinc-50 space-y-3">
                        <div className="space-y-2">
                          {habit.subhabits?.filter(sub => !!sub.archived === showArchived).map(sub => (
                            <div key={sub.id} className="flex flex-col py-3 px-4 bg-zinc-50 rounded-2xl text-sm font-medium text-zinc-600 group gap-1">
                              {/* Line 1: Title */}
                              <div className="w-full min-w-0">
                                {editingSubhabitId === sub.id ? (
                                  <input 
                                    autoFocus
                                    className="w-full bg-white px-3 py-2 rounded-xl border border-zinc-200 outline-none focus:ring-2 focus:ring-zinc-900"
                                    value={editSubTitle}
                                    onChange={(e) => setEditSubTitle(e.target.value)}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') saveSubhabitEdit(habit.id, sub.id);
                                      if (e.key === 'Escape') setEditingSubhabitId(null);
                                    }}
                                  />
                                ) : (
                                  <span className="block truncate font-bold text-zinc-900">{sub.title}</span>
                                )}
                              </div>
                              
                              {/* Line 2: Controls */}
                              <div className="flex items-center justify-between w-full mt-1 pt-1 border-t border-zinc-100/50">
                                {/* Left: Sorting */}
                                <div className="flex items-center gap-1 shrink-0">
                                  {editingSubhabitId !== sub.id && (
                                    <>
                                      <button onClick={() => moveSubhabit(habit.id, sub, 'up')} className="p-2 text-zinc-300 hover:text-zinc-600 hover:bg-zinc-200 rounded-xl transition-all">
                                        <ChevronDown className="rotate-180" size={16} />
                                      </button>
                                      <button onClick={() => moveSubhabit(habit.id, sub, 'down')} className="p-2 text-zinc-300 hover:text-zinc-600 hover:bg-zinc-200 rounded-xl transition-all">
                                        <ChevronDown size={16} />
                                      </button>
                                      <div className="w-px h-4 bg-zinc-200 mx-1" />
                                    </>
                                  )}
                                </div>

                                {/* Right: Actions */}
                                <div className="flex items-center gap-1 shrink-0">
                                  {editingSubhabitId === sub.id ? (
                                    <>
                                      <button onClick={() => saveSubhabitEdit(habit.id, sub.id)} className="p-2 text-emerald-500 hover:bg-emerald-100 rounded-xl transition-colors">
                                        <Check size={18} />
                                      </button>
                                      <button onClick={() => setEditingSubhabitId(null)} className="p-2 text-zinc-400 hover:bg-zinc-200 rounded-xl transition-colors">
                                        <X size={18} />
                                      </button>
                                    </>
                                  ) : (
                                    <>
                                      <Link 
                                        to={`/reminder/subhabit/${sub.id}`}
                                        className="p-2 text-zinc-300 hover:text-zinc-600 hover:bg-zinc-200 rounded-xl transition-all"
                                        title="Reminders"
                                      >
                                        <Bell size={16} />
                                      </Link>
                                      <button 
                                        onClick={() => sub.archived ? unarchiveSubhabit(habit.id, sub.id) : archiveSubhabit(habit.id, sub.id)}
                                        className="p-2 text-zinc-300 hover:text-zinc-600 hover:bg-zinc-200 rounded-xl transition-all"
                                        title={sub.archived ? "Unarchive" : "Archive"}
                                      >
                                        {sub.archived ? <ArchiveRestore size={16} /> : <Archive size={16} />}
                                      </button>
                                      <button onClick={() => startEditingSubhabit(sub)} className="p-2 text-zinc-300 hover:text-zinc-600 hover:bg-zinc-200 rounded-xl transition-all">
                                        <Edit2 size={16} />
                                      </button>
                                      <button onClick={() => deleteSubhabit(habit.id, sub.id)} className="p-2 text-zinc-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all">
                                        <Trash2 size={16} />
                                      </button>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                        <div className="flex gap-2">
                          <input 
                            type="text" 
                            placeholder="Add subhabit..."
                            className="flex-1 px-4 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-zinc-900 transition-all"
                            value={newSubhabitTitle}
                            onChange={(e) => setNewSubhabitTitle(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && addSubhabit(habit.id)}
                          />
                          <button 
                            onClick={() => addSubhabit(habit.id)}
                            className="p-2 bg-zinc-900 text-white rounded-xl hover:bg-zinc-800 transition-all"
                          >
                            <Plus size={18} />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          ))
        )}
      </div>
    </div>
  );
};
