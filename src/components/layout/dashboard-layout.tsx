"use client";

import React, { useState } from "react";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#090d16] text-slate-900 dark:text-slate-100 font-sans transition-colors duration-200">
      {/* Desktop Persistent Sidebar - RTL Logical Anchoring */}
      <Sidebar className="hidden md:flex fixed inset-y-0 ltr:left-0 rtl:right-0 z-40" />

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs md:hidden animate-in fade-in duration-200"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="fixed inset-y-0 ltr:left-0 rtl:right-0 w-64 max-w-[85vw] h-full z-50 overflow-y-auto animate-in ltr:slide-in-from-left rtl:slide-in-from-right duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <Sidebar onNavigate={() => setMobileMenuOpen(false)} />
          </div>
        </div>
      )}

      {/* Main Content Area - Responsive Margins & Padding */}
      <div className="flex-1 md:ltr:pl-64 md:rtl:pr-64 flex flex-col min-w-0 w-full overflow-x-hidden">
        <Topbar
          onToggleMobileMenu={() => setMobileMenuOpen(!mobileMenuOpen)}
          isMobileMenuOpen={mobileMenuOpen}
        />
        <main className="flex-1 p-3.5 sm:p-5 md:p-6 lg:p-8 max-w-7xl mx-auto w-full min-w-0">
          {children}
        </main>
      </div>
    </div>
  );
}
