import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';
import MobileBottomNav from '../components/layout/MobileBottomNav';
import Footer from '../components/layout/Footer';
import ServerConfigModal from '../components/modals/ServerConfigModal';
import ProUpgradeModal from '../components/modals/ProUpgradeModal';
import ErrorBoundary from '../components/common/ErrorBoundary';

export const AppLayout: React.FC = () => {
  const [serverModalOpen, setServerModalOpen] = useState(false);
  const [proModalOpen, setProModalOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 transition-colors pb-16 md:pb-0">
      <Navbar 
        onOpenProModal={() => setProModalOpen(true)}
      />

      <main className="flex-1">
        <ErrorBoundary>
          <Outlet context={{ openProModal: () => setProModalOpen(true), openServerModal: () => setServerModalOpen(true) }} />
        </ErrorBoundary>
      </main>

      <Footer />
      <MobileBottomNav />

      {/* Global Modals */}
      <ServerConfigModal 
        isOpen={serverModalOpen} 
        onClose={() => setServerModalOpen(false)} 
      />
      <ProUpgradeModal 
        isOpen={proModalOpen} 
        onClose={() => setProModalOpen(false)} 
      />
    </div>
  );
};

export default AppLayout;
