
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Calendar, PlayCircle, Users, BookOpen, ArrowRight, Sparkles, ChevronLeft, ChevronRight, Edit } from "lucide-react";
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

  const defaultHeroImage = "https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/68f7fc9d2aadfb3dbee6232e/ae80708e0_IMG_2659.png";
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
    <div className="pb-6">
      <style>{`
        .hero-gradient {
          background: linear-gradient(135deg, #4318FF 0%, #6B46FF 50%, #3D1DFF 100%);
        }
        .hero-text {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          letter-spacing: -0.02em;
        }
        .hero-overlay {
          background: linear-gradient(to bottom, rgba(32, 18, 77, 0.7), rgba(32, 18, 77, 0.9));
        }
      `}</style>

      {/* Hero Section */}
      <div className="relative min-h-screen flex flex-col items-center justify-center px-4 py-12 overflow-hidden -mt-20 pt-20">
        {/* Admin Edit Button */}
        {isAdmin && (
          <Button
            onClick={() => {
              setHeroImageUrl(currentHeroImage);
              setShowHeroEditor(true);
            }}
            className="absolute top-24 right-4 z-20 bg-white/10 backdrop-blur-md hover:bg-white/20 text-white border border-white/30"
            size="sm"
          >
            <Edit className="w-4 h-4 mr-2" />
            Edit Background
          </Button>
        )}

        {/* Background Image */}
        <div className="absolute inset-0">
          <img 
            src={currentHeroImage}
            alt="Community"
            className="w-full h-full object-cover"
          />
          <div className="hero-overlay absolute inset-0" />
        </div>

        {/* Hero Content */}
        <div className="relative z-10 w-full max-w-5xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <h1 className="hero-text text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold text-white mb-8 leading-tight px-4">
              A Membership Driven Psychedelic Social Club for Thinkers, Creators & Trailblazers.
            </h1>
            
            <p className="hero-text text-lg sm:text-xl md:text-2xl text-white/95 mb-12 leading-relaxed max-w-4xl mx-auto px-4">
              Join our community dedicated to connection, healing, learning, and expanding consciousness through art, music, cannabis, and psychedelics.
            </p>
            
            <Link to={createPageUrl("Memberships")}>
              <Button className="bg-white text-[#4318FF] hover:bg-white/90 text-lg px-10 py-7 rounded-full font-bold shadow-2xl hover:scale-105 transition-all duration-300">
                BECOME A MEMBER
                <ArrowRight className="ml-2 w-5 h-5" />
              </Button>
            </Link>
          </motion.div>
        </div>
      </div>

      {/* Hero Background Editor Modal */}
      <Dialog open={showHeroEditor} onOpenChange={setShowHeroEditor}>
        <DialogContent className="bg-[#20124D] border-[#3210FC]/50 max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-white text-xl">Edit Hero Background</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            <ImageUpload
              value={heroImageUrl}
              onChange={setHeroImageUrl}
              label="Hero Background Image"
            />
            
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => setShowHeroEditor(false)}
                className="flex-1 border-[#3210FC]/50 text-[#727CFF]"
              >
                Cancel
              </Button>
              <Button
                onClick={() => updateHeroMutation.mutate(heroImageUrl)}
                disabled={updateHeroMutation.isPending}
                className="flex-1 bg-[#3210FC] hover:bg-[#3210FC]/90 text-white"
              >
                {updateHeroMutation.isPending ? 'Saving...' : 'Save Background'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Past Marquee Events Section */}
      {pastMarqueeEvents.length > 0 && (
        <section className="py-16 bg-gradient-to-b from-indigo-500 via-blue-500 to-indigo-600">
          <div className="max-w-4xl mx-auto px-4">
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-4xl md:text-5xl font-bold text-white text-center mb-12 tracking-wide"
            >
              2025 MARQUEE EVENTS
            </motion.h2>

            <div className="space-y-16">
              {pastMarqueeEvents.map((event, index) => (
                <motion.div
                  key={event.id}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                  className="text-center"
                >
                  {event.image_url && (
                    <div className="relative inline-block w-full max-w-md">
                      <div className="bg-white p-4 rounded-lg shadow-2xl">
                        <img 
                          src={event.image_url}
                          alt={event.title}
                          className="w-full h-auto rounded"
                        />
                      </div>
                    </div>
                  )}
                  
                  <motion.div
                    initial={{ opacity: 0 }}
                    whileInView={{ opacity: 1 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.3 }}
                    className="mt-8"
                  >
                    <p className="text-2xl md:text-3xl font-light text-white tracking-widest">
                      PAST EVENT
                    </p>
                  </motion.div>
                </motion.div>
              ))}
            </div>

            {/* Past Marquee Events Heading at Bottom */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="mt-20 text-center"
            >
              <h3 className="text-3xl md:text-4xl font-light text-white tracking-widest mb-2">
                PAST MARQUEE
              </h3>
              <h3 className="text-3xl md:text-4xl font-light text-white tracking-widest line-through decoration-2">
                EVENTS
              </h3>
            </motion.div>
          </div>
        </section>
      )}

      {/* Mission & Vision */}
      <section className="px-4 py-16 bg-white">
        <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-8">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
          >
            <Card className="bg-gradient-to-br from-[#4318FF]/10 to-transparent border-[#4318FF]/20 p-8 h-full">
              <h2 className="text-3xl font-bold text-[#4318FF] mb-4 border-b-4 border-[#4318FF] inline-block pb-2">
                OUR MISSION
              </h2>
              <p className="text-gray-700 leading-relaxed text-lg mt-6">
                Cultivate lively communities of psychedelics pioneers that exchange ideas, explore health innovations, author new policies, and grow the ecosystem into a mindful industry.
              </p>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
          >
            <Card className="bg-gradient-to-br from-[#4318FF]/10 to-transparent border-[#4318FF]/20 p-8 h-full">
              <h2 className="text-3xl font-bold text-[#4318FF] mb-4 border-b-4 border-[#4318FF] inline-block pb-2">
                OUR VISION
              </h2>
              <p className="text-gray-700 leading-relaxed text-lg mt-6">
                Advance the full legalization and normalization of healthy psychedelics use in our daily lives, worldwide.
              </p>
            </Card>
          </motion.div>
        </div>
      </section>

      {/* Quick Stats */}
      <section className="px-4 py-12 bg-gradient-to-b from-white to-gray-50">
        <div className="max-w-6xl mx-auto grid grid-cols-3 gap-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
          >
            <Card className="bg-white border-[#4318FF]/20 p-6 text-center hover:shadow-xl transition-shadow">
              <PlayCircle className="w-12 h-12 text-[#4318FF] mx-auto mb-3" />
              <div className="text-4xl font-bold text-[#4318FF]">100+</div>
              <div className="text-sm text-gray-600 mt-1">Videos</div>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
          >
            <Card className="bg-white border-[#4318FF]/20 p-6 text-center hover:shadow-xl transition-shadow">
              <Calendar className="w-12 h-12 text-[#4318FF] mx-auto mb-3" />
              <div className="text-4xl font-bold text-[#4318FF]">{upcomingEvents.length}</div>
              <div className="text-sm text-gray-600 mt-1">Upcoming Events</div>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.3 }}
          >
            <Card className="bg-white border-[#4318FF]/20 p-6 text-center hover:shadow-xl transition-shadow">
              <Users className="w-12 h-12 text-[#4318FF] mx-auto mb-3" />
              <div className="text-4xl font-bold text-[#4318FF]">500+</div>
              <div className="text-sm text-gray-600 mt-1">Members</div>
            </Card>
          </motion.div>
        </div>
      </section>

      {/* Upcoming Events */}
      {upcomingEvents.length > 0 && (
        <section className="px-4 py-16 bg-gray-50">
          <div className="max-w-6xl mx-auto">
            <div className="flex justify-between items-center mb-8">
              <h2 className="text-3xl font-bold text-[#4318FF] flex items-center gap-3">
                <Calendar className="w-8 h-8" />
                Upcoming Events
              </h2>
              <Link to={createPageUrl("Events")}>
                <Button variant="ghost" className="text-[#4318FF] hover:bg-[#4318FF]/10">
                  View All
                </Button>
              </Link>
            </div>
            
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {upcomingEvents.slice(0, 3).map((event, index) => (
                <motion.div
                  key={event.id}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Link to={createPageUrl("Events")}>
                    <Card className="bg-white border-[#4318FF]/20 overflow-hidden hover:shadow-xl transition-all hover:scale-105">
                      {event.image_url && (
                        <div className="relative h-48 overflow-hidden">
                          <img src={event.image_url} alt={event.title} className="w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                        </div>
                      )}
                      <div className="p-4">
                        <h3 className="font-bold text-gray-900 mb-2 line-clamp-2">{event.title}</h3>
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <Calendar className="w-4 h-4" />
                          {format(new Date(event.date), "MMM d • h:mm a")}
                        </div>
                      </div>
                    </Card>
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Latest Articles */}
      {latestArticles.length > 0 && (
        <section className="px-4 py-16 bg-white">
          <div className="max-w-6xl mx-auto">
            <div className="flex justify-between items-center mb-8">
              <h2 className="text-3xl font-bold text-[#4318FF] flex items-center gap-3">
                <BookOpen className="w-8 h-8" />
                From The Journal
              </h2>
              <Link to={createPageUrl("Journal")}>
                <Button variant="ghost" className="text-[#4318FF] hover:bg-[#4318FF]/10">
                  View All
                </Button>
              </Link>
            </div>
            
            <div className="grid md:grid-cols-3 gap-6">
              {latestArticles.map((article, index) => (
                <motion.div
                  key={article.id}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Link to={createPageUrl(`ArticleView?id=${article.id}`)}>
                    <Card className="bg-white border-[#4318FF]/20 p-6 hover:shadow-xl transition-all hover:scale-105 h-full">
                      <h3 className="font-bold text-gray-900 text-lg mb-3 line-clamp-2">{article.title}</h3>
                      <p className="text-gray-600 text-sm line-clamp-3 mb-4">{article.excerpt}</p>
                      {article.published_date && (
                        <div className="text-xs text-gray-500">
                          {format(new Date(article.published_date), "MMM d, yyyy")}
                        </div>
                      )}
                    </Card>
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CTA Section */}
      <section className="px-4 py-16 hero-gradient">
        <div className="max-w-4xl mx-auto text-center">
          <Card className="bg-white/10 backdrop-blur-lg border-white/20 p-12">
            <Sparkles className="w-16 h-16 text-white mx-auto mb-6" />
            <h3 className="text-3xl font-bold text-white mb-4">
              Ready to Join?
            </h3>
            <p className="text-white/90 text-lg mb-8">
              Become part of a community dedicated to consciousness expansion, healing, and building a mindful psychedelic industry.
            </p>
            <Link to={createPageUrl("Memberships")}>
              <Button className="bg-white text-[#4318FF] hover:bg-white/90 text-lg px-8 py-6 rounded-full font-semibold hover:scale-105 transition-transform">
                EXPLORE MEMBERSHIPS
              </Button>
            </Link>
          </Card>
        </div>
      </section>
    </div>
  );
}
