import { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import { getUserSettings, updateUserSettings } from '../lib/user';
import { motion } from 'motion/react';
import { ChevronLeft, Globe, Save, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';

interface SettingsPageProps {
  user: User;
  onTimezoneChange: (tz: string) => void;
}

export const SettingsPage = ({ user, onTimezoneChange }: SettingsPageProps) => {
  const [timezone, setTimezone] = useState<string>(Intl.DateTimeFormat().resolvedOptions().timeZone);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  const timezones = Intl.supportedValuesOf('timeZone');

  useEffect(() => {
    const fetchSettings = async () => {
      const settings = await getUserSettings(user.uid);
      if (settings) {
        if (settings.timezone) setTimezone(settings.timezone);
      }
      setLoading(false);
    };
    fetchSettings();
  }, [user.uid]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateUserSettings(user.uid, { timezone });
      onTimezoneChange(timezone);
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    } catch (error) {
      console.error("Error saving settings:", error);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50">
        <div className="w-12 h-12 border-4 border-zinc-200 border-t-zinc-900 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-12 pb-32">
      <header className="mb-12">
        <Link 
          to="/profile" 
          className="inline-flex items-center gap-2 text-zinc-400 hover:text-zinc-900 font-bold text-sm transition-colors mb-6"
        >
          <ChevronLeft size={18} />
          Back to Profile
        </Link>
        <h1 className="text-4xl font-black tracking-tighter">Account Settings</h1>
        <p className="text-zinc-500 font-medium mt-2">Manage your preferences and account information.</p>
      </header>

      <div className="space-y-8">
        <section className="bg-white border border-zinc-200 rounded-3xl p-6 md:p-8 shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
              <Globe size={20} />
            </div>
            <div>
              <h2 className="font-bold text-lg">Timezone Settings</h2>
              <p className="text-xs text-zinc-500">All habit tracking and reports will use this timezone.</p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-black uppercase tracking-widest text-zinc-400 mb-2">
                Select Timezone
              </label>
              <select
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="w-full bg-zinc-50 border border-zinc-200 rounded-2xl p-4 font-bold text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900 focus:border-transparent transition-all"
              >
                {timezones.map((tz) => (
                  <option key={tz} value={tz}>
                    {tz.replace(/_/g, ' ')}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        <div className="flex items-center justify-between gap-4">
          <div className="flex-1">
            {showSuccess && (
              <motion.div 
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex items-center gap-2 text-emerald-600 font-bold text-sm"
              >
                <CheckCircle2 size={18} />
                Settings saved successfully!
              </motion.div>
            )}
          </div>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 bg-zinc-900 text-white px-8 py-4 rounded-2xl font-bold hover:bg-zinc-800 transition-all active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none shadow-lg shadow-zinc-200"
          >
            {saving ? (
              <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
            ) : (
              <Save size={18} />
            )}
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
};
