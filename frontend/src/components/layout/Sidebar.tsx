import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Baby,
  Volume2,
  Activity,
  HelpCircle,
  HeartHandshake,
  FileText,
  Users,
  CalendarClock,
  BookOpen,
  UserCircle,
  Settings,
  LogOut,
  Heart,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export interface NavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  phase: number;
}

export const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard, phase: 2 },
  { label: 'My Baby', to: '/my-baby', icon: Baby, phase: 2 },
  { label: 'Baby Voice', to: '/baby-voice', icon: Volume2, phase: 3 },
  { label: 'Baby Movements', to: '/baby-movements', icon: Activity, phase: 4 },
  { label: 'What Should I Do?', to: '/what-should-i-do', icon: HelpCircle, phase: 5 },
  { label: 'Care & Wellness', to: '/care-wellness', icon: HeartHandshake, phase: 5 },
  { label: 'My Reports', to: '/my-reports', icon: FileText, phase: 6 },
  { label: 'Family Journey', to: '/family-journey', icon: Users, phase: 7 },
  { label: 'Appointments & Reminders', to: '/appointments', icon: CalendarClock, phase: 7 },
  { label: 'Learning Centre', to: '/learning-centre', icon: BookOpen, phase: 8 },
  { label: 'My Profile', to: '/profile', icon: UserCircle, phase: 1 },
  { label: 'Settings', to: '/settings', icon: Settings, phase: 1 },
];

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen, onCloseMobile }) => {
  const { profile, logout } = useAuth();
  const week = profile?.pregnancy_profile?.timeline.current_week;
  const nickname = profile?.pregnancy_profile?.baby_nickname;

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#FFFAFC] border-r border-[#F8BBD0]/40">
      {/* Brand Header */}
      <div className="flex items-center justify-between px-5 py-5 border-b border-[#F8BBD0]/35">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#F8BBD0] to-[#E88EAD] text-white shadow-sm">
            <Heart className="h-5 w-5 fill-white text-white" />
          </div>
          <div>
            <span className="font-serif text-lg font-semibold tracking-tight text-[#51454B] block leading-none">
              MomBae
            </span>
            <span className="text-[11px] text-[#51454B]/65">A Little Voice. A Lifetime of Love.</span>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-lg p-1.5 text-[#51454B]/60 hover:bg-[#FCE4EC] lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Mother & Baby Quick Pill */}
      {profile && (
        <div className="mx-4 mt-4 rounded-2xl bg-gradient-to-br from-[#FCE4EC] to-[#FFFAFC] p-3.5 border border-[#F8BBD0]/60 shadow-sm">
          <p className="text-xs font-semibold text-[#51454B] truncate">{profile.full_name}</p>
          <p className="text-xs text-[#51454B]/75 mt-0.5">
            {week ? `Week ${week} • Trimester ${profile.pregnancy_profile?.timeline.trimester}` : 'Complete pregnancy setup'}
            {nickname ? ` • ${nickname}` : ''}
          </p>
        </div>
      )}

      {/* 12 Navigation Links */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Main Navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onCloseMobile}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-[#E88EAD] to-[#DF7A9D] text-white shadow-sm'
                    : 'text-[#51454B]/80 hover:bg-[#FCE4EC]/70 hover:text-[#51454B]'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Logout */}
      <div className="border-t border-deep-sage/10 p-3">
        <button
          type="button"
          onClick={() => logout()}
          className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-deep-sage/80 hover:bg-warm-rose/25 hover:text-deep-sage transition"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-72">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-deep-sage/30 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 w-72 max-w-[85vw]">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};
