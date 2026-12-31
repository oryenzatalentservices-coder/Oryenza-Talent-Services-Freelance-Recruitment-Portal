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
    <div className="h-screen overflow-hidden bg-[#f8f9fb] flex">
      {/* Auto-hover Sidebar */}
      <Sidebar pinned={pinned} setPinned={setPinned} />

      {/* Main Container */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0">
        {/* Top Navbar */}
        <DashboardNavbar
          onOpenReferModal={() => setIsReferModalOpen(true)}
          onOpenPayoutModal={() => setIsPayoutModalOpen(true)}
        />

        {/* Independent Scrollable Page Content */}
        <main
          data-lenis-prevent
          data-lenis-prevent-wheel
          data-lenis-prevent-touch
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6 lg:p-8"
        >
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
