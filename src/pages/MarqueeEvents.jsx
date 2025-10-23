
import React from "react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Instagram, Facebook, Twitter, Youtube, Linkedin, Music } from "lucide-react";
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

  const years = Object.keys(pastEventsByYear).sort().reverse();

  return (
    <div className="min-h-screen">
      {/* Top Announcement Banner */}
      {upcomingEvents[0] && (
        <div className="bg-[#4a5dff] text-white text-center py-3 px-4">
          <p className="text-sm md:text-base font-medium">
            {upcomingEvents[0].title.toUpperCase()} · {format(new Date(upcomingEvents[0].date), "MMMM d, yyyy").toUpperCase()}
          </p>
        </div>
      )}

      {/* Hero Section */}
      <div className="relative h-[70vh] overflow-hidden">
        <img 
          src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/68f7fc9d2aadfb3dbee6232e/8684a1058_District216_Header_MailChimp.png"
          alt="Marquee Events"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/50 to-[#20124D]" />
        <div className="absolute inset-0 flex items-center justify-center text-center px-4">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="max-w-5xl"
          >
            <div className="text-[#a8b3ff] text-xl md:text-2xl font-light mb-6 tracking-[0.2em]">
              D216
            </div>
            <h1 className="text-5xl md:text-7xl lg:text-8xl font-bold text-white mb-8 tracking-tight">
              MARQUEE EVENTS
            </h1>
            <p className="text-white text-base md:text-xl max-w-4xl mx-auto font-light leading-relaxed">
              Fireside Chat · Discussion Panel · Art · Projections · Live Music<br/>
              Dinner · Elixirs · Networking · Immersive Experiences · Community
            </p>
          </motion.div>
        </div>
      </div>

      {/* 2025 Marquee Events Posters Section */}
      {pastEvents.filter(e => new Date(e.date).getFullYear() === 2025).length > 0 && (
        <section className="py-20 px-4" style={{
          background: 'linear-gradient(180deg, #7b8fff 0%, #a8b3ff 100%)'
        }}>
          <div className="max-w-7xl mx-auto">
            <h2 className="text-5xl md:text-6xl font-light text-white text-center mb-16 tracking-wide">
              2025 MARQUEE EVENTS
            </h2>
            
            <div className="grid md:grid-cols-3 gap-12 max-w-5xl mx-auto">
              {pastEvents.filter(e => new Date(e.date).getFullYear() === 2025).slice(0, 3).map((event, index) => (
                <motion.div
                  key={event.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="text-center"
                >
                  <Link to={`${createPageUrl("Events")}?event=${event.id}`}>
                    <div className="group cursor-pointer">
                      {event.image_url ? (
                        <div className="relative h-96 overflow-hidden rounded-xl mb-6 shadow-2xl border-8 border-white">
                          <img 
                            src={event.image_url}
                            alt={event.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        </div>
                      ) : (
                        <div className="relative h-96 bg-gradient-to-br from-red-600 to-purple-600 rounded-xl mb-6 shadow-2xl border-8 border-white flex items-center justify-center">
                          <div className="text-white text-center p-6">
                            <p className="text-xl font-bold mb-2">
                              {event.title}
                            </p>
                            <p className="text-lg">
                              {format(new Date(event.date), "MMMM d, yyyy")}
                            </p>
                          </div>
                        </div>
                      )}
                      <p className="text-2xl font-normal text-white tracking-wider">
                        PAST EVENT
                      </p>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Upcoming 2026 Events */}
      {upcomingEvents.length > 0 && (
        <section className="py-20 px-4 bg-[#20124D]">
          <div className="max-w-6xl mx-auto text-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <h2 className="text-4xl md:text-5xl lg:text-6xl font-light text-white mb-16">
                Upcoming {new Date(upcomingEvents[0].date).getFullYear()} Marquee Events
              </h2>
              
              {upcomingEvents.map((event, index) => (
                <motion.div
                  key={event.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.2 }}
                  className="mb-12"
                >
                  <h3 className="text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-3">
                    {event.title.toUpperCase()}
                  </h3>
                  <p className="text-2xl md:text-3xl text-[#a8b3ff] font-light">
                    ({format(new Date(event.date), "MMMM d, yyyy").toUpperCase()})
                  </p>
                </motion.div>
              ))}

              <div className="flex flex-col sm:flex-row gap-6 justify-center mt-16">
                <Link to={createPageUrl("Memberships")}>
                  <Button className="bg-[#6b7aff] hover:bg-[#5a6ce6] text-white px-12 py-6 text-lg rounded-md font-medium">
                    Become A Member
                  </Button>
                </Link>
                <Button 
                  className="bg-[#6b7aff] hover:bg-[#5a6ce6] text-white px-12 py-6 text-lg rounded-md font-medium"
                >
                  Become A Sponsor
                </Button>
              </div>
            </motion.div>
          </div>
        </section>
      )}

      {/* Past Event Recaps Grid */}
      {pastEvents.length > 0 && (
        <section className="py-20 px-4 bg-white">
          <div className="max-w-7xl mx-auto">
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              {pastEvents.slice(0, 4).map((event, index) => (
                <motion.div
                  key={event.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Link to={`${createPageUrl("Events")}?event=${event.id}`}>
                    <div className="group cursor-pointer">
                      {event.image_url && (
                        <div className="relative h-48 overflow-hidden rounded-lg mb-4">
                          <img 
                            src={event.image_url}
                            alt={event.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        </div>
                      )}
                      <h3 className="text-[#6b7aff] font-medium text-base mb-2 group-hover:underline">
                        {event.title}
                      </h3>
                      <p className="text-[#6b7aff] text-sm">Marquee Events</p>
                      <p className="text-[#6b7aff] text-sm">
                        {format(new Date(event.date), "MMM d, yyyy")}
                      </p>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Past Marquee Events by Year */}
      {years.map((year, yearIndex) => (
        <section 
          key={year} 
          className="py-20 px-4"
          style={{
            background: yearIndex % 2 === 0 ? 'linear-gradient(180deg, #a8b3ff 0%, #c5ceff 100%)' : '#20124D'
          }}
        >
          <div className="max-w-7xl mx-auto">
            <h2 className={`text-4xl md:text-5xl lg:text-6xl font-light text-center mb-16 ${yearIndex % 2 === 0 ? 'text-[#4a5dff]' : 'text-white'}`}>
              {year} MARQUEE EVENTS
            </h2>
            
            <div className="grid md:grid-cols-3 gap-12">
              {pastEventsByYear[year].slice(0, 3).map((event, index) => (
                <motion.div
                  key={event.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="text-center"
                >
                  <Link to={`${createPageUrl("Events")}?event=${event.id}`}>
                    <div className="group cursor-pointer">
                      {event.image_url ? (
                        <div className="relative h-80 overflow-hidden rounded-lg mb-6 shadow-xl">
                          <img 
                            src={event.image_url}
                            alt={event.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        </div>
                      ) : (
                        <div className="relative h-80 bg-gradient-to-br from-purple-600 to-pink-600 rounded-lg mb-6 shadow-xl flex items-center justify-center">
                          <div className="text-white text-center">
                            <p className="text-lg font-bold">
                              {format(new Date(event.date), "MMMM d, yyyy").toUpperCase()}
                            </p>
                          </div>
                        </div>
                      )}
                      <p className={`text-xl font-medium uppercase tracking-wider ${yearIndex % 2 === 0 ? 'text-[#6b7aff]' : 'text-white'}`}>
                        PAST EVENT
                      </p>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      ))}

      {/* Additional Past Marquee Events Section */}
      {pastEvents.length > 4 && (
        <section className="py-20 px-4 bg-white">
          <div className="max-w-7xl mx-auto">
            <h2 className="text-4xl md:text-5xl font-light text-center text-[#6b7aff] mb-16">
              PAST MARQUEE EVENTS
            </h2>
            
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              {pastEvents.slice(4, 12).map((event, index) => (
                <motion.div
                  key={event.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <Link to={`${createPageUrl("Events")}?event=${event.id}`}>
                    <div className="group cursor-pointer">
                      {event.image_url && (
                        <div className="relative h-48 overflow-hidden rounded-lg mb-4">
                          <img 
                            src={event.image_url}
                            alt={event.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        </div>
                      )}
                      <h3 className="text-[#6b7aff] font-medium text-sm mb-2 group-hover:underline line-clamp-2">
                        {event.title}
                      </h3>
                      <p className="text-[#6b7aff] text-xs">Marquee Events</p>
                      <p className="text-[#6b7aff] text-xs">
                        {format(new Date(event.date), "MMM d, yyyy")}
                      </p>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Newsletter and Footer Section */}
      <section className="py-20 px-4 bg-[#2b1e5c]">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col lg:flex-row justify-between items-start gap-12 mb-16">
            {/* Newsletter */}
            <div className="flex-1">
              <h2 className="text-4xl md:text-5xl font-light text-white mb-4">
                D216 NEWSLETTER
              </h2>
              <p className="text-lg text-white/90 mb-8">
                Weekly events, updates, recaps & offers.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <input
                  type="email"
                  placeholder="Email Address"
                  className="flex-1 px-6 py-3 rounded-md bg-white text-gray-900 placeholder-gray-500"
                />
                <Button className="bg-[#6b7aff] hover:bg-[#5a6ce6] text-white px-8 py-3 rounded-md">
                  Subscribe
                </Button>
              </div>
            </div>

            {/* Contact Info */}
            <div className="text-white">
              <h3 className="text-3xl font-light mb-6">District216</h3>
              <p className="text-white/80 mb-2">216 E. Gutierrez Street</p>
              <p className="text-white/80 mb-4">Santa Barbara, CA 93101</p>
              <p className="text-white/80 mb-8">(805) 360-5210</p>
              
              <div className="flex gap-3">
                <a href="#" className="w-8 h-8 bg-white rounded-full flex items-center justify-center hover:bg-[#6b7aff] transition-colors">
                  <Instagram className="w-4 h-4 text-[#2b1e5c]" />
                </a>
                <a href="#" className="w-8 h-8 bg-white rounded-full flex items-center justify-center hover:bg-[#6b7aff] transition-colors">
                  <Facebook className="w-4 h-4 text-[#2b1e5c]" />
                </a>
                <a href="#" className="w-8 h-8 bg-white rounded-full flex items-center justify-center hover:bg-[#6b7aff] transition-colors">
                  <Twitter className="w-4 h-4 text-[#2b1e5c]" />
                </a>
                <a href="#" className="w-8 h-8 bg-white rounded-full flex items-center justify-center hover:bg-[#6b7aff] transition-colors">
                  <Youtube className="w-4 h-4 text-[#2b1e5c]" />
                </a>
                <a href="#" className="w-8 h-8 bg-white rounded-full flex items-center justify-center hover:bg-[#6b7aff] transition-colors">
                  <Linkedin className="w-4 h-4 text-[#2b1e5c]" />
                </a>
                <a href="#" className="w-8 h-8 bg-white rounded-full flex items-center justify-center hover:bg-[#6b7aff] transition-colors">
                  <Music className="w-4 h-4 text-[#2b1e5c]" />
                </a>
              </div>
            </div>
          </div>

          {/* Footer Links */}
          <div className="pt-8 border-t border-white/20">
            <div className="flex flex-wrap justify-center gap-4 text-sm text-white/70 mb-4">
              <Link to={createPageUrl("About")} className="hover:text-white">D216 Manifesto</Link>
              <span>·</span>
              <a href="#" className="hover:text-white">Community Guidelines</a>
              <span>·</span>
              <a href="#" className="hover:text-white">TDH FAQs</a>
              <span>·</span>
              <a href="#" className="hover:text-white">Speaker Submissions</a>
              <span>·</span>
              <a href="#" className="hover:text-white">Sponsor Submissions</a>
              <span>·</span>
              <a href="#" className="hover:text-white">Contact</a>
            </div>
            <p className="text-center text-white/60 text-sm italic mb-2">
              "The trick was to surrender to the flow"
            </p>
            <p className="text-center text-white/60 text-xs">
              All Rights Reserved · © 2025 District216 · Website by <a href="#" className="text-[#6b7aff] hover:underline">Ourrecom</a>
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
