import React, { useState } from "react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar, PlayCircle, Users, BookOpen, ArrowRight, Sparkles, ChevronLeft, ChevronRight } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";

export default function Home() {
  const [videoIndex, setVideoIndex] = useState(0);

  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: () => base44.auth.me().catch(() => null),
  });

  const { data: upcomingEvents } = useQuery({
    queryKey: ['upcoming-events'],
    queryFn: async () => {
      const events = await base44.entities.Event.list("-date", 3);
      return events.filter(e => new Date(e.date) >= new Date());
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
      `}</style>

      {/* Hero Section with Video Slider */}
      <div className="hero-gradient min-h-[85vh] flex flex-col items-center justify-center px-4 py-12 relative overflow-hidden">
        {/* Animated Background Elements */}
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-20 left-10 w-72 h-72 bg-white rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute bottom-20 right-10 w-96 h-96 bg-purple-300 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
        </div>

        <div className="relative z-10 w-full max-w-6xl mx-auto">
          {/* Video Slider */}
          {recentVideos.length > 0 && (
            <div className="mb-12 relative">
              <div className="relative rounded-2xl overflow-hidden shadow-2xl">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={videoIndex}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.5 }}
                    className="relative"
                  >
                    {recentVideos[videoIndex]?.thumbnail_url ? (
                      <a href={recentVideos[videoIndex].video_url} target="_blank" rel="noopener noreferrer">
                        <img 
                          src={recentVideos[videoIndex].thumbnail_url}
                          alt={recentVideos[videoIndex].title}
                          className="w-full h-[400px] md:h-[500px] object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-center justify-center">
                          <div className="bg-white/20 backdrop-blur-sm rounded-full p-6 hover:bg-white/30 transition-all">
                            <PlayCircle className="w-16 h-16 text-white" />
                          </div>
                        </div>
                      </a>
                    ) : (
                      <div className="w-full h-[400px] md:h-[500px] bg-gradient-to-br from-purple-600 to-indigo-700 flex items-center justify-center">
                        <PlayCircle className="w-24 h-24 text-white opacity-50" />
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>

                {/* Navigation Arrows */}
                {recentVideos.length > 1 && (
                  <>
                    <button
                      onClick={handlePrevVideo}
                      className="absolute left-4 top-1/2 -translate-y-1/2 bg-white/20 backdrop-blur-sm hover:bg-white/30 text-white p-3 rounded-full transition-all"
                    >
                      <ChevronLeft className="w-6 h-6" />
                    </button>
                    <button
                      onClick={handleNextVideo}
                      className="absolute right-4 top-1/2 -translate-y-1/2 bg-white/20 backdrop-blur-sm hover:bg-white/30 text-white p-3 rounded-full transition-all"
                    >
                      <ChevronRight className="w-6 h-6" />
                    </button>

                    {/* Dots Indicator */}
                    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
                      {recentVideos.map((_, index) => (
                        <button
                          key={index}
                          onClick={() => setVideoIndex(index)}
                          className={`h-2 rounded-full transition-all ${
                            index === videoIndex 
                              ? "w-8 bg-white" 
                              : "w-2 bg-white/50 hover:bg-white/75"
                          }`}
                        />
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Hero Text */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="text-center"
          >
            <h1 className="hero-text text-5xl md:text-7xl lg:text-8xl font-bold text-white mb-6 leading-tight">
              The<br/>
              Psychedelic<br/>
              Social Club
            </h1>
            <p className="hero-text text-2xl md:text-3xl lg:text-4xl text-white/90 mb-8 font-light">
              For Thinkers, Creators &<br/>
              Trailblazers.
            </p>
            
            {!user && (
              <Link to={createPageUrl("Memberships")}>
                <Button className="bg-white text-[#4318FF] hover:bg-white/90 text-lg px-8 py-6 rounded-full font-semibold shadow-xl hover:scale-105 transition-transform">
                  BECOME A MEMBER
                  <ArrowRight className="ml-2 w-5 h-5" />
                </Button>
              </Link>
            )}
          </motion.div>
        </div>
      </div>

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