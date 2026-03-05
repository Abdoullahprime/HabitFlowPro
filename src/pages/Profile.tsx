import { User, signOut } from 'firebase/auth';
import { auth } from '../lib/firebase';
import { LogOut, BarChart3, User as UserIcon, ChevronRight, Settings, Shield, Bell } from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';

interface ProfilePageProps {
  user: User;
}

export const ProfilePage = ({ user }: ProfilePageProps) => {
  const menuItems = [
    {
      title: "Reports & Analytics",
      description: "View your habit consistency and progress reports.",
      icon: <BarChart3 className="text-emerald-500" size={20} />,
      link: "/reports",
      color: "bg-emerald-50"
    },
    {
      title: "Account Settings",
      description: "Manage your profile information and preferences.",
      icon: <Settings className="text-blue-500" size={20} />,
      link: "/settings",
      color: "bg-blue-50"
    },
    {
      title: "Notifications",
      description: "Configure your daily reminders and alerts.",
      icon: <Bell className="text-amber-500" size={20} />,
      link: "#",
      color: "bg-amber-50"
    },
    {
      title: "Privacy & Security",
      description: "Manage your data and security settings.",
      icon: <Shield className="text-purple-500" size={20} />,
      link: "#",
      color: "bg-purple-50"
    }
  ];

  return (
    <div className="max-w-2xl mx-auto px-4 py-12 pb-32">
      <header className="mb-12 text-center">
        <div className="w-24 h-24 bg-zinc-900 rounded-3xl flex items-center justify-center text-white mx-auto mb-6 shadow-xl shadow-zinc-200">
          {user.photoURL ? (
            <img src={user.photoURL} alt={user.displayName || ''} className="w-full h-full object-cover rounded-3xl" />
          ) : (
            <UserIcon size={40} />
          )}
        </div>
        <h1 className="text-3xl font-black tracking-tighter mb-1">{user.displayName}</h1>
        <p className="text-zinc-500 font-medium">{user.email}</p>
      </header>

      <div className="space-y-4">
        {menuItems.map((item, idx) => (
          <motion.div
            key={item.title}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.05 }}
          >
            <Link
              to={item.link}
              className="group flex items-center gap-4 p-4 bg-white border border-zinc-200 rounded-2xl hover:border-zinc-900 transition-all active:scale-[0.98]"
            >
              <div className={`p-3 ${item.color} rounded-xl`}>
                {item.icon}
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-sm">{item.title}</h3>
                <p className="text-xs text-zinc-500">{item.description}</p>
              </div>
              <ChevronRight size={18} className="text-zinc-300 group-hover:text-zinc-900 transition-colors" />
            </Link>
          </motion.div>
        ))}
      </div>

      <div className="mt-12 pt-8 border-t border-zinc-100">
        <button
          onClick={() => signOut(auth)}
          className="w-full flex items-center justify-center gap-2 p-4 bg-red-50 text-red-600 rounded-2xl font-bold text-sm hover:bg-red-100 transition-colors active:scale-[0.98]"
        >
          <LogOut size={18} />
          Sign Out
        </button>
      </div>
    </div>
  );
};
