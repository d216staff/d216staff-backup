import React from "react";
import { Link, useLocation } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Calendar, Users, BookOpen, Info, Sparkles, Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";

const navigationItems = [
  { title: "Home", url: createPageUrl("Home"), icon: Sparkles },
  { title: "Events", url: createPageUrl("Events"), icon: Calendar },
  { title: "Memberships", url: createPageUrl("Memberships"), icon: Users },
  { title: "Journal", url: createPageUrl("Journal"), icon: BookOpen },
  { title: "About", url: createPageUrl("About"), icon: Info },
];

export default function Layout({ children, currentPageName }) {
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  return (
    <div className="min-h-screen bg-[#0A0118]">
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
            radial-gradient(1px 1px at 80% 10%, white, transparent),
            radial-gradient(2px 2px at 90% 60%, white, transparent),
            radial-gradient(1px 1px at 33% 85%, white, transparent);
          background-size: 200% 200%;
          animation: float 20s ease-in-out infinite;
          opacity: 0.6;
        }
        .glow-text {
          text-shadow: 0 0 20px rgba(107, 138, 255, 0.5);
        }
      `}</style>

      {/* Header */}
      <header className="cosmic-bg border-b border-purple-900/30 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            {/* Logo */}
            <Link to={createPageUrl("Home")} className="flex items-center gap-3 group">
              <div className="relative">
                <div className="w-12 h-12 flex items-center justify-center">
                  <svg viewBox="0 0 100 100" className="w-full h-full">
                    <line x1="10" y1="10" x2="90" y2="90" stroke="white" strokeWidth="2"/>
                    <line x1="90" y1="10" x2="10" y2="90" stroke="white" strokeWidth="2"/>
                    <text x="50" y="25" textAnchor="middle" fill="white" fontSize="16" fontWeight="bold">D</text>
                    <text x="25" y="55" textAnchor="middle" fill="white" fontSize="16" fontWeight="bold">2</text>
                    <text x="75" y="55" textAnchor="middle" fill="white" fontSize="16" fontWeight="bold">1</text>
                    <text x="50" y="85" textAnchor="middle" fill="white" fontSize="16" fontWeight="bold">6</text>
                  </svg>
                </div>
              </div>
              <div className="hidden sm:block">
                <div className="text-white text-xl font-bold tracking-wider glow-text">DISTRICT216</div>
                <div className="text-purple-300 text-xs tracking-widest">PSYCHEDELIC SOCIAL CLUB</div>
              </div>
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center gap-8">
              {navigationItems.map((item) => (
                <Link
                  key={item.title}
                  to={item.url}
                  className={`text-sm font-medium transition-all duration-300 ${
                    location.pathname === item.url
                      ? "text-white glow-text"
                      : "text-purple-300 hover:text-white"
                  }`}
                >
                  {item.title}
                </Link>
              ))}
              <Button className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white px-6">
                Become A Member
              </Button>
            </nav>

            {/* Mobile Menu */}
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild className="md:hidden">
                <Button variant="ghost" size="icon" className="text-white">
                  <Menu className="h-6 w-6" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="cosmic-bg border-purple-900/30 w-full sm:w-80">
                <div className="flex flex-col gap-6 mt-8">
                  {navigationItems.map((item) => (
                    <Link
                      key={item.title}
                      to={item.url}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-3 text-lg font-medium transition-all ${
                        location.pathname === item.url
                          ? "text-white glow-text"
                          : "text-purple-300 hover:text-white"
                      }`}
                    >
                      <item.icon className="w-5 h-5" />
                      {item.title}
                    </Link>
                  ))}
                  <Button className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white w-full mt-4">
                    Become A Member
                  </Button>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="cosmic-bg min-h-screen">
        {children}
      </main>

      {/* Footer */}
      <footer className="cosmic-bg border-t border-purple-900/30 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-3 gap-8 mb-8">
            <div>
              <h3 className="text-white font-semibold mb-4">District216</h3>
              <p className="text-purple-300 text-sm">
                A membership driven psychedelic social club for thinkers, creators & trailblazers.
              </p>
              <p className="text-purple-400 text-xs mt-4">
                216 E. Gutierrez Street<br/>
                Santa Barbara, CA 93101
              </p>
            </div>
            <div>
              <h3 className="text-white font-semibold mb-4">Quick Links</h3>
              <div className="flex flex-col gap-2">
                {navigationItems.map((item) => (
                  <Link
                    key={item.title}
                    to={item.url}
                    className="text-purple-300 hover:text-white text-sm transition-colors"
                  >
                    {item.title}
                  </Link>
                ))}
              </div>
            </div>
            <div>
              <h3 className="text-white font-semibold mb-4">Stay Connected</h3>
              <p className="text-purple-300 text-sm mb-4">
                Join our community dedicated to consciousness expansion through art, music, and psychedelics.
              </p>
              <Button className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white w-full">
                Subscribe to Newsletter
              </Button>
            </div>
          </div>
          <div className="border-t border-purple-900/30 pt-8 text-center">
            <p className="text-purple-400 text-sm">
              "The trick was to surrender to the flow"
            </p>
            <p className="text-purple-500 text-xs mt-2">
              © 2025 District216 • Healing for the 21st Century
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}