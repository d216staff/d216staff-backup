import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { Calendar, MapPin, Plus } from "lucide-react";
import { format } from "date-fns";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";

import EventDetailsModal from "../components/events/EventDetailsModal";
import EventFormModal from "../components/events/EventFormModal";

export default function Events() {
  const [selectedType, setSelectedType] = useState("all");
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [showPast, setShowPast] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const navigate = useNavigate();

  const { data: events, isLoading } = useQuery({
    queryKey: ['events'],
    queryFn: () => base44.entities.Event.list("-date"),
    initialData: [],
  });

  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: () => base44.auth.me().catch(() => null),
  });

  const isAdmin = user?.role === 'admin';

  const filteredEvents = selectedType === "all" 
    ? events 
    : events.filter(event => event.event_type === selectedType);

  const upcomingEvents = filteredEvents.filter(e => new Date(e.date) >= new Date());
  const pastEvents = filteredEvents.filter(e => new Date(e.date) < new Date());

  return (
    <div className="pb-6">
      {/* Header */}
      <div className="px-4 pt-6 pb-4">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-2xl font-bold text-white mb-2 flex items-center gap-2">
              <Calendar className="w-7 h-7 text-[#3210FC]" />
              Events Calendar
            </h1>
            <p className="text-[#FEFEFE] text-sm">
              Stay up to date on each of our evenings at The District House and our Marquee Events.
            </p>
          </div>
          {isAdmin && (
            <Button
              onClick={() => setShowCreateForm(true)}
              className="bg-[#3210FC] hover:bg-[#3210FC]/90 text-white"
              size="sm"
            >
              <Plus className="w-4 h-4 mr-1" />
              Create
            </Button>
          )}
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="px-4 mb-6 overflow-x-auto">
        <Tabs value={selectedType} onValueChange={setSelectedType}>
          <TabsList className="bg-[#3210FC]/20 border border-[#3210FC]/50 w-full justify-start">
            <TabsTrigger 
              value="all" 
              className="text-xs data-[state=active]:bg-[#3210FC] data-[state=active]:text-white text-[#727CFF]"
            >
              All
            </TabsTrigger>
            <TabsTrigger 
              value="district_house" 
              className="text-xs data-[state=active]:bg-[#3210FC] data-[state=active]:text-white text-[#727CFF]"
            >
              TDH
            </TabsTrigger>
            <TabsTrigger 
              value="marquee" 
              className="text-xs data-[state=active]:bg-[#3210FC] data-[state=active]:text-white text-[#727CFF]"
            >
              Marquee
            </TabsTrigger>
            <TabsTrigger 
              value="online" 
              className="text-xs data-[state=active]:bg-[#3210FC] data-[state=active]:text-white text-[#727CFF]"
            >
              Online
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Time Filter */}
      <div className="px-4 mb-6">
        <div className="flex gap-2">
          <Button
            variant={!showPast ? "default" : "outline"}
            onClick={() => setShowPast(false)}
            className={!showPast ? "bg-[#3210FC] text-white hover:bg-[#3210FC]/90" : "border-[#3210FC]/50 text-[#727CFF] hover:bg-[#3210FC]/10"}
          >
            Upcoming
          </Button>
          <Button
            variant={showPast ? "default" : "outline"}
            onClick={() => setShowPast(true)}
            className={showPast ? "bg-[#3210FC] text-white hover:bg-[#3210FC]/90" : "border-[#3210FC]/50 text-[#727CFF] hover:bg-[#3210FC]/10"}
          >
            Past Events
          </Button>
        </div>
      </div>

      {/* Events List */}
      {!showPast && upcomingEvents.length > 0 && (
        <section className="mb-8">
          <div className="px-4 space-y-3">
            {upcomingEvents.map((event, index) => (
              <motion.div
                key={event.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                onClick={() => setSelectedEvent(event)}
              >
                <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/50 overflow-hidden cursor-pointer hover:border-[#3210FC] transition-all">
                  <div className="flex gap-3 p-3">
                    {event.image_url && (
                      <div className="w-24 h-24 rounded-lg overflow-hidden flex-shrink-0">
                        <img src={event.image_url} alt={event.title} className="w-full h-full object-cover" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-white text-sm mb-2 line-clamp-2">{event.title}</h3>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-xs text-[#727CFF]">
                          <Calendar className="w-3 h-3" />
                          {format(new Date(event.date), "MMM d • h:mm a")}
                        </div>
                        {event.location && (
                          <div className="flex items-center gap-2 text-xs text-[#727CFF]">
                            <MapPin className="w-3 h-3" />
                            {event.location}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>
        </section>
      )}

      {showPast && pastEvents.length > 0 && (
        <section>
          <div className="px-4 grid grid-cols-2 gap-3">
            {pastEvents.map((event, index) => (
              <motion.div
                key={event.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                onClick={() => setSelectedEvent(event)}
              >
                <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/50 overflow-hidden cursor-pointer hover:border-[#3210FC] transition-all">
                  {event.image_url && (
                    <div className="relative h-24 overflow-hidden">
                      <img src={event.image_url} alt={event.title} className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
                      <div className="absolute bottom-2 left-2 right-2">
                        <h3 className="font-semibold text-white text-xs line-clamp-2">{event.title}</h3>
                      </div>
                    </div>
                  )}
                  <div className="p-2">
                    <p className="text-xs text-[#727CFF]">
                      {format(new Date(event.date), "MMM d, yyyy")}
                    </p>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>
        </section>
      )}

      {((showPast && pastEvents.length === 0) || (!showPast && upcomingEvents.length === 0)) && !isLoading && (
        <div className="text-center py-20">
          <Calendar className="w-16 h-16 text-[#727CFF] mx-auto mb-4" />
          <p className="text-xl text-[#FEFEFE]">No events found</p>
        </div>
      )}

      {selectedEvent && (
        <EventDetailsModal
          event={selectedEvent}
          user={user}
          onClose={() => setSelectedEvent(null)}
          isAdmin={isAdmin}
        />
      )}

      {showCreateForm && (
        <EventFormModal
          onClose={() => setShowCreateForm(false)}
        />
      )}
    </div>
  );
}