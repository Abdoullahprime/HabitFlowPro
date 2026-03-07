import { format, startOfMonth, endOfMonth, eachDayOfInterval, getDaysInMonth } from 'date-fns';
import { getDoneKey, getCheckinId } from './habits';
import { doc, getDoc } from 'firebase/firestore';
import { db } from './firebase';

/**
 * Returns YYYY-MM-DD in user timezone
 */
export const getDayKey = (date: Date): string => {
  return format(date, 'yyyy-MM-dd');
};

/**
 * Get all days in a month as Date objects
 */
export const getMonthDays = (year: number, month: number): Date[] => {
  const date = new Date(year, month - 1, 1);
  return eachDayOfInterval({
    start: startOfMonth(date),
    end: endOfMonth(date)
  });
};

/**
 * Build checkin IDs for a whole month
 */
export const buildCheckinIds = (uid: string, year: number, month: number): string[] => {
  const days = getMonthDays(year, month);
  return days.map(day => getCheckinId(uid, getDayKey(day)));
};

/**
 * Fetch all checkins for a month in parallel
 */
export const fetchMonthlyCheckins = async (uid: string, year: number, month: number): Promise<Record<string, any>> => {
  const ids = buildCheckinIds(uid, year, month);
  const results: Record<string, any> = {};
  
  await Promise.all(ids.map(async (id) => {
    const snap = await getDoc(doc(db, "checkins", id));
    if (snap.exists()) {
      const data = snap.data();
      results[data.date] = data.done || {};
    }
  }));
  
  return results;
};

/**
 * Color coding for habit cells
 */
export const cellColorHabit = (doneCount: number, total: number): string => {
  if (total === 0) return 'bg-zinc-100';
  if (doneCount === 0) return 'bg-red-500';
  if (doneCount === total) return 'bg-green-500';
  return 'bg-yellow-500';
};

/**
 * Color coding for subhabit cells
 */
export const cellColorSubhabit = (done: boolean): string => {
  return done ? 'bg-green-500' : 'bg-red-500';
};

/**
 * Computes habit completion status based on subhabits
 * @param habitId The ID of the parent habit
 * @param subhabitIds Array of subhabit IDs
 * @param doneMap The checkin done map
 */
export const computeHabitStatus = (
  habitId: string,
  subhabitIds: string[],
  doneMap: Record<string, boolean>
) => {
  const total = subhabitIds.length;
  if (total === 0) {
    const isDone = !!doneMap[getDoneKey(habitId, "__main__")];
    return { 
      doneCount: isDone ? 1 : 0, 
      total: 1, 
      percent: isDone ? 100 : 0, 
      color: isDone ? 'bg-green-500' : 'bg-red-500', 
      textColor: isDone ? 'text-green-600' : 'text-red-600' 
    };
  }

  const doneCount = subhabitIds.filter(subId => doneMap[getDoneKey(habitId, subId)]).length;
  const percent = Math.round((doneCount / total) * 100);

  let color = 'bg-red-500';
  let textColor = 'text-red-600';
  
  if (percent === 100) {
    color = 'bg-green-500';
    textColor = 'text-green-600';
  } else if (percent > 0) {
    color = 'bg-yellow-500';
    textColor = 'text-yellow-600';
  }

  return { doneCount, total, percent, color, textColor };
};
