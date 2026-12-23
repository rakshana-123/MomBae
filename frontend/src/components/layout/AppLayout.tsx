import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Menu, Heart } from 'lucide-react';
import { motion } from 'framer-motion';
import { Sidebar } from './Sidebar';

interface AppLayoutProps {
  children: React.ReactNode;
}

export const AppLayout: React.FC<AppLayoutProps> = ({ children }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const isDashboard = location.pathname === '/dashboard' || location.pathname === '/';

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/dashboard');
    }
  };

  if (isDashboard) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-[#FCE8F1] via-[#F9D9E8] to-[#FCE8F1]">
        {children}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#FFFAFC] via-[#FFF6F9] to-[#FCE4EC]/50">
      <Sidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />

      {/* Mobile Top Header */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-[#F8BBD0]/40 bg-[#FFFAFC]/90 px-4 py-3 backdrop-blur-md lg:hidden">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleBack}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#F39BC1]/50 bg-white text-[#48172F] shadow-sm hover:bg-[#FCE8F1] transition"
            aria-label="Go back"
          >
            <ArrowLeft className="h-4 w-4 text-[#E94F91]" />
          </button>
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#F8BBD0] to-[#E88EAD] text-white shadow-sm">
            <Heart className="h-4 w-4 fill-white text-white" />
          </div>
          <span className="font-serif text-base font-semibold text-[#51454B]">MomBae</span>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="rounded-xl p-2 text-deep-sage hover:bg-soft-sage/50"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>
      </header>

      {/* Main Content Area */}
      <main className="lg:pl-72">
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-10 lg:py-8"
        >
          <div className="mb-4 hidden lg:flex items-center">
            <button
              type="button"
              onClick={handleBack}
              className="inline-flex items-center gap-2 rounded-full border border-[#F39BC1]/60 bg-white/90 px-3.5 py-1.5 text-sm font-semibold text-[#48172F] shadow-sm hover:bg-[#FCE8F1] transition"
            >
              <ArrowLeft className="h-4 w-4 text-[#E94F91]" />
              <span>Back</span>
            </button>
          </div>
          {children}
        </motion.div>
      </main>
    </div>
  );
};
