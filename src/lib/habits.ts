import { 
  doc, 
  setDoc, 
  updateDoc, 
  collection, 
  writeBatch, 
  serverTimestamp,
  getDoc
} from "firebase/firestore";
import { db } from "./firebase";
import { format } from "date-fns";
import { toZonedTime } from "date-fns-tz";

export interface SubHabit {
  id: string;
  title: string;
  order: number;
  active: boolean;
  archived?: boolean;
}

export interface Habit {
  id: string;
  uid: string;
  title: string;
  category?: string;
  order: number;
  createdAt: any;
  subhabits?: SubHabit[];
  archived?: boolean;
}

export interface Reminder {
  id?: string;
  uid: string;
  targetType: "habit" | "subhabit";
  targetId: string;
  enabled: boolean;
  frequency: "daily" | "weekly" | "bi-weekly" | "monthly" | "multiple-days";
  time: string;
  daysOfWeek?: number[];
  dayOfMonth?: number;
  specificDate?: string;
  lastSentAt?: any;
  createdAt: any;
  updatedAt: any;
}

export interface Checkin {
  uid: string;
  date: string;
  done: Record<string, boolean>;
  notes?: string;
  updatedAt: any;
}

export const getTodayStr = (timezone?: string) => {
  const date = timezone ? toZonedTime(new Date(), timezone) : new Date();
  return format(date, "yyyy-MM-dd");
};

export const getCheckinId = (uid: string, date: string) => `${uid}_${date}`;

export const toggleSubhabit = async (uid: string, date: string, habitId: string, subId: string, isDone: boolean) => {
  const checkinId = getCheckinId(uid, date);
  const checkinRef = doc(db, "checkins", checkinId);
  const key = getDoneKey(habitId, subId);
  
  const snap = await getDoc(checkinRef);
  if (snap.exists()) {
    await updateDoc(checkinRef, {
      [`done.${key}`]: isDone,
      updatedAt: serverTimestamp()
    });
  } else {
    await setDoc(checkinRef, {
      uid,
      date,
      done: { [key]: isDone },
      updatedAt: serverTimestamp()
    });
  }
};

// Using _ as a safe separator for Firestore map keys (avoiding / which breaks updateDoc dot notation)
export const getDoneKey = (habitId: string, subId: string) => `${habitId}_${subId}`;

export const toggleAllSubhabitsForHabit = async (uid: string, date: string, habit: Habit, isDone: boolean) => {
  const checkinId = getCheckinId(uid, date);
  const checkinRef = doc(db, "checkins", checkinId);
  
  const updates: Record<string, boolean> = {};
  if (!habit.subhabits || habit.subhabits.length === 0) {
    updates[`done.${getDoneKey(habit.id, "__main__")}`] = isDone;
  } else {
    habit.subhabits.forEach(sub => {
      updates[`done.${getDoneKey(habit.id, sub.id)}`] = isDone;
    });
  }
  
  const snap = await getDoc(checkinRef);
  if (snap.exists()) {
    await updateDoc(checkinRef, {
      ...updates,
      updatedAt: serverTimestamp()
    });
  } else {
    const doneMap: Record<string, boolean> = {};
    if (!habit.subhabits || habit.subhabits.length === 0) {
      doneMap[getDoneKey(habit.id, "__main__")] = isDone;
    } else {
      habit.subhabits.forEach(sub => {
        doneMap[getDoneKey(habit.id, sub.id)] = isDone;
      });
    }
    await setDoc(checkinRef, {
      uid,
      date,
      done: doneMap,
      updatedAt: serverTimestamp()
    });
  }
};

export const computeHabitStatus = (habit: Habit, doneMap: Record<string, boolean>) => {
  const activeSubhabits = habit.subhabits?.filter(sub => !sub.archived) || [];
  
  if (activeSubhabits.length === 0) {
    const isDone = !!doneMap[getDoneKey(habit.id, "__main__")];
    return { 
      done: isDone ? 1 : 0, 
      total: 1, 
      color: isDone ? 'bg-green-500' : 'bg-red-500' 
    };
  }
  
  const total = activeSubhabits.length;
  const doneCount = activeSubhabits.filter(sub => doneMap[getDoneKey(habit.id, sub.id)]).length;
  
  let color = 'bg-red-500';
  if (doneCount === total) {
    color = 'bg-green-500';
  } else if (doneCount > 0) {
    color = 'bg-yellow-500';
  }
  
  return { done: doneCount, total, color };
};

export const HABIT_SEED = [
  {
    title: "Pray",
    category: "Spiritual",
    subhabits: [
      "Pray five time daily",
      "Pray on time",
      "Pray sunnah",
      "Make Dua’a after prayers",
      "Make istigfhar multiple times",
      "Read Quran daily",
      "Read Quran at fajr",
      "Learn Arabic",
      "Practice Gratitude toward Allah",
      "Read/listen to surah Al-Kahf on Fridays",
      "Fast at least once a week (or twice)",
      "Study Arabic at least one day on the weekend",
      "Listen to Quran translation & transliteration",
      "Read Quran translation"
    ],
  },
  {
    title: "Meditation",
    category: "Mindfulness",
    subhabits: [
      "Beginner meditation 3 times daily",
      "Practice guided meditation",
      "Reflective meditation",
      "Buteyko meditation",
      "Shower meditation",
      "Enjoy nature (beach/forest)",
      "Meditate after Quranic recitation after fajr",
      "Practice mindful meditation",
      "Practice sitting posture",
      "Stretch before and after meditation practice",
      "Progress meditation time"
    ],
  },
  {
    title: "Current events",
    category: "Knowledge",
    subhabits: [
      "Read newspapers daily",
      "Listen to radio while driving",
      "Listen to podcast",
      "Watch Gambian news",
      "Watch international news",
      "Check Twitter 30 mins daily",
      "Talk about current events"
    ],
  },
  {
    title: "Lateral thinking",
    category: "Mind",
    subhabits: [
      "Play sudoku",
      "Play chess",
      "Play word games",
      "Solve math puzzle",
      "Play solitaire",
      "Solve crossword puzzle",
      "Solve 3 IQ/Mensa tests",
      "Solve Rubik’s cube"
    ],
  },
  {
    title: "Language",
    category: "Skills",
    subhabits: [
      "Practice Duolingo",
      "French practice",
      "Arabic practice",
      "Learn 1 new word daily",
      "Mandinka practice",
      "English practice",
      "Wolof practice",
      "Study grammar of languages",
      "Relearn English",
      "Change English speaking style",
      "Relearn Wolof",
      "Change Wolof speaking style",
      "Learn one phrase/conversation weekly"
    ],
  },
  {
    title: "Research",
    category: "Skills",
    subhabits: [
      "Research one topic in depth",
      "Write research report on subject",
      "Maintain one thesis/report in progress"
    ],
  },
  {
    title: "Sleep",
    category: "Health",
    subhabits: [
      "Sleep 6–9 hours",
      "7 hours on weekdays",
      "8–9 hours on weekends",
      "Wake up early (5–6am)",
      "Go to bed early (10–11pm)"
    ],
  },
  {
    title: "Reading",
    category: "Knowledge",
    subhabits: [
      "Read daily",
      "Read before bed",
      "Read 30 min minimum",
      "Read programming/career related daily",
      "Read fiction or non-fiction",
      "Read Quran at fajr and before bed"
    ],
  },
  {
    title: "Expert Coaching",
    category: "Growth",
    subhabits: [
      "Listen to tech podcast",
      "Listen to educational podcast",
      "Watch TED/online tutorials",
      "Watch lectures/professors/researchers videos",
      "Take online classes"
    ],
  },
  {
    title: "Journal",
    category: "Mind",
    subhabits: [
      "Write thoughts in journal",
      "Write about thoughts (meta cognition)",
      "Write down ideas/speeches/poems/designs",
      "Track thoughts and expand insights",
      "Write personal philosophies"
    ],
  },
  {
    title: "Asynchronous Project",
    category: "Work",
    subhabits: [
      "Work on tech project 1 hour",
      "Work on house project (weekend 1–2 hours)",
      "Work on parents project (weekend)",
      "Work on personal projects (1–2 hours)",
      "Business plan",
      "Organize routine",
      "Organize computers",
      "House repairs",
      "Feasibility plan",
      "Create budget / write article",
      "Mentor"
    ],
  },
  {
    title: "Exercise",
    category: "Health",
    subhabits: [
      "Minimum 100 reps of one exercise (e.g., pushups)",
      "Yoga/stretch daily 30 mins",
      "Run minimum twice weekly",
      "Practice sports often",
      "Play basketball/soccer bi-weekly",
      "Climb or slackline bi-weekly",
      "Go on walks often",
      "Stretch before bed",
      "Lift heavy at gym daily except Sunday"
    ],
  },
  {
    title: "Financial",
    category: "Life",
    subhabits: [
      "Create a budget (monthly/daily/yearly)",
      "Maintain saving plan",
      "Track daily spending",
      "Monitor spending & implement discipline",
      "Be responsible with money",
      "Establish multiple revenue streams",
      "Seek/maintain investment options",
      "Start a small business",
      "Study financial accounting",
      "Bookkeep personal and business finances"
    ],
  },
  {
    title: "Creative Recreation",
    category: "Hobbies",
    subhabits: [
      "Draw daily",
      "Paint at least once a week",
      "Play guitar/piano on weekend",
      "Study art daily",
      "Study music theory on weekends"
    ],
  },
  {
    title: "Social",
    category: "Social",
    subhabits: [
      "Spend time with immediate family",
      "Visit/call extended family",
      "Visit neighbor/close friends",
      "Call mum/sister/niece",
      "Call siblings at least twice daily",
      "Visit grandma every two days",
      "Listen more",
      "Practice better communication",
      "More eye contact",
      "Enunciate when speaking",
      "Be more assertive",
      "Be authentic and communicate thoughts",
      "Check on friends often"
    ],
  },
  {
    title: "Professional Management",
    category: "Work",
    subhabits: [
      "Work hours 8am–4pm",
      "Arrive before 8:30",
      "Declutter workspace",
      "Open 1 tab at a time (max 3)",
      "Have/optimize work routine",
      "Use task manager",
      "Track tasks and follow todo list",
      "Improve programming (JS/SQL/C#)",
      "Improve engineering methodology",
      "Learn marketing skill",
      "Learn accounting",
      "Learn business management"
    ],
  },
  {
    title: "Plan Next Day",
    category: "Productivity",
    subhabits: [
      "Use calendar",
      "Track spending",
      "Review budget",
      "Plan week/month/year or review",
      "Make time for family/friends",
      "Write personal plan night before",
      "Write work plan at end of day",
      "Review work plan at night",
      "Write minimum 5 tasks for tomorrow",
      "Plan meals",
      "Plan personal work at end of day",
      "Devise weekend routine",
      "Plan study timetable"
    ],
  },
  {
    title: "Personal Management",
    category: "Life",
    subhabits: [
      "Make bed after waking up",
      "Clean utensils immediately after use",
      "Tidy apartment / reduce clutter",
      "Reorganize routine",
      "Organize room after work",
      "Dust & make bed before sleeping",
      "Set online boundaries",
      "Go minimal",
      "Take break (DND/airplane mode)",
      "Track habits",
      "Remove activities out of bedroom",
      "Brush before bed",
      "Stretch before bed"
    ],
  },
  {
    title: "Nutrition",
    category: "Health",
    subhabits: [
      "Minimum 2 eggs for breakfast",
      "Take vitamins",
      "Avoid sugar (use honey/brown sugar)",
      "Eat moringa",
      "Eat 3–6 times daily",
      "Take omega-3",
      "Drink 8 glasses / 2 bottles of water",
      "Drink 1.5 glass water on waking",
      "Put water beside bed",
      "Drink 1 glass water before bed",
      "Eat more green foods",
      "Eat more nuts",
      "Reduce fast food",
      "Reduce/cut gluten and dairy",
      "Monitor sugar spikes/allergies"
    ],
  },
];

export const seedHabits = async (uid: string) => {
  const batch = writeBatch(db);
  
  for (let i = 0; i < HABIT_SEED.length; i++) {
    const s = HABIT_SEED[i];
    const habitRef = doc(collection(db, "habits"));
    batch.set(habitRef, {
      uid,
      title: s.title,
      category: s.category || "Uncategorized",
      order: i,
      createdAt: serverTimestamp()
    });
    
    for (let j = 0; j < s.subhabits.length; j++) {
      const subRef = doc(collection(db, "habits", habitRef.id, "subhabits"));
      batch.set(subRef, {
        title: s.subhabits[j],
        order: j,
        active: true
      });
    }
  }
  
  await batch.commit();
};
