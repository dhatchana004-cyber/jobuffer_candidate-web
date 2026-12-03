import React from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, ShieldCheck, Mail, MapPin, ExternalLink, Zap } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-10 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          
          {/* Brand & Tagline */}
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-2">
              <img 
                src="/assets/jobbuffer-full-logo.png" 
                alt="JobBuffer Logo" 
                className="h-8 w-auto object-contain dark:brightness-110" 
                onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
              />
              <span className="text-xl font-black text-indigo-700 dark:text-indigo-400">
                JobBuffer
              </span>
            </div>
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              Buffering Talent, Delivering Careers.
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md leading-relaxed">
              JobBuffer connects top candidates with leading recruiters across India. Enjoy 1-Click Instant Apply, AI ATS resume optimization, verified company listings, and synchronized mobile and web experiences.
            </p>
            <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400 pt-1">
              <span className="flex items-center gap-1">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                Verified Employers
              </span>
              <span className="flex items-center gap-1">
                <Zap className="w-4 h-4 text-amber-500" />
                Real-Time Tracking
              </span>
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              Candidate Portal
            </h4>
            <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
              <li><Link to="/jobs" className="hover:text-indigo-600 dark:hover:text-indigo-400">Browse All Jobs</Link></li>
              <li><Link to="/applications" className="hover:text-indigo-600 dark:hover:text-indigo-400">Application Status Tracker</Link></li>
              <li><Link to="/saved" className="hover:text-indigo-600 dark:hover:text-indigo-400">Saved Jobs</Link></li>
              <li><Link to="/ai" className="hover:text-indigo-600 dark:hover:text-indigo-400">AI Resume ATS Score</Link></li>
              <li><Link to="/subscriptions" className="text-amber-600 dark:text-amber-400 font-semibold hover:underline">JoBuffer PRO Membership</Link></li>
            </ul>
          </div>

          {/* Support & Ecosystem */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              Platform Ecosystem
            </h4>
            <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
              <li>Candidate Mobile App (React Native)</li>
              <li>Candidate Web (React.js + Vite)</li>
              <li>Recruiter Web Portal</li>
              <li>Admin Central Management</li>
              <li className="pt-2 text-[11px] text-slate-500">
                Shared PostgreSQL Database & Node.js Engine
              </li>
            </ul>
          </div>

        </div>

        <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400">
          <p>© {new Date().getFullYear()} JobBuffer Inc. All rights reserved.</p>
          <p className="mt-2 sm:mt-0">
            Unified Candidate Experience • Mobile & Web Synchronized
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
