import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Calendar, MapPin, Users, Clock } from "lucide-react";
import { format } from "date-fns";
import { motion } from "framer-motion";

import EventCard from "../components/events/EventCard";
import EventDetailsModal from "../components/events/EventDetailsModal";

export default function Events() {
  const [selectedType, setSelectedType] = useState("all");
  const [selectedEvent, setSelectedEvent] = useState(null);
  
  const queryClient = useQueryClient();

  const { data: events, isLoading } = useQuery({
    queryKey: ['events'],
    queryFn: () => base44.entities.Event.list("-date"),
    initialData: [],
  });

  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: () => base44.auth.me(),
  });

  const filteredEvents = selectedType === "all" 
    ? events 
    : events.filter(event => event.event_type === selectedType);

  const upcomingEvents = filteredEvents.filter(e => new Date(e.date) >= new Date());
  const pastEvents = filteredEvents.filter(e => new Date(e.date) < new Date());

  return (
    <div className="min-h-screen py-12 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <h1 className="text-5xl font-bold text-white mb-4">
              Events
            </h1>
            <p className="text-xl text-purple-300">
              Join us for consciousness-expanding experiences
            </p>
          </motion.div>
        </div>

        {/* Filter Tabs */}
        <div className="flex justify-center mb-12">
          <Tabs value={selectedType} onValueChange={setSelectedType}>
            <TabsList className="bg-purple-900/30 border border-purple-700/50">
              <TabsTrigger value="all" className="data-[state=active]:bg-purple-600">
                All Events
              </TabsTrigger>
              <TabsTrigger value="district_house" className="data-[state=active]:bg-blue-600">
                District House
              </TabsTrigger>
              <TabsTrigger value="marquee" className="data-[state=active]:bg-pink-600">
                Marquee
              </TabsTrigger>
              <TabsTrigger value="online" className="data-[state=active]:bg-indigo-600">
                Online
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {/* Upcoming Events */}
        {upcomingEvents.length > 0 && (
          <section className="mb-16">
            <h2 className="text-3xl font-bold text-white mb-8 flex items-center gap-3">
              <Calendar className="w-8 h-8 text-purple-400" />
              Upcoming Events
            </h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {upcomingEvents.map((event, index) => (
                <EventCard
                  key={event.id}
                  event={event}
                  index={index}
                  onClick={() => setSelectedEvent(event)}
                />
              ))}
            </div>
          </section>
        )}

        {/* Past Events */}
        {pastEvents.length > 0 && (
          <section>
            <h2 className="text-3xl font-bold text-white mb-8 flex items-center gap-3">
              <Clock className="w-8 h-8 text-purple-400" />
              Past Events
            </h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
              {pastEvents.map((event, index) => (
                <EventCard
                  key={event.id}
                  event={event}
                  index={index}
                  onClick={() => setSelectedEvent(event)}
                  compact
                />
              ))}
            </div>
          </section>
        )}

        {filteredEvents.length === 0 && !isLoading && (
          <div className="text-center py-20">
            <Calendar className="w-16 h-16 text-purple-400 mx-auto mb-4" />
            <p className="text-xl text-purple-300">No events found</p>
          </div>
        )}
      </div>

      {selectedEvent && (
        <EventDetailsModal
          event={selectedEvent}
          user={user}
          onClose={() => setSelectedEvent(null)}
        />
      )}
    </div>
  );
}