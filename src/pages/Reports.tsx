import { User } from 'firebase/auth';
import { BarChart3, Calendar, Grid3X3, Layers, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';

interface ReportsPageProps {
  user: User;
}

export const ReportsPage = ({ user }: ReportsPageProps) => {
  const reports = [
    {
      title: "Calendar Report",
      description: "Visual overview of your habit consistency across the month.",
      icon: <Calendar className="text-blue-500" size={24} />,
      link: "/reports/calendar",
      color: "bg-blue-50"
    },
    {
      title: "Monthly Matrix (Full)",
      description: "Detailed matrix showing both habits and subhabits completion.",
      icon: <Layers className="text-emerald-500" size={24} />,
      link: "/reports/matrix-all",
      color: "bg-emerald-50"
    },
    {
      title: "Monthly Matrix (Habits)",
      description: "Focus on your top-level habit performance.",
      icon: <Grid3X3 className="text-amber-500" size={24} />,
      link: "/reports/matrix-habits",
      color: "bg-amber-50"
    },
    {
      title: "Monthly Matrix (Subhabits)",
      description: "Drill down into the specific sub-tasks of your habits.",
      icon: <BarChart3 className="text-purple-500" size={24} />,
      link: "/reports/matrix-subhabits",
      color: "bg-purple-50"
    }
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 py-12 pb-32">
      <header className="mb-12">
        <h1 className="text-4xl font-black tracking-tighter mb-2">Reports</h1>
        <p className="text-zinc-500 font-medium">Analyze your progress and stay consistent.</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {reports.map((report, idx) => (
          <motion.div
            key={report.link}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1 }}
          >
            <Link 
              to={report.link}
              className="group block p-6 bg-white border border-zinc-200 rounded-3xl hover:border-zinc-900 transition-all hover:shadow-xl hover:shadow-zinc-200/50"
            >
              <div className="flex items-start justify-between mb-4">
                <div className={`p-3 ${report.color} rounded-2xl`}>
                  {report.icon}
                </div>
                <div className="p-2 text-zinc-300 group-hover:text-zinc-900 transition-colors">
                  <ArrowRight size={20} />
                </div>
              </div>
              <h3 className="text-xl font-bold mb-2">{report.title}</h3>
              <p className="text-zinc-500 text-sm leading-relaxed">
                {report.description}
              </p>
            </Link>
          </motion.div>
        ))}
      </div>
    </div>
  );
};
