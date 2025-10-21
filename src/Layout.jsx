import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Home, Calendar, PlayCircle, MessageCircle, User, Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";

const navigationItems = [
  { title: "Home", url: createPageUrl("Home"), icon: Home },
  { title: "Events", url: createPageUrl("Events"), icon: Calendar },
  { title: "Videos", url: createPageUrl("Videos"), icon: PlayCircle },
  { title: "Community", url: createPageUrl("Community"), icon: MessageCircle },
  { title: "Profile", url: createPageUrl("Profile"), icon: User },
];

const menuItems = [
  { title: "The District House Events", url: createPageUrl("Events") },
  { title: "Marquee Events", url: createPageUrl("Events") },
  { title: "Online Memberships", url: createPageUrl("Memberships") },
  { title: "Journal (Blog)", url: createPageUrl("Journal") },
  { title: "About D216", url: createPageUrl("About") },
  { title: "Login", url: createPageUrl("Profile") },
];

export default function Layout({ children, currentPageName }) {
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: () => base44.auth.me().catch(() => null),
  });

  const isAdmin = user?.role === 'admin';

  return (
    <div className="min-h-screen bg-[#0A0118] pb-20">
      <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-20px); }
        }
        .cosmic-bg {
          background: linear-gradient(135deg, #0A0118 0%, #1a0b2e 50%, #2E1B5B 100%);
          position: relative;
          overflow: hidden;
        }
        .cosmic-bg::before {
          content: '';
          position: absolute;
          width: 200%;
          height: 200%;
          background-image: 
            radial-gradient(2px 2px at 20% 30%, white, transparent),
            radial-gradient(2px 2px at 60% 70%, white, transparent),
            radial-gradient(1px 1px at 50% 50%, white, transparent),
            radial-gradient(1px 1px at 80% 10%, white, transparent);
          background-size: 200% 200%;
          animation: float 20s ease-in-out infinite;
          opacity: 0.6;
        }
        .glow-text {
          text-shadow: 0 0 20px rgba(107, 138, 255, 0.5);
        }
        .app-header {
          backdrop-filter: blur(20px);
          background: rgba(10, 1, 24, 0.8);
        }
        .bottom-nav {
          backdrop-filter: blur(20px);
          background: rgba(10, 1, 24, 0.95);
        }
      `}</style>

      {/* Top Header */}
      <header className="app-header border-b border-purple-900/30 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex justify-between items-center h-16">
            <Link to={createPageUrl("Home")} className="flex items-center gap-3">
              <img 
                src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/68f7fc9d2aadfb3dbee6232e/ae526b554_LogoKitforDistrict216_Icon_White_111323.png"
                alt="District 216"
                className="h-8 w-8"
              />
              <img 
                src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/68f7fc9d2aadfb3dbee6232e/b3fe245b1_LogoKitforDistrict216_Horizontal-B_White_111323.png"
                alt="District 216"
                className="h-5 hidden sm:block"
              />
            </Link>
            
            <button 
              onClick={() => setMenuOpen(true)}
              className="text-white p-2"
            >
              <Menu className="w-6 h-6" />
            </button>
          </div>
        </div>
      </header>

      {/* Hamburger Menu Overlay */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "tween", duration: 0.3 }}
            className="fixed inset-0 z-[100] bg-[#2E1B5B]"
          >
            <div className="flex flex-col h-full">
              {/* Menu Header */}
              <div className="flex justify-between items-center p-4 border-b border-purple-700/30">
                <div className="flex items-center gap-3">
                  <img 
                    src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/68f7fc9d2aadfb3dbee6232e/ae526b554_LogoKitforDistrict216_Icon_White_111323.png"
                    alt="District 216"
                    className="h-8 w-8"
                  />
                  <span className="text-white text-lg font-bold tracking-wider">D216</span>
                </div>
                <button onClick={() => setMenuOpen(false)} className="text-white p-2">
                  <X className="w-6 h-6" />
                </button>
              </div>

              {/* Menu Items */}
              <nav className="flex-1 flex flex-col items-center justify-center space-y-8 px-6">
                {menuItems.map((item) => (
                  <Link
                    key={item.title}
                    to={item.url}
                    onClick={() => setMenuOpen(false)}
                    className="text-white text-2xl font-light hover:text-purple-300 transition-colors text-center"
                  >
                    {item.title}
                  </Link>
                ))}
                
                {isAdmin && (
                  <>
                    <Link
                      to={createPageUrl("Admin")}
                      onClick={() => setMenuOpen(false)}
                      className="text-purple-300 text-2xl font-light hover:text-white transition-colors text-center"
                    >
                      Admin Dashboard
                    </Link>
                    <Link
                      to={createPageUrl("MediaLibrary")}
                      onClick={() => setMenuOpen(false)}
                      className="text-purple-300 text-2xl font-light hover:text-white transition-colors text-center"
                    >
                      Media Library
                    </Link>
                  </>
                )}
              </nav>

              {/* Become a Member Button */}
              <div className="p-6">
                <Link to={createPageUrl("Memberships")} onClick={() => setMenuOpen(false)}>
                  <Button className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white py-6 text-lg">
                    BECOME A MEMBER
                  </Button>
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="cosmic-bg min-h-screen">
        {children}
      </main>

      {/* Bottom Navigation */}
      <nav className="bottom-nav fixed bottom-0 left-0 right-0 z-50 border-t border-purple-900/30">
        <div className="flex justify-around items-center h-20 px-4">
          {navigationItems.map((item) => {
            const isActive = location.pathname === item.url;
            return (
              <Link
                key={item.title}
                to={item.url}
                className="flex flex-col items-center gap-1 min-w-0 flex-1"
              >
                <div className={`transition-all duration-300 ${
                  isActive 
                    ? "scale-110" 
                    : "scale-100"
                }`}>
                  <item.icon className={`w-6 h-6 ${
                    isActive 
                      ? "text-white drop-shadow-[0_0_8px_rgba(147,51,234,0.8)]" 
                      : "text-purple-400"
                  }`} />
                </div>
                <span className={`text-xs font-medium ${
                  isActive 
                    ? "text-white" 
                    : "text-purple-400"
                }`}>
                  {item.title}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}