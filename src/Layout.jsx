
import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Home, Calendar, PlayCircle, MessageCircle, User, Menu, X, Plus, ShoppingCart, Grid3x3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import QuickAccessMenu from "../components/shared/QuickAccessMenu";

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
  const [quickAccessOpen, setQuickAccessOpen] = useState(false);

  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: () => base44.auth.me().catch(() => null),
  });

  const isAdmin = user?.role === 'admin';

  return (
    <div className="min-h-screen bg-[#20124D] pb-20">
      <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-20px); }
        }
        @keyframes pulse-glow {
          0%, 100% { opacity: 0.3; }
          50% { opacity: 0.6; }
        }
        .cosmic-bg {
          background: #20124D;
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
            radial-gradient(1px 1px at 80% 10%, white, transparent),
            radial-gradient(1px 1px at 90% 60%, #727CFF, transparent),
            radial-gradient(2px 2px at 33% 50%, #3210FC, transparent);
          background-size: 200% 200%;
          animation: float 20s ease-in-out infinite;
          opacity: 0.4;
          pointer-events: none;
          z-index: 0;
        }
        .brand-blue {
          color: #3210FC;
        }
        .brand-purple {
          color: #727CFF;
        }
        .app-header {
          backdrop-filter: blur(20px);
          background: rgba(32, 18, 77, 0.95);
          border-bottom: 1px solid rgba(50, 16, 252, 0.2);
        }
        .bottom-nav {
          backdrop-filter: blur(20px);
          background: rgba(32, 18, 77, 0.98);
          border-top: 1px solid rgba(50, 16, 252, 0.2);
        }
        .nav-item-active {
          color: #3210FC;
          filter: drop-shadow(0 0 8px rgba(50, 16, 252, 0.8));
        }
        .btn-primary {
          background: linear-gradient(135deg, #3210FC 0%, #727CFF 100%);
        }
        .btn-primary:hover {
          background: linear-gradient(135deg, #2808d4 0%, #5a6ce6 100%);
        }
        .card-gradient {
          background: linear-gradient(135deg, rgba(50, 16, 252, 0.1) 0%, rgba(114, 124, 255, 0.05) 100%);
          border: 1px solid rgba(50, 16, 252, 0.3);
        }
        
        /* Fix clickability */
        .content-wrapper {
          position: relative;
          z-index: 1;
          pointer-events: auto;
        }
        
        button, a, input, textarea, select {
          pointer-events: auto !important;
          cursor: pointer !important;
        }
        
        input, textarea, select {
          cursor: text !important;
        }
      `}</style>

      {/* Top Header */}
      <header className="app-header sticky top-0 z-50">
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
            
            <div className="flex items-center gap-2">
              {/* Quick Access Grid */}
              <Button 
                size="icon" 
                variant="ghost"
                onClick={() => setQuickAccessOpen(true)}
                className="text-white hover:text-[#3210FC] hover:bg-white/10 transition-colors"
                style={{ pointerEvents: 'auto', cursor: 'pointer' }}
              >
                <Grid3x3 className="w-5 h-5" />
              </Button>

              {/* Calendar Icon */}
              <Link to={createPageUrl("Events")}>
                <Button 
                  size="icon" 
                  variant="ghost"
                  className="text-white hover:text-[#3210FC] hover:bg-white/10 transition-colors"
                  style={{ pointerEvents: 'auto', cursor: 'pointer' }}
                >
                  <Calendar className="w-5 h-5" />
                </Button>
              </Link>

              {/* Shopping Cart */}
              <Link to={createPageUrl("Marketplace")}>
                <Button 
                  size="icon" 
                  variant="ghost"
                  className="text-white hover:text-[#3210FC] hover:bg-white/10 transition-colors"
                  style={{ pointerEvents: 'auto', cursor: 'pointer' }}
                >
                  <ShoppingCart className="w-5 h-5" />
                </Button>
              </Link>

              {/* Admin Plus Icon */}
              {isAdmin && (
                <Link to={createPageUrl("Admin")}>
                  <Button 
                    size="icon" 
                    variant="ghost"
                    className="text-white hover:text-[#3210FC] hover:bg-white/10 transition-colors"
                    style={{ pointerEvents: 'auto', cursor: 'pointer' }}
                  >
                    <Plus className="w-5 h-5" />
                  </Button>
                </Link>
              )}

              {/* Menu Button */}
              <button 
                onClick={() => setMenuOpen(true)}
                className="text-white p-2 hover:text-[#3210FC] transition-colors z-50"
                style={{ pointerEvents: 'auto', cursor: 'pointer' }}
              >
                <Menu className="w-6 h-6" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Quick Access Menu */}
      <QuickAccessMenu 
        isOpen={quickAccessOpen}
        onClose={() => setQuickAccessOpen(false)}
        user={user}
      />

      {/* Hamburger Menu Overlay */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "tween", duration: 0.3 }}
            className="fixed inset-0 z-[100] bg-[#20124D]"
            style={{ pointerEvents: 'auto' }}
          >
            <div className="flex flex-col h-full">
              {/* Menu Header */}
              <div className="flex justify-between items-center p-4 border-b border-[#3210FC]/20">
                <div className="flex items-center gap-3">
                  <img 
                    src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/68f7fc9d2aadfb3dbee6232e/ae526b554_LogoKitforDistrict216_Icon_White_111323.png"
                    alt="District 216"
                    className="h-8 w-8"
                  />
                  <span className="text-white text-lg font-bold tracking-wider">DISTRICT216</span>
                </div>
                <button 
                  onClick={() => setMenuOpen(false)} 
                  className="text-white p-2"
                  style={{ pointerEvents: 'auto', cursor: 'pointer' }}
                >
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
                    className="text-white text-2xl font-light hover:text-[#3210FC] transition-colors text-center"
                    style={{ pointerEvents: 'auto', cursor: 'pointer' }}
                  >
                    {item.title}
                  </Link>
                ))}
                
                {isAdmin && (
                  <>
                    <Link
                      to={createPageUrl("Admin")}
                      onClick={() => setMenuOpen(false)}
                      className="text-[#727CFF] text-2xl font-light hover:text-white transition-colors text-center"
                      style={{ pointerEvents: 'auto', cursor: 'pointer' }}
                    >
                      Admin Dashboard
                    </Link>
                    <Link
                      to={createPageUrl("MediaLibrary")}
                      onClick={() => setMenuOpen(false)}
                      className="text-[#727CFF] text-2xl font-light hover:text-white transition-colors text-center"
                      style={{ pointerEvents: 'auto', cursor: 'pointer' }}
                    >
                      Media Library
                    </Link>
                  </>
                )}
              </nav>

              {/* Become a Member Button */}
              <div className="p-6">
                <Link to={createPageUrl("Memberships")} onClick={() => setMenuOpen(false)}>
                  <Button 
                    className="w-full btn-primary text-white py-6 text-lg font-semibold"
                    style={{ pointerEvents: 'auto', cursor: 'pointer' }}
                  >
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
        <div className="content-wrapper">
          {children}
        </div>
      </main>

      {/* Bottom Navigation */}
      <nav className="bottom-nav fixed bottom-0 left-0 right-0 z-50">
        <div className="flex justify-around items-center h-20 px-4">
          {navigationItems.map((item) => {
            const isActive = location.pathname === item.url;
            return (
              <Link
                key={item.title}
                to={item.url}
                className="flex flex-col items-center gap-1 min-w-0 flex-1"
                style={{ pointerEvents: 'auto', cursor: 'pointer' }}
              >
                <div className={`transition-all duration-300 ${
                  isActive 
                    ? "scale-110" 
                    : "scale-100"
                }`}>
                  <item.icon className={`w-6 h-6 ${
                    isActive 
                      ? "nav-item-active" 
                      : "text-[#727CFF]"
                  }`} />
                </div>
                <span className={`text-xs font-medium ${
                  isActive 
                    ? "text-[#3210FC]" 
                    : "text-[#727CFF]"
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
