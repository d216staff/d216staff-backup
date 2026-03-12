
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Calendar, PlayCircle, Users, BookOpen, ArrowRight, Sparkles, ChevronLeft, ChevronRight, Edit, MapPin, Clock } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";
import ImageUpload from "../components/shared/ImageUpload";
import { toast } from "sonner";

export default function Home() {
  const [videoIndex, setVideoIndex] = useState(0);
  const [showHeroEditor, setShowHeroEditor] = useState(false);
  const [heroImageUrl, setHeroImageUrl] = useState("");
  const queryClient = useQueryClient();

  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: () => base44.auth.me().catch(() => null),
  });

  const { data: heroSettings } = useQuery({
    queryKey: ['hero-background'],
    queryFn: async () => {
      const settings = await base44.entities.AppSettings.filter({ setting_key: 'hero_background' });
      return settings[0] || null;
    },
    initialData: null,
  });

  const updateHeroMutation = useMutation({
    mutationFn: async (imageUrl) => {
      if (heroSettings) {
        return await base44.entities.AppSettings.update(heroSettings.id, {
          setting_value: imageUrl
        });
      } else {
        return await base44.entities.AppSettings.create({
          setting_key: 'hero_background',
          setting_value: imageUrl,
          description: 'Homepage hero background image'
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['hero-background'] });
      setShowHeroEditor(false);
      toast.success('Hero background updated!');
    },
    onError: (error) => {
      toast.error(`Failed to update hero background: ${error.message}`);
    }
  });

  const defaultHeroImage = "/images/hero-default.png";
  const currentHeroImage = heroSettings?.setting_value || defaultHeroImage;

  const { data: upcomingEvents } = useQuery({
    queryKey: ['upcoming-events'],
    queryFn: async () => {
      const events = await base44.entities.Event.list("-date", 3);
      return events.filter(e => new Date(e.date) >= new Date());
    },
    initialData: [],
  });

  const { data: pastMarqueeEvents } = useQuery({
    queryKey: ['past-marquee-events'],
    queryFn: async () => {
      const events = await base44.entities.Event.list("-date", 10);
      return events.filter(e => 
        new Date(e.date) < new Date() && 
        e.event_type === 'marquee'
      );
    },
    initialData: [],
  });

  const { data: recentVideos } = useQuery({
    queryKey: ['recent-videos'],
    queryFn: () => base44.entities.Video.list("-created_date", 6),
    initialData: [],
  });

  const { data: latestArticles } = useQuery({
    queryKey: ['latest-articles'],
    queryFn: () => base44.entities.Article.list("-published_date", 3),
    initialData: [],
  });

  const handlePrevVideo = () => {
    setVideoIndex((prev) => (prev === 0 ? recentVideos.length - 1 : prev - 1));
  };

  const handleNextVideo = () => {
    setVideoIndex((prev) => (prev === recentVideos.length - 1 ? 0 : prev + 1));
  };

  const isAdmin = user?.role === 'admin';

  return (
    <div className="pb-8">
      {/* ==================== HERO SECTION ==================== */}
      <div className="relative min-h-[100svh] flex flex-col items-center justify-center px-4 overflow-hidden -mt-[72px]" style={{ paddingTop: 'max(72px, env(safe-area-inset-top, 0px) + 72px)', paddingBottom: '4rem' }}>
        {/* Admin Edit Button */}
        {isAdmin && (
          <Button
            onClick={() => { setHeroImageUrl(currentHeroImage); setShowHeroEditor(true); }}
            className="absolute top-24 right-6 z-20 bg-white/10 backdrop-blur-md hover:bg-white/20 text-white border border-white/20 rounded-xl"
            size="sm"
          >
            <Edit className="w-4 h-4 mr-2" />
            Edit Background
          </Button>
        )}

        {/* Background Image with modern overlay */}
        <div className="absolute inset-0">
          <img src={currentHeroImage} alt="Community" className="w-full h-full object-cover" />
          <div className="absolute inset-0" style={{
            background: 'linear-gradient(180deg, rgba(15,10,46,0.6) 0%, rgba(15,10,46,0.4) 40%, rgba(15,10,46,0.8) 80%, rgba(15,10,46,1) 100%)'
          }} />
        </div>

        {/* Hero Content */}
        <div className="relative z-10 w-full max-w-5xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          >
            <h1 className="d216-heading text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-bold text-white mb-8 leading-[1.05] px-2">
              A Membership Driven Psychedelic Social Club for Thinkers, Creators & Trailblazers.
            </h1>
            
            <p className="text-lg sm:text-xl md:text-2xl text-white/80 mb-14 leading-relaxed max-w-3xl mx-auto px-4 font-light">
              Join our community dedicated to connection, healing, learning, and expanding consciousness through art, music, cannabis, and psychedelics.
            </p>
            
            <Link to={createPageUrl("Memberships")}>
              <button className="d216-btn-primary text-white text-lg px-12 py-5 rounded-full font-semibold tracking-wide inline-flex items-center gap-3 group">
                BECOME A MEMBER
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </button>
            </Link>
          </motion.div>
        </div>

        {/* Scroll indicator */}
        <motion.div 
          className="absolute bottom-8 left-1/2 -translate-x-1/2"
          animate={{ y: [0, 8, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          <div className="w-6 h-10 border-2 border-white/20 rounded-full flex justify-center pt-2">
            <div className="w-1 h-2.5 bg-white/40 rounded-full" />
          </div>
        </motion.div>
      </div>

      {/* Hero Background Editor Modal */}
      <Dialog open={showHeroEditor} onOpenChange={setShowHeroEditor}>
        <DialogContent className="bg-[#0f0a2e] border-[#727CFF]/20 max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-white text-xl d216-heading">Edit Hero Background</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <ImageUpload value={heroImageUrl} onChange={setHeroImageUrl} label="Hero Background Image" />
            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setShowHeroEditor(false)}
                className="flex-1 border-white/10 text-white/60 hover:bg-white/5">Cancel</Button>
              <Button onClick={() => updateHeroMutation.mutate(heroImageUrl)}
                disabled={updateHeroMutation.isPending}
                className="flex-1 d216-btn-primary text-white border-0">
                {updateHeroMutation.isPending ? 'Saving...' : 'Save Background'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ==================== MARQUEE EVENTS ==================== */}
      {pastMarqueeEvents.length > 0 && (
        <section className="relative py-24 overflow-hidden">
          <div className="absolute inset-0" style={{
            background: 'linear-gradient(135deg, #3210FC 0%, #1a0d8a 30%, #4318FF 60%, #3210FC 100%)'
          }} />
          <div className="absolute inset-0 opacity-20" style={{
            backgroundImage: 'radial-gradient(circle at 20% 50%, rgba(255,255,255,0.1), transparent 50%), radial-gradient(circle at 80% 50%, rgba(114,124,255,0.2), transparent 50%)'
          }} />
          
          <div className="relative max-w-5xl mx-auto px-4">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center mb-16"
            >
              <p className="text-white/50 text-sm font-medium tracking-[0.2em] uppercase mb-4">Featured</p>
              <h2 className="d216-heading text-5xl md:text-6xl font-bold text-white tracking-tight">
                {new Date().getFullYear()} MARQUEE EVENTS
              </h2>
            </motion.div>

            <div className="space-y-20">
              {pastMarqueeEvents.map((event, index) => (
                <motion.div
                  key={event.id}
                  initial={{ opacity: 0, y: 40 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.15 }}
                  className="text-center"
                >
                  {event.image_url && (
                    <div className="relative inline-block w-full max-w-lg group">
                      <div className="bg-white p-3 sm:p-5 rounded-2xl shadow-2xl shadow-black/30 transition-transform duration-500 group-hover:scale-[1.02]">
                        <img src={event.image_url} alt={event.title} className="w-full h-auto rounded-xl" />
                      </div>
                    </div>
                  )}
                  <p className="mt-8 text-xl md:text-2xl font-light text-white/60 tracking-[0.3em] uppercase">
                    PAST EVENT
                  </p>
                </motion.div>
              ))}
            </div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="mt-24 text-center"
            >
              <h3 className="text-3xl md:text-4xl font-light text-white/40 tracking-[0.3em]">
                PAST MARQUEE
              </h3>
              <h3 className="text-3xl md:text-4xl font-light text-white/40 tracking-[0.3em] line-through decoration-1 decoration-white/20 mt-1">
                EVENTS
              </h3>
            </motion.div>
          </div>
        </section>
      )}

      {/* ==================== MISSION & VISION ==================== */}
      <section className="px-4 py-24 bg-white">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <p className="text-[#3210FC]/60 text-sm font-medium tracking-[0.2em] uppercase mb-3">Who We Are</p>
          </motion.div>

          <div className="grid md:grid-cols-2 gap-8">
            <motion.div initial={{ opacity: 0, x: -30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}>
              <div className="relative p-10 rounded-2xl border border-[#3210FC]/10 bg-gradient-to-br from-[#3210FC]/[0.04] to-transparent h-full group hover:border-[#3210FC]/20 transition-all duration-500">
                <div className="w-12 h-1 bg-gradient-to-r from-[#3210FC] to-[#727CFF] rounded-full mb-8" />
                <h2 className="d216-heading text-3xl font-bold text-gray-900 mb-6">OUR MISSION</h2>
                <p className="text-gray-600 leading-[1.8] text-lg">
                  Cultivate lively communities of psychedelics pioneers that exchange ideas, explore health innovations, author new policies, and grow the ecosystem into a mindful industry.
                </p>
              </div>
            </motion.div>

            <motion.div initial={{ opacity: 0, x: 30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}>
              <div className="relative p-10 rounded-2xl border border-[#3210FC]/10 bg-gradient-to-br from-[#3210FC]/[0.04] to-transparent h-full group hover:border-[#3210FC]/20 transition-all duration-500">
                <div className="w-12 h-1 bg-gradient-to-r from-[#727CFF] to-[#3210FC] rounded-full mb-8" />
                <h2 className="d216-heading text-3xl font-bold text-gray-900 mb-6">OUR VISION</h2>
                <p className="text-gray-600 leading-[1.8] text-lg">
                  Advance the full legalization and normalization of healthy psychedelics use in our daily lives, worldwide.
                </p>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ==================== QUICK STATS ==================== */}
      <section className="px-4 py-20 bg-gradient-to-b from-white to-gray-50/80">
        <div className="max-w-5xl mx-auto">
          <div className="grid grid-cols-3 gap-4 sm:gap-8">
            {[
              { icon: PlayCircle, value: String(recentVideos.length || 0), label: "Videos" },
              { icon: Calendar, value: String(upcomingEvents.length), label: "Upcoming Events" },
              { icon: Users, value: String(latestArticles.length || 0), label: "Articles" },
            ].map((stat, index) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
              >
                <div className="text-center p-6 sm:p-8 rounded-2xl border border-gray-100 bg-white hover:shadow-xl hover:shadow-[#3210FC]/5 transition-all duration-500 group">
                  <stat.icon className="w-10 h-10 sm:w-12 sm:h-12 text-[#3210FC] mx-auto mb-4 group-hover:scale-110 transition-transform duration-300" />
                  <div className="d216-heading text-4xl sm:text-5xl font-bold text-[#3210FC] mb-1">{stat.value}</div>
                  <div className="text-sm text-gray-500 font-medium">{stat.label}</div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== UPCOMING EVENTS ==================== */}
      {upcomingEvents.length > 0 && (
        <section className="px-4 py-24 bg-gray-50/50">
          <div className="max-w-6xl mx-auto">
            <div className="flex justify-between items-end mb-12">
              <div>
                <p className="text-[#3210FC]/60 text-sm font-medium tracking-[0.15em] uppercase mb-2">What's Coming</p>
                <h2 className="d216-heading text-4xl font-bold text-gray-900 flex items-center gap-3">
                  <Calendar className="w-8 h-8 text-[#3210FC]" />
                  Upcoming Events
                </h2>
              </div>
              <Link to={createPageUrl("Events")}>
                <Button variant="ghost" className="text-[#3210FC] hover:bg-[#3210FC]/5 rounded-xl font-medium">
                  View All <ArrowRight className="w-4 h-4 ml-1" />
                </Button>
              </Link>
            </div>
            
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {upcomingEvents.slice(0, 3).map((event, index) => (
                <motion.div
                  key={event.id}
                  initial={{ opacity: 0, y: 25 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Link to={createPageUrl("Events")}>
                    <div className="bg-white rounded-2xl overflow-hidden border border-gray-100 hover:shadow-xl hover:shadow-[#3210FC]/5 transition-all duration-500 group hover:-translate-y-1">
                      {event.image_url && (
                        <div className="relative h-52 overflow-hidden">
                          <img src={event.image_url} alt={event.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                        </div>
                      )}
                      <div className="p-5">
                        <h3 className="d216-heading font-bold text-gray-900 text-lg mb-3 line-clamp-2 group-hover:text-[#3210FC] transition-colors">{event.title}</h3>
                        <div className="flex items-center gap-2 text-sm text-gray-500">
                          <Clock className="w-3.5 h-3.5" />
                          {format(new Date(event.date), "MMM d, yyyy \u00B7 h:mm a")}
                        </div>
                        {event.location && (
                          <div className="flex items-center gap-2 text-sm text-gray-400 mt-1.5">
                            <MapPin className="w-3.5 h-3.5" />
                            <span className="truncate">{event.location}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ==================== JOURNAL / ARTICLES ==================== */}
      {latestArticles.length > 0 && (
        <section className="px-4 py-24 bg-white">
          <div className="max-w-6xl mx-auto">
            <div className="flex justify-between items-end mb-12">
              <div>
                <p className="text-[#3210FC]/60 text-sm font-medium tracking-[0.15em] uppercase mb-2">Latest Stories</p>
                <h2 className="d216-heading text-4xl font-bold text-gray-900 flex items-center gap-3">
                  <BookOpen className="w-8 h-8 text-[#3210FC]" />
                  From The Journal
                </h2>
              </div>
              <Link to={createPageUrl("Journal")}>
                <Button variant="ghost" className="text-[#3210FC] hover:bg-[#3210FC]/5 rounded-xl font-medium">
                  View All <ArrowRight className="w-4 h-4 ml-1" />
                </Button>
              </Link>
            </div>
            
            <div className="grid md:grid-cols-3 gap-6">
              {latestArticles.map((article, index) => (
                <motion.div
                  key={article.id}
                  initial={{ opacity: 0, y: 25 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Link to={createPageUrl(`ArticleView?id=${article.id}`)}>
                    <div className="bg-white rounded-2xl p-7 border border-gray-100 hover:shadow-xl hover:shadow-[#3210FC]/5 transition-all duration-500 h-full group hover:-translate-y-1">
                      <h3 className="d216-heading font-bold text-gray-900 text-lg mb-3 line-clamp-2 group-hover:text-[#3210FC] transition-colors">{article.title}</h3>
                      <p className="text-gray-500 text-sm line-clamp-3 mb-5 leading-relaxed">{article.excerpt}</p>
                      {article.published_date && (
                        <div className="text-xs text-gray-400 font-medium">
                          {format(new Date(article.published_date), "MMM d, yyyy")}
                        </div>
                      )}
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ==================== CTA SECTION ==================== */}
      <section className="relative px-4 py-24 overflow-hidden">
        <div className="absolute inset-0" style={{
          background: 'linear-gradient(135deg, #3210FC 0%, #4318FF 50%, #1a0d8a 100%)'
        }} />
        <div className="absolute inset-0 opacity-10" style={{
          backgroundImage: 'radial-gradient(circle at 30% 70%, rgba(255,255,255,0.2), transparent 50%)'
        }} />
        
        <div className="relative max-w-3xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <div className="w-16 h-16 rounded-2xl bg-white/10 backdrop-blur-sm flex items-center justify-center mx-auto mb-8 border border-white/10">
              <Sparkles className="w-8 h-8 text-white" />
            </div>
            <h3 className="d216-heading text-4xl md:text-5xl font-bold text-white mb-5">
              Ready to Join?
            </h3>
            <p className="text-white/70 text-lg mb-10 max-w-xl mx-auto leading-relaxed">
              Become part of a community dedicated to consciousness expansion, healing, and building a mindful psychedelic industry.
            </p>
            <Link to={createPageUrl("Memberships")}>
              <button className="bg-white text-[#3210FC] hover:bg-white/90 text-lg px-10 py-5 rounded-full font-semibold shadow-2xl shadow-black/20 hover:scale-[1.03] transition-all duration-300 inline-flex items-center gap-3 group">
                EXPLORE MEMBERSHIPS
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </button>
            </Link>
          </motion.div>
        </div>
      </section>

      {/* ==================== FOOTER ==================== */}
      <footer className="px-4 py-12 bg-[#0f0a2e] border-t border-white/[0.04]">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-3">
              <img 
                src="/images/logo-icon.png"
                alt="District 216"
                className="h-7 w-7 opacity-60"
              />
              <span className="text-white/30 text-sm font-medium tracking-wide">District 216</span>
            </div>
            <div className="flex flex-wrap justify-center gap-6">
              {[
                { label: "Home", url: createPageUrl("Home") },
                { label: "Events", url: createPageUrl("Events") },
                { label: "Videos", url: createPageUrl("Videos") },
                { label: "Community", url: createPageUrl("Community") },
                { label: "Profile", url: createPageUrl("Profile") },
              ].map(link => (
                <Link key={link.label} to={link.url} className="text-white/25 hover:text-white/60 text-sm transition-colors">
                  {link.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
