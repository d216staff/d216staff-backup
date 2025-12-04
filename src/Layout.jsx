import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Home, Calendar, PlayCircle, MessageCircle, User, Menu, X, ShoppingCart, Grid3x3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import QuickAccessMenu from "./components/shared/QuickAccessMenu";
import NotificationBell from "./components/shared/NotificationBell";
import ShoppingCartModal from "./components/shop/ShoppingCartModal";
import AdminQuickCreate from "./components/shared/AdminQuickCreate";

const navigationItems = [
  { title: "Home", url: createPageUrl("Home"), icon: Home },
  { title: "Events", url: createPageUrl("Events"), icon: Calendar },
  { title: "Videos", url: createPageUrl("Videos"), icon: PlayCircle },
  { title: "Community", url: createPageUrl("Community"), icon: MessageCircle },
  { title: "Profile", url: createPageUrl("Profile"), icon: User },
];

const menuItems = [
  { title: "The District House Events", url: createPageUrl("Events") + "?type=district_house" },
  { title: "Marquee Events", url: createPageUrl("MarqueeEvents") },
  { title: "Online Memberships", url: createPageUrl("Memberships") },
  { title: "Journal (Blog)", url: createPageUrl("Journal") },
  { title: "Shop", url: createPageUrl("Shop") },
  { title: "About D216", url: createPageUrl("About") },
  { title: "Login", url: createPageUrl("Profile") },
];

export default function Layout({ children, currentPageName }) {
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [quickAccessOpen, setQuickAccessOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);

  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: () => base44.auth.me().catch(() => null),
  });

  const { data: cartItems } = useQuery({
    queryKey: ['cart-items', user?.email],
    queryFn: () => base44.entities.CartItem.filter({ user_email: user.email }),
    initialData: [],
    enabled: !!user,
  });

  const isAdmin = user?.role === 'admin';

  // Check if current page is Home to allow full-height hero
  const isHomePage = currentPageName === 'Home';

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
              <Button 
                size="icon" 
                variant="ghost"
                onClick={() => setQuickAccessOpen(true)}
                className="text-white hover:text-white hover:bg-[#3210FC] hover:scale-110 transition-all duration-200"
              >
                <Grid3x3 className="w-5 h-5" />
              </Button>

              <Link to={createPageUrl("Events")}>
                <Button 
                  size="icon" 
                  variant="ghost"
                  className="text-white hover:text-white hover:bg-[#3210FC] hover:scale-110 transition-all duration-200"
                >
                  <Calendar className="w-5 h-5" />
                </Button>
              </Link>

              <Button 
                size="icon" 
                variant="ghost"
                onClick={() => setCartOpen(true)}
                className="text-white hover:text-white hover:bg-[#3210FC] hover:scale-110 transition-all duration-200 relative"
              >
                <ShoppingCart className="w-5 h-5" />
                {cartItems.length > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center font-bold">
                    {cartItems.length}
                  </span>
                )}
              </Button>

              {isAdmin && <AdminQuickCreate />}

              {user && <NotificationBell user={user} />}

              <button 
                onClick={() => setMenuOpen(true)}
                className="text-white p-2 hover:text-white hover:bg-[#3210FC] hover:scale-110 rounded-md transition-all duration-200 z-50"
              >
                <Menu className="w-6 h-6" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <QuickAccessMenu 
        isOpen={quickAccessOpen}
        onClose={() => setQuickAccessOpen(false)}
        user={user}
      />

      <ShoppingCartModal
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
        user={user}
      />

      {/* Sidebar Drawer Menu */}
      <AnimatePresence>
        {menuOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="fixed inset-0 z-[99] bg-black/60 backdrop-blur-sm"
              onClick={() => setMenuOpen(false)}
            />
            {/* Drawer */}
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "tween", duration: 0.3 }}
              className="fixed top-0 right-0 bottom-0 z-[100] w-80 max-w-[85vw] bg-[#20124D] border-l border-[#3210FC]/30 shadow-2xl"
            >
              <div className="flex flex-col h-full">
                <div className="relative p-4 border-b border-[#3210FC]/20">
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
                    className="absolute top-4 right-4 text-white p-2 hover:bg-[#3210FC]/20 rounded-lg transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <nav className="flex-1 overflow-y-auto py-4 px-4">
                  <div className="space-y-1">
                    {menuItems.map((item) => (
                      <Link
                        key={item.title}
                        to={item.url}
                        onClick={() => setMenuOpen(false)}
                        className="block text-white text-base font-light hover:text-[#3210FC] hover:bg-[#3210FC]/10 px-4 py-3 rounded-lg transition-colors"
                      >
                        {item.title}
                      </Link>
                    ))}
                  </div>
                  
                  {isAdmin && (
                    <div className="mt-6 pt-6 border-t border-[#3210FC]/20 space-y-1">
                      <p className="text-[#727CFF] text-xs uppercase tracking-wider px-4 mb-2">Admin</p>
                      <Link
                        to={createPageUrl("Admin")}
                        onClick={() => setMenuOpen(false)}
                        className="block text-[#727CFF] text-base font-light hover:text-white hover:bg-[#3210FC]/10 px-4 py-3 rounded-lg transition-colors"
                      >
                        Admin Dashboard
                      </Link>
                      <Link
                        to={createPageUrl("StaffDashboard")}
                        onClick={() => setMenuOpen(false)}
                        className="block text-[#727CFF] text-base font-light hover:text-white hover:bg-[#3210FC]/10 px-4 py-3 rounded-lg transition-colors"
                      >
                        Staff Dashboard
                      </Link>
                      <Link
                        to={createPageUrl("MediaLibrary")}
                        onClick={() => setMenuOpen(false)}
                        className="block text-[#727CFF] text-base font-light hover:text-white hover:bg-[#3210FC]/10 px-4 py-3 rounded-lg transition-colors"
                      >
                        Media Library
                      </Link>
                    </div>
                  )}
                </nav>

                <div className="p-4 border-t border-[#3210FC]/20">
                  <Link to={createPageUrl("Memberships")} onClick={() => setMenuOpen(false)}>
                    <Button className="w-full btn-primary text-white py-4 text-base font-semibold">
                      BECOME A MEMBER
                    </Button>
                  </Link>
                </div>
              </div>
            </motion.div>
          </>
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