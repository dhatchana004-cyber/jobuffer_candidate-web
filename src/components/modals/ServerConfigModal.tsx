import React, { useState } from 'react';
import { Server, Wifi, CheckCircle2, AlertCircle, RefreshCw, X, Zap, Globe } from 'lucide-react';
import { 
  activeBaseUrl, 
  setActiveServerUrl, 
  discoverFastestServer, 
  testServerConnection, 
  PRODUCTION_CLOUD_URL, 
  LOCAL_SERVER_PORT_5008, 
  LOCAL_SERVER_PORT_5000 
} from '../../services/api';

interface ServerConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ServerConfigModal: React.FC<ServerConfigModalProps> = ({ isOpen, onClose }) => {
  const [currentUrl, setCurrentUrl] = useState(activeBaseUrl);
  const [customInput, setCustomInput] = useState('');
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string; latencyMs?: number } | null>(null);

  if (!isOpen) return null;

  const handleSelectUrl = async (url: string) => {
    setActiveServerUrl(url);
    setCurrentUrl(url);
    setTestResult(null);
  };

  const handleRunPing = async (urlToTest?: string) => {
    setTesting(true);
    setTestResult(null);
    const target = urlToTest || currentUrl;
    const res = await testServerConnection(target);
    setTesting(false);
    setTestResult(res);
  };

  const handleAutoDetect = async () => {
    setTesting(true);
    setTestResult(null);
    const fastest = await discoverFastestServer();
    setTesting(false);
    setCurrentUrl(fastest);
    setTestResult({
      success: true,
      message: `Auto-switched to fastest endpoint: ${fastest}`,
    });
  };

  const handleSaveCustom = () => {
    if (customInput.trim()) {
      let formatted = customInput.trim();
      if (!formatted.startsWith('http://') && !formatted.startsWith('https://')) {
        formatted = `http://${formatted}`;
      }
      if (!formatted.endsWith('/api')) {
        formatted = `${formatted}/api`;
      }
      handleSelectUrl(formatted);
      setCustomInput('');
    }
  };

  const servers = [
    {
      name: 'Local Dev (Port 5008)',
      url: LOCAL_SERVER_PORT_5008,
      desc: 'Default backend port for local development',
      badge: 'Local',
    },
    {
      name: 'Local Dev (Port 5000)',
      url: LOCAL_SERVER_PORT_5000,
      desc: 'Secondary backend port fallback',
      badge: 'Local',
    },
    {
      name: 'Cloud Production (24/7)',
      url: PRODUCTION_CLOUD_URL,
      desc: 'Official live production server with SSL',
      badge: 'Live Cloud',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-7 max-w-lg w-full shadow-2xl border border-slate-200 dark:border-slate-700 relative">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Title */}
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <Server className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              Backend Server Configuration
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Manage API connectivity between Web & Node.js backend
            </p>
          </div>
        </div>

        {/* Active URL Status Card */}
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 mb-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
            <span>Currently Active Endpoint:</span>
            <span className="flex items-center gap-1 text-emerald-600 font-bold">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              Active
            </span>
          </div>
          <p className="text-sm font-mono font-bold text-slate-800 dark:text-slate-200 break-all">
            {currentUrl}
          </p>
        </div>

        {/* Predefined Server Options */}
        <div className="space-y-2 mb-4">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
            Available Endpoints:
          </p>
          {servers.map((srv) => {
            const isSelected = currentUrl === srv.url;
            return (
              <div
                key={srv.url}
                onClick={() => handleSelectUrl(srv.url)}
                className={`flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer ${
                  isSelected
                    ? 'border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/40 ring-1 ring-indigo-500'
                    : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">{srv.name}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded font-semibold bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                      {srv.badge}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 font-mono mt-0.5">{srv.url}</p>
                </div>
                {isSelected && (
                  <CheckCircle2 className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                )}
              </div>
            );
          })}
        </div>

        {/* Custom Server Input */}
        <div className="mb-5">
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
            Or Connect to Custom Host / IP:
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="e.g. http://192.168.1.50:5008/api"
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
              className="flex-1 px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white outline-hidden focus:border-indigo-500 font-mono"
            />
            <button
              onClick={handleSaveCustom}
              className="px-3 py-2 rounded-xl text-xs font-bold text-white bg-slate-800 dark:bg-slate-700 hover:bg-slate-900 transition-all cursor-pointer"
            >
              Set
            </button>
          </div>
        </div>

        {/* Latency / Test Status */}
        {testResult && (
          <div
            className={`p-3 rounded-xl mb-4 text-xs font-medium flex items-start gap-2 ${
              testResult.success
                ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                : 'bg-red-50 text-red-800 dark:bg-red-950/50 dark:text-red-300 border border-red-200 dark:border-red-800'
            }`}
          >
            {testResult.success ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            )}
            <span>{testResult.message}</span>
          </div>
        )}

        {/* Footer Actions: Test Connection & Auto-Detect */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => handleRunPing()}
            disabled={testing}
            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 transition-all cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${testing ? 'animate-spin' : ''}`} />
            <span>Test Ping</span>
          </button>

          <button
            onClick={handleAutoDetect}
            disabled={testing}
            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 transition-all cursor-pointer disabled:opacity-50 shadow-xs"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Auto-Detect ⚡</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default ServerConfigModal;
