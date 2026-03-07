import { useEffect, useState } from 'react';
import { 
  BrowserRouter as Router, 
  Routes, 
  Route, 
  Navigate
} from 'react-router-dom';
import { onAuthStateChanged, User, signOut } from 'firebase/auth';
import { auth } from './lib/firebase';
import { getUserSettings } from './lib/user';
import { requestNotificationPermission } from './lib/notifications';
import { TodayPage } from './pages/Today';
import { HistoryPage } from './pages/History';
import { LoginPage } from './pages/Login';
import { LandingPage } from './pages/Landing';
import { HabitsPage } from './pages/Habits';
import { ReportsPage } from './pages/Reports';
import { CalendarReport } from './pages/reports/CalendarReport';
import { MatrixAllReport } from './pages/reports/MatrixAllReport';
import { MatrixHabitsReport } from './pages/reports/MatrixHabitsReport';
import { MatrixSubhabitsReport } from './pages/reports/MatrixSubhabitsReport';
import { ProfilePage } from './pages/Profile';
import { SettingsPage } from './pages/Settings';
import { ReminderSettings } from './pages/ReminderSettings';
import { LogOut, CheckCircle2, Calendar, ListChecks, BarChart3, User as UserIcon } from 'lucide-react';
import { NavLink, Link } from 'react-router-dom';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [timezone, setTimezone] = useState<string>(Intl.DateTimeFormat().resolvedOptions().timeZone);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        requestNotificationPermission(u.uid);
        const settings = await getUserSettings(u.uid);
        if (settings?.timezone) {
          setTimezone(settings.timezone);
        }
      }
      setLoading(false);
    });
    return () => unsub();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50">
        <div className="w-12 h-12 border-4 border-zinc-200 border-t-zinc-900 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <Router>
      <div className="min-h-screen bg-zinc-50 text-zinc-900 font-sans selection:bg-zinc-900 selection:text-white">
        {user && (
          <nav className="bg-white border-b border-zinc-200 sticky top-0 z-50">
            <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
              <Link to="/" className="flex items-center gap-2 font-black text-xl tracking-tighter">
                <div className="w-8 h-8 bg-zinc-900 rounded-lg flex items-center justify-center text-white">
                  <CheckCircle2 size={20} />
                </div>
                <span>HabitFlow Pro</span>
              </Link>
              
              <div className="flex items-center gap-6">
                <div className="hidden md:flex items-center gap-1">
                  <NavLink 
                    to="/today" 
                    className={({ isActive }) => `px-3 py-2 rounded-xl text-sm font-bold transition-all flex items-center gap-2 ${isActive ? 'bg-zinc-100 text-zinc-900' : 'text-zinc-400 hover:text-zinc-600'}`}
                  >
                    <Calendar size={18} />
                    Today
                  </NavLink>
                  <NavLink 
                    to="/habits" 
                    className={({ isActive }) => `px-3 py-2 rounded-xl text-sm font-bold transition-all flex items-center gap-2 ${isActive ? 'bg-zinc-100 text-zinc-900' : 'text-zinc-400 hover:text-zinc-600'}`}
                  >
                    <ListChecks size={18} />
                    Habits
                  </NavLink>
                  <NavLink 
                    to="/reports" 
                    className={({ isActive }) => `px-3 py-2 rounded-xl text-sm font-bold transition-all flex items-center gap-2 ${isActive ? 'bg-zinc-100 text-zinc-900' : 'text-zinc-400 hover:text-zinc-600'}`}
                  >
                    <BarChart3 size={18} />
                    Reports
                  </NavLink>
                </div>

                <div className="hidden md:block h-6 w-px bg-zinc-100 mx-2" />

                <div className="flex items-center gap-4">
                  <div className="hidden sm:block text-right">
                    <p className="text-sm font-bold leading-none">{user.displayName}</p>
                    <p className="text-xs text-zinc-400 font-medium">{user.email}</p>
                  </div>
                  <button
                    onClick={() => signOut(auth)}
                    className="p-2 text-zinc-400 hover:text-red-500 transition-colors"
                    title="Logout"
                  >
                    <LogOut size={20} />
                  </button>
                </div>
              </div>
            </div>
          </nav>
        )}
        
        <main className="pb-20 md:pb-0">
          <Routes>
            <Route path="/login" element={!user ? <LoginPage /> : <Navigate to="/today" />} />
            <Route path="/today" element={user ? <TodayPage user={user} timezone={timezone} /> : <Navigate to="/login" />} />
            <Route path="/history" element={user ? <HistoryPage user={user} timezone={timezone} /> : <Navigate to="/login" />} />
            <Route path="/habits" element={user ? <HabitsPage user={user} /> : <Navigate to="/login" />} />
            <Route path="/reports" element={user ? <ReportsPage user={user} /> : <Navigate to="/login" />} />
            <Route path="/reports/calendar" element={user ? <CalendarReport user={user} timezone={timezone} /> : <Navigate to="/login" />} />
            <Route path="/reports/matrix-all" element={user ? <MatrixAllReport user={user} timezone={timezone} /> : <Navigate to="/login" />} />
            <Route path="/reports/matrix-habits" element={user ? <MatrixHabitsReport user={user} timezone={timezone} /> : <Navigate to="/login" />} />
            <Route path="/reports/matrix-subhabits" element={user ? <MatrixSubhabitsReport user={user} timezone={timezone} /> : <Navigate to="/login" />} />
            <Route path="/profile" element={user ? <ProfilePage user={user} /> : <Navigate to="/login" />} />
            <Route path="/settings" element={user ? <SettingsPage user={user} onTimezoneChange={setTimezone} /> : <Navigate to="/login" />} />
            <Route path="/reminder/:type/:id" element={user ? <ReminderSettings user={user} /> : <Navigate to="/login" />} />
            <Route path="/" element={user ? <Navigate to="/today" /> : <LandingPage />} />
          </Routes>
        </main>

        {user && (
          <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-zinc-200 px-6 py-3 z-50 flex items-center justify-between shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">
            <NavLink 
              to="/today" 
              className={({ isActive }) => `flex flex-col items-center gap-1 transition-all ${isActive ? 'text-zinc-900' : 'text-zinc-400'}`}
            >
              <CheckCircle2 size={24} />
              <span className="text-[10px] font-black uppercase tracking-widest">Today</span>
            </NavLink>
            <NavLink 
              to="/habits" 
              className={({ isActive }) => `flex flex-col items-center gap-1 transition-all ${isActive ? 'text-zinc-900' : 'text-zinc-400'}`}
            >
              <ListChecks size={24} />
              <span className="text-[10px] font-black uppercase tracking-widest">Habits</span>
            </NavLink>
            <NavLink 
              to="/profile" 
              className={({ isActive }) => `flex flex-col items-center gap-1 transition-all ${isActive ? 'text-zinc-900' : 'text-zinc-400'}`}
            >
              <UserIcon size={24} />
              <span className="text-[10px] font-black uppercase tracking-widest">Profile</span>
            </NavLink>
          </nav>
        )}
      </div>
    </Router>
  );
}
