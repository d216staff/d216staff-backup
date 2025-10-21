import React from "react";
import { Link, useLocation } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Home, Calendar, PlayCircle, MessageCircle, User, Sparkles } from "lucide-react";

const navigationItems = [
  { title: "Home", url: createPageUrl("Home"), icon: Home },
  { title: "Events", url: createPageUrl("Events"), icon: Calendar },
  { title: "Videos", url: createPageUrl("Videos"), icon: PlayCircle },
  { title: "Community", url: createPageUrl("Community"), icon: MessageCircle },
  { title: "Profile", url: createPageUrl("Profile"), icon: User },
];

export default function Layout({ children, currentPageName }) {
  const location = useLocation();

  return (
    <div className="min-h-screen bg-[#0A0118] pb-20">
      <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-20px); }
        }
        @keyframes pulse-glow {
          0%, 100% { opacity: 0.5; }
          50% { opacity: 0.8; }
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
            <Link to={createPageUrl("Home")} className="flex items-center gap-2">
              <div className="w-8 h-8 flex items-center justify-center">
                <svg viewBox="0 0 100 100" className="w-full h-full">
                  <line x1="10" y1="10" x2="90" y2="90" stroke="white" strokeWidth="2"/>
                  <line x1="90" y1="10" x2="10" y2="90" stroke="white" strokeWidth="2"/>
                  <text x="50" y="25" textAnchor="middle" fill="white" fontSize="16" fontWeight="bold">D</text>
                  <text x="25" y="55" textAnchor="middle" fill="white" fontSize="16" fontWeight="bold">2</text>
                  <text x="75" y="55" textAnchor="middle" fill="white" fontSize="16" fontWeight="bold">1</text>
                  <text x="50" y="85" textAnchor="middle" fill="white" fontSize="16" fontWeight="bold">6</text>
                </svg>
              </div>
              <div className="text-white text-lg font-bold tracking-wider glow-text">D216</div>
            </Link>
            
            <Link to={createPageUrl("Concierge")}>
              <div className="flex items-center gap-2 bg-gradient-to-r from-purple-600 to-blue-600 px-4 py-2 rounded-full">
                <Sparkles className="w-4 h-4 text-white" />
                <span className="text-white text-sm font-medium">Concierge</span>
              </div>
            </Link>
          </div>
        </div>
      </header>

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