import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from '../components/common/Sidebar';
import DashboardNavbar from '../components/common/DashboardNavbar';
import ReferClientModal from '../components/modals/ReferClientModal';
import PayoutModal from '../components/modals/PayoutModal';

export default function DashboardLayout() {
  const [pinned, setPinned] = useState(false);
  const [isReferModalOpen, setIsReferModalOpen] = useState(false);
  const [isPayoutModalOpen, setIsPayoutModalOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#f8f9fb] flex">
      {/* Auto-hover Sidebar */}
      <Sidebar pinned={pinned} setPinned={setPinned} />

      {/* Main Container */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Navbar */}
        <DashboardNavbar
          onOpenReferModal={() => setIsReferModalOpen(true)}
          onOpenPayoutModal={() => setIsPayoutModalOpen(true)}
        />

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>

      {/* Modals */}
      <ReferClientModal
        isOpen={isReferModalOpen}
        onClose={() => setIsReferModalOpen(false)}
      />
      <PayoutModal
        isOpen={isPayoutModalOpen}
        onClose={() => setIsPayoutModalOpen(false)}
      />
    </div>
  );
}
