import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Calendar, Users, MapPin, Plus, Search } from "lucide-react";
import { format } from "date-fns";
import EventCard from "../components/events/EventCard";
import EventDetailsModal from "../components/events/EventDetailsModal";
import EventFormModal from "../components/events/EventFormModal";
import { toast } from "sonner";
import { createPageUrl } from "@/utils";
import { Input } from "@/components/ui/input";

export default function Events() {
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const queryClient = useQueryClient();

  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: () => base44.auth.me().catch(() => null),
  });

  const { data: events, isLoading } = useQuery({
    queryKey: ['events'],
    queryFn: () => base44.entities.Event.list('-date', 100),
    initialData: [],
  });

  const { data: allRsvps } = useQuery({
    queryKey: ['all-rsvps'],
    queryFn: () => base44.entities.RSVP.filter({ user_email: user?.email }),
    initialData: [],
    enabled: !!user,
  });

  const isAdmin = user?.role === 'admin';

  const rsvpMutation = useMutation({
    mutationFn: async ({ eventId, status }) => {
      const existingRsvp = allRsvps.find(r => r.event_id === eventId);
      
      if (existingRsvp) {
        return base44.entities.RSVP.update(existingRsvp.id, { status });
      } else {
        const event = events.find(e => e.id === eventId);
        const checkInCode = `${eventId}-${user.email}-${Date.now()}`.replace(/[^a-zA-Z0-9]/g, '');
        const pin = Math.floor(10000 + Math.random() * 90000).toString();
        
        const rsvp = await base44.entities.RSVP.create({
          event_id: eventId,
          user_email: user.email,
          user_name: user.full_name,
          status,
          check_in_code: checkInCode,
          pin: pin
        });

        // Send RSVP confirmation email
        if (status === 'going' && event) {
          try {
            const eventDate = format(new Date(event.date), "EEEE, MMMM d, yyyy");
            const eventTime = format(new Date(event.date), "h:mm a");
            await base44.functions.invoke('sendEmail', {
              type: 'rsvp_confirmation',
              data: {
                recipient_email: user.email,
                user_name: user.full_name,
                event_title: event.title,
                event_date: `${eventDate} at ${eventTime}`,
                event_location: event.location,
                pin: pin,
                app_url: window.location.origin + createPageUrl('Events')
              }
            });
          } catch (emailError) {
            console.error('Failed to send email:', emailError);
          }
        }

        return rsvp;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-rsvps'] });
      queryClient.invalidateQueries({ queryKey: ['rsvps'] });
      toast.success('RSVP confirmed!');
    },
  });

  const now = new Date();
  
  const filteredEvents = events.filter(e => {
    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      if (!e.title?.toLowerCase().includes(search) && 
          !e.description?.toLowerCase().includes(search) &&
          !e.location?.toLowerCase().includes(search)) {
        return false;
      }
    }
    if (categoryFilter !== "all" && e.category !== categoryFilter) {
      return false;
    }
    return true;
  });

  const upcomingEvents = filteredEvents.filter(e => new Date(e.date) >= now);
  const pastEvents = filteredEvents.filter(e => new Date(e.date) < now);

  const myEvents = upcomingEvents.filter(event => 
    allRsvps.some(rsvp => rsvp.event_id === event.id && rsvp.status === 'going')
  );

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-[#727CFF]">Loading events...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 md:p-6 pt-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">Events</h1>
            <p className="text-[#727CFF]">Discover and join our community gatherings</p>
          </div>
          {isAdmin && (
            <Button 
              onClick={() => setShowCreateForm(true)}
              className="bg-[#3210FC] hover:bg-[#3210FC]/90"
            >
              <Plus className="w-5 h-5 mr-2" />
              Create Event
            </Button>
          )}
        </div>

        <div className="space-y-4 mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#727CFF]" />
            <Input
              placeholder="Search events by title, description, or location..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 bg-[#3210FC]/20 border-[#3210FC]/50 text-white placeholder:text-[#727CFF]"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              onClick={() => setCategoryFilter("all")}
              variant={categoryFilter === "all" ? "default" : "outline"}
              size="sm"
              className={categoryFilter === "all" ? "bg-[#3210FC]" : "border-[#3210FC]/50 text-[#727CFF]"}
            >
              All
            </Button>
            {["interview", "roundtable", "screening", "workshop", "panel", "experience"].map(cat => (
              <Button
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                variant={categoryFilter === cat ? "default" : "outline"}
                size="sm"
                className={categoryFilter === cat ? "bg-[#3210FC]" : "border-[#3210FC]/50 text-[#727CFF] capitalize"}
              >
                {cat}
              </Button>
            ))}
          </div>
        </div>

        <Tabs defaultValue="upcoming" className="space-y-6">
          <TabsList className="bg-[#3210FC]/20 border border-[#3210FC]/50">
            <TabsTrigger value="upcoming">Upcoming ({upcomingEvents.length})</TabsTrigger>
            {user && <TabsTrigger value="my-events">My Events ({myEvents.length})</TabsTrigger>}
            <TabsTrigger value="past">Past ({pastEvents.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="upcoming" className="space-y-6">
            {upcomingEvents.length === 0 ? (
              <div className="text-center py-12">
                <Calendar className="w-16 h-16 text-[#727CFF] mx-auto mb-4 opacity-50" />
                <p className="text-[#727CFF]">No upcoming events {searchTerm || categoryFilter !== "all" ? 'matching your filters' : ''}</p>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {upcomingEvents.map(event => (
                  <EventCard
                    key={event.id}
                    event={event}
                    user={user}
                    userRsvp={allRsvps.find(r => r.event_id === event.id)}
                    onRsvp={(status) => rsvpMutation.mutate({ eventId: event.id, status })}
                    onClick={() => setSelectedEvent(event)}
                  />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="my-events" className="space-y-6">
            {myEvents.length === 0 ? (
              <div className="text-center py-12">
                <Users className="w-16 h-16 text-[#727CFF] mx-auto mb-4 opacity-50" />
                <p className="text-[#727CFF]">You haven't RSVP'd to any events yet</p>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {myEvents.map(event => (
                  <EventCard
                    key={event.id}
                    event={event}
                    user={user}
                    userRsvp={allRsvps.find(r => r.event_id === event.id)}
                    onRsvp={(status) => rsvpMutation.mutate({ eventId: event.id, status })}
                    onClick={() => setSelectedEvent(event)}
                  />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="past" className="space-y-6">
            {pastEvents.length === 0 ? (
              <div className="text-center py-12">
                <Calendar className="w-16 h-16 text-[#727CFF] mx-auto mb-4 opacity-50" />
                <p className="text-[#727CFF]">No past events</p>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {pastEvents.map(event => (
                  <EventCard
                    key={event.id}
                    event={event}
                    user={user}
                    userRsvp={allRsvps.find(r => r.event_id === event.id)}
                    onClick={() => setSelectedEvent(event)}
                    isPast
                  />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {selectedEvent && (
        <EventDetailsModal
          event={selectedEvent}
          user={user}
          onClose={() => setSelectedEvent(null)}
          isAdmin={isAdmin}
        />
      )}

      {showCreateForm && (
        <EventFormModal onClose={() => setShowCreateForm(false)} />
      )}
    </div>
  );
}