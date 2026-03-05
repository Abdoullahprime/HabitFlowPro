import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ArrowRight } from 'lucide-react';

export const LandingPage: React.FC = () => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-zinc-50 px-4">
      <div className="max-w-md w-full space-y-8 p-10 bg-white rounded-3xl shadow-sm border border-zinc-200 text-center">
        <div className="flex flex-col items-center">
          <div className="w-20 h-20 bg-zinc-900 rounded-3xl flex items-center justify-center text-white mb-6 shadow-xl shadow-zinc-200">
            <CheckCircle2 size={48} />
          </div>
          <h1 className="text-4xl font-black tracking-tighter text-zinc-900">HabitFlow Pro</h1>
          <p className="mt-3 text-zinc-500 font-medium">Master your routines with hierarchical tracking.</p>
        </div>
        
        <Link
          to="/login"
          className="w-full flex items-center justify-center gap-3 px-6 py-4 bg-zinc-900 text-white rounded-2xl font-bold hover:bg-zinc-800 transition-all group"
        >
          Continue
          <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
        </Link>
        
        <p className="text-xs text-zinc-400 font-medium">
          The ultimate hierarchical habit tracker.
        </p>
      </div>
    </div>
  );
};
