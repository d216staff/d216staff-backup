import React from "react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar, ArrowRight } from "lucide-react";
import { motion } from "framer-motion";
import { format } from "date-fns";

export default function MarqueeEvents() {
  const { data: marqueeEvents } = useQuery({
    queryKey: ['marquee-events'],
    queryFn: async () => {
      const events = await base44.entities.Event.filter({ event_type: 'marquee' }, '-date');
      return events;
    },
    initialData: [],
  });

  const upcomingEvents = marqueeEvents.filter(e => new Date(e.date) >= new Date());
  const pastEvents = marqueeEvents.filter(e => new Date(e.date) < new Date());

  // Group past events by year
  const pastEventsByYear = pastEvents.reduce((acc, event) => {
    const year = new Date(event.date).getFullYear();
    if (!acc[year]) acc[year] = [];
    acc[year].push(event);
    return acc;
  }, {});

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <div className="relative h-[60vh] overflow-hidden">
        <img 
          src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/68f7fc9d2aadfb3dbee6232e/8684a1058_District216_Header_MailChimp.png"
          alt="Marquee Events"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#20124D]/40 via-[#20124D]/60 to-[#20124D]" />
        <div className="absolute inset-0 flex items-center justify-center text-center px-4">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <div className="text-[#727CFF] text-2xl font-light mb-4 tracking-[0.3em]">
              D216
            </div>
            <h1 className="text-5xl md:text-7xl font-bold text-white mb-6 tracking-tight">
              MARQUEE EVENTS
            </h1>
            <p className="text-white text-lg md:text-xl max-w-4xl mx-auto font-light">
              Fireside Chat · Discussion Panel · Art · Projections · Live Music<br/>
              Dinner · Elixirs · Networking · Immersive Experiences · Community
            </p>
          </motion.div>
        </div>
      </div>

      {/* Upcoming 2026 Events */}
      {upcomingEvents.length > 0 && (
        <section className="py-16 px-4 bg-[#20124D]">
          <div className="max-w-6xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center mb-12"
            >
              <h2 className="text-4xl md:text-5xl font-bold text-white mb-8">
                Upcoming {new Date().getFullYear() + 1} Marquee Events
              </h2>
              
              {upcomingEvents.map((event, index) => (
                <motion.div
                  key={event.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.2 }}
                  className="mb-8"
                >
                  <h3 className="text-3xl md:text-4xl font-bold text-white mb-2">
                    {event.title.toUpperCase()}
                  </h3>
                  <p className="text-2xl text-[#727CFF] mb-6">
                    ({format(new Date(event.date), "MMMM d, yyyy").toUpperCase()})
                  </p>
                </motion.div>
              ))}

              <div className="flex flex-col sm:flex-row gap-4 justify-center mt-12">
                <Link to={createPageUrl("Memberships")}>
                  <Button className="bg-[#727CFF] hover:bg-[#5a6ce6] text-white px-12 py-6 text-lg">
                    Become A Member
                  </Button>
                </Link>
                <Button 
                  variant="outline" 
                  className="border-[#727CFF] text-[#727CFF] hover:bg-[#727CFF]/10 px-12 py-6 text-lg"
                >
                  Become A Sponsor
                </Button>
              </div>
            </motion.div>
          </div>
        </section>
      )}

      {/* Past Events by Year */}
      {Object.keys(pastEventsByYear).sort().reverse().map((year) => (
        <section key={year} className="py-16 px-4" style={{
          background: parseInt(year) % 2 === 0 ? '#20124D' : 'linear-gradient(180deg, #4a5dff 0%, #727CFF 100%)'
        }}>
          <div className="max-w-7xl mx-auto">
            <h2 className="text-4xl md:text-5xl font-bold text-center text-white mb-12">
              {year} MARQUEE EVENTS
            </h2>
            
            <div className="grid md:grid-cols-3 gap-8">
              {pastEventsByYear[year].map((event, index) => (
                <motion.div
                  key={event.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Link to={`${createPageUrl("Events")}?event=${event.id}`}>
                    <Card className="bg-white/10 backdrop-blur-sm border-white/20 overflow-hidden hover:scale-105 transition-transform">
                      {event.image_url ? (
                        <div className="relative h-64 overflow-hidden">
                          <img 
                            src={event.image_url}
                            alt={event.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ) : (
                        <div className="relative h-64 bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center">
                          <div className="text-center px-4">
                            <Calendar className="w-16 h-16 text-white mx-auto mb-4" />
                            <p className="text-white text-sm font-bold">
                              {format(new Date(event.date), "MMMM d, yyyy").toUpperCase()}
                            </p>
                          </div>
                        </div>
                      )}
                      <div className="p-6 text-center">
                        <div className="text-sm text-[#727CFF] mb-2 font-semibold uppercase tracking-wider">
                          Past Event
                        </div>
                      </div>
                    </Card>
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      ))}

      {/* Past Marquee Event Recaps */}
      {pastEvents.length > 0 && (
        <section className="py-16 px-4 bg-[#20124D]">
          <div className="max-w-7xl mx-auto">
            <h2 className="text-4xl md:text-5xl font-bold text-center text-[#727CFF] mb-12">
              PAST MARQUEE EVENTS
            </h2>
            
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              {pastEvents.slice(0, 8).map((event, index) => (
                <motion.div
                  key={event.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <Link to={`${createPageUrl("Events")}?event=${event.id}`}>
                    <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/50 overflow-hidden hover:border-[#3210FC] transition-all">
                      {event.image_url && (
                        <div className="relative h-48 overflow-hidden">
                          <img 
                            src={event.image_url}
                            alt={event.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}
                      <div className="p-4">
                        <h3 className="text-white font-semibold text-sm mb-2 line-clamp-2">{event.title}</h3>
                        <p className="text-[#727CFF] text-xs mb-1">Marquee Events</p>
                        <p className="text-[#727CFF] text-xs">
                          {format(new Date(event.date), "MMM d, yyyy")}
                        </p>
                      </div>
                    </Card>
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Newsletter Section */}
      <section className="py-20 px-4 bg-gradient-to-b from-[#20124D] to-[#1a0f3d]">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-4">
            D216 NEWSLETTER
          </h2>
          <p className="text-xl text-[#FEFEFE] mb-8">
            Weekly events, updates, recaps & offers.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 max-w-2xl mx-auto">
            <input
              type="email"
              placeholder="Email Address"
              className="flex-1 px-6 py-4 rounded-lg bg-white text-gray-900 placeholder-gray-500 text-lg"
            />
            <Button className="bg-[#727CFF] hover:bg-[#5a6ce6] text-white px-12 py-4 text-lg">
              Subscribe
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}