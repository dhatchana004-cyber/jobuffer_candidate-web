import React, { useState } from 'react';
import { 
  Server, Moon, Sun, ShieldCheck, Database, RefreshCw, 
  ExternalLink, CheckCircle2, AlertCircle 
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { 
  activeBaseUrl, 
  setActiveServerUrl, 
  discoverFastestServer, 
  testServerConnection, 
  PRODUCTION_CLOUD_URL, 
  LOCAL_SERVER_PORT_5008 
} from '../../services/api';

export const Settings: React.FC = () => {
  const { isDarkMode, toggleTheme } = useTheme();
  const { user } = useAuth();

  const [currentUrl, setCurrentUrl] = useState(activeBaseUrl);
  const [testing, setTesting] = useState(false);
  const [pingResult, setPingResult] = useState<{ success: boolean; latencyMs: number; message: string } | null>(null);

  const handleTestPing = async () => {
    setTesting(true);
    setPingResult(null);
    const res = await testServerConnection(currentUrl);
    setTesting(false);
    setPingResult(res);
  };

  const handleSwitchServer = (url: string) => {
    setActiveServerUrl(url);
    setCurrentUrl(url);
    setPingResult(null);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
          Settings & Environment
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
          Configure appearance, backend server endpoints, and view ecosystem synchronization
        </p>
      </div>

      {/* 1. Theme Configuration */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 border border-slate-200 dark:border-slate-700 shadow-xs flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Appearance & Theme</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Toggle between Light mode and Dark mode
          </p>
        </div>
        <button
          onClick={toggleTheme}
          className="flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 transition-all cursor-pointer text-xs font-bold"
        >
          {isDarkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          <span>{isDarkMode ? 'Dark Mode (Active)' : 'Light Mode (Active)'}</span>
        </button>
      </div>

      {/* 2. Backend Server & API Endpoint */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 border border-slate-200 dark:border-slate-700 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Server className="w-4 h-4 text-indigo-600" />
              <span>Backend API Server Endpoint</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Direct connection to the shared Node.js + Express backend
            </p>
          </div>

          <button
            onClick={handleTestPing}
            disabled={testing}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 text-slate-700 dark:text-slate-300 transition-all cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${testing ? 'animate-spin' : ''}`} />
            <span>Test Latency</span>
          </button>
        </div>

        {/* Current URL Box */}
        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900 font-mono text-xs text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 flex items-center justify-between">
          <span className="truncate">{currentUrl}</span>
          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 shrink-0 ml-2">
            Connected
          </span>
        </div>

        {pingResult && (
          <div
            className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 ${
              pingResult.success
                ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                : 'bg-red-50 text-red-800 dark:bg-red-950/60 dark:text-red-300'
            }`}
          >
            {pingResult.success ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <AlertCircle className="w-4 h-4 text-red-600" />}
            <span>{pingResult.message}</span>
          </div>
        )}

        {/* Quick Endpoint Switch Buttons */}
        <div className="flex flex-wrap gap-2 pt-2">
          <button
            onClick={() => handleSwitchServer(LOCAL_SERVER_PORT_5008)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
              currentUrl === LOCAL_SERVER_PORT_5008
                ? 'bg-indigo-50 border-indigo-500 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-400'
                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            Local Dev (Port 5008)
          </button>
          <button
            onClick={() => handleSwitchServer(PRODUCTION_CLOUD_URL)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
              currentUrl === PRODUCTION_CLOUD_URL
                ? 'bg-indigo-50 border-indigo-500 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-400'
                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            Cloud Production (api.jobuffer.com)
          </button>
        </div>
      </div>

      {/* 3. Shared Ecosystem Architecture */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 border border-slate-200 dark:border-slate-700 shadow-xs space-y-4">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Database className="w-4 h-4 text-emerald-600" />
          <span>Shared Platform Architecture</span>
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          All applications communicate with the single source of truth:
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
            <span className="font-bold text-indigo-600 dark:text-indigo-400 block">Candidate Mobile App</span>
            <span className="text-slate-500">React Native / Expo (jobuffer app)</span>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 ring-1 ring-indigo-500">
            <span className="font-bold text-indigo-600 dark:text-indigo-400 block">Candidate Web (This App)</span>
            <span className="text-slate-500">React.js + Vite + TypeScript</span>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
            <span className="font-bold text-slate-700 dark:text-slate-300 block">Recruiter Web</span>
            <span className="text-slate-500">React Web Portal (jobuffer web 2)</span>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
            <span className="font-bold text-slate-700 dark:text-slate-300 block">Shared Database</span>
            <span className="text-slate-500">PostgreSQL + Prisma ORM</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
