import React from "react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { motion, AnimatePresence } from "framer-motion";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  Home, Calendar, PlayCircle, MessageCircle, User, BookOpen,
  ShoppingCart, Store, Sparkles, Users, Video, QrCode,
  Image, Crown, Plus, Settings, BarChart, Shield, FileText,
  X
} from "lucide-react";

export default function QuickAccessMenu({ isOpen, onClose, user }) {
  const isAdmin = user?.role === 'admin';

  const adminShortcuts = [
    { title: "Dashboard", icon: BarChart, url: createPageUrl("Admin"), color: "from-purple-600 to-indigo-600" },
    { title: "Events", icon: Calendar, url: createPageUrl("Events"), color: "from-blue-600 to-cyan-600" },
    { title: "Check-In", icon: QrCode, url: createPageUrl("EventScanner"), color: "from-green-600 to-emerald-600" },
    { title: "Media", icon: Image, url: createPageUrl("MediaLibrary"), color: "from-pink-600 to-rose-600" },
    { title: "Journal", icon: BookOpen, url: createPageUrl("Journal"), color: "from-amber-600 to-orange-600" },
    { title: "Videos", icon: Video, url: createPageUrl("Videos"), color: "from-red-600 to-pink-600" },
    { title: "Community", icon: MessageCircle, url: createPageUrl("Community"), color: "from-teal-600 to-cyan-600" },
    { title: "Marketplace", icon: Store, url: createPageUrl("Marketplace"), color: "from-violet-600 to-purple-600" },
    { title: "Members", icon: Users, url: createPageUrl("AdminSubscriptions"), color: "from-indigo-600 to-blue-600" },
    { title: "Profile", icon: User, url: createPageUrl("Profile"), color: "from-slate-600 to-gray-600" },
    { title: "Concierge", icon: Sparkles, url: createPageUrl("Concierge"), color: "from-yellow-600 to-amber-600" },
    { title: "About", icon: Shield, url: createPageUrl("About"), color: "from-emerald-600 to-green-600" },
    { title: "Memberships", icon: Crown, url: createPageUrl("Memberships"), color: "from-orange-600 to-red-600" },
    { title: "Settings", icon: Settings, url: createPageUrl("Profile"), color: "from-gray-600 to-slate-600" },
    { title: "Home", icon: Home, url: createPageUrl("Home"), color: "from-[#3210FC] to-[#727CFF]" },
    { title: "Reports", icon: FileText, url: createPageUrl("EventCheckInAdmin"), color: "from-cyan-600 to-blue-600" },
  ];

  const memberShortcuts = [
    { title: "Home", icon: Home, url: createPageUrl("Home"), color: "from-[#3210FC] to-[#727CFF]" },
    { title: "Events", icon: Calendar, url: createPageUrl("Events"), color: "from-blue-600 to-cyan-600" },
    { title: "Videos", icon: PlayCircle, url: createPageUrl("Videos"), color: "from-red-600 to-pink-600" },
    { title: "Community", icon: MessageCircle, url: createPageUrl("Community"), color: "from-teal-600 to-cyan-600" },
    { title: "Journal", icon: BookOpen, url: createPageUrl("Journal"), color: "from-amber-600 to-orange-600" },
    { title: "Marketplace", icon: ShoppingCart, url: createPageUrl("Marketplace"), color: "from-violet-600 to-purple-600" },
    { title: "Profile", icon: User, url: createPageUrl("Profile"), color: "from-slate-600 to-gray-600" },
    { title: "Concierge", icon: Sparkles, url: createPageUrl("Concierge"), color: "from-yellow-600 to-amber-600" },
    { title: "Memberships", icon: Crown, url: createPageUrl("Memberships"), color: "from-orange-600 to-red-600" },
    { title: "About", icon: Shield, url: createPageUrl("About"), color: "from-emerald-600 to-green-600" },
  ];

  const shortcuts = isAdmin ? adminShortcuts : memberShortcuts;

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[60] bg-black/90 backdrop-blur-sm flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-2xl"
        >
          <Card className="bg-[#20124D]/95 border-[#3210FC]/50 backdrop-blur-xl p-6 overflow-hidden">
            {/* Header */}
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className="text-2xl font-bold text-white mb-1">Quick Access</h2>
                <p className="text-[#727CFF] text-sm">
                  {isAdmin ? 'Admin shortcuts' : 'Navigate to your favorite sections'}
                </p>
              </div>
              <Button
                size="icon"
                variant="ghost"
                onClick={onClose}
                className="text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </Button>
            </div>

            {/* Grid */}
            <div className="grid grid-cols-4 gap-3 max-h-[60vh] overflow-y-auto">
              {shortcuts.map((shortcut, index) => {
                const Icon = shortcut.icon;
                return (
                  <motion.div
                    key={shortcut.title}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.02 }}
                  >
                    <Link
                      to={shortcut.url}
                      onClick={onClose}
                      className="block group"
                    >
                      <div className="flex flex-col items-center gap-2 p-3 rounded-lg hover:bg-white/5 transition-all">
                        <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${shortcut.color} flex items-center justify-center group-hover:scale-110 transition-transform shadow-lg`}>
                          <Icon className="w-6 h-6 text-white" />
                        </div>
                        <span className="text-xs text-white text-center font-medium line-clamp-2">
                          {shortcut.title}
                        </span>
                      </div>
                    </Link>
                  </motion.div>
                );
              })}
            </div>

            {/* Footer */}
            <div className="mt-6 pt-4 border-t border-[#3210FC]/30 text-center">
              <p className="text-[#727CFF] text-xs">
                {isAdmin ? 'Admin Dashboard' : 'Member Access'}
              </p>
            </div>
          </Card>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}