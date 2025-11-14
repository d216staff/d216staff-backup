
import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Calendar, Star, ArrowLeft, RefreshCw, Download, CheckCircle2 } from "lucide-react"; // Added CheckCircle2
import { format } from "date-fns";
import { toast } from "sonner";
import BulkEventbriteImport from "../components/staff/BulkEventbriteImport";
import HumanitixSyncCard from "../components/staff/HumanitixSyncCard"; // New import

export default function StaffEventsPage() { // Renamed component
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showBulkImport, setShowBulkImport] = useState(false);
  const [syncingEventId, setSyncingEventId] = useState(null); // Renamed from 'syncing'
  const [syncingHumanitixId, setSyncingHumanitixId] = useState(null); // New state for Humanitix sync

  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: async () => {
      const user = await base44.auth.me();
      if (!user || user.role !== 'admin') {
        navigate(createPageUrl("Home"));
        return null;
      }
      return user;
    },
  });

  const { data: events, isLoading } = useQuery({
    queryKey: ['events'], // Changed query key from 'staff-events' to 'events'
    queryFn: () => base44.entities.Event.list('-date', 50),
    initialData: [],
  });

  const setTonightListMutation = useMutation({ // Renamed from toggleTonightMutation
    mutationFn: async (eventId) => {
      // First, unset all other events
      const allEvents = await base44.entities.Event.list();
      const updates = [];
      for (const e of allEvents) {
        if (e.is_tonight_list && e.id !== eventId) {
          updates.push(base44.entities.Event.update(e.id, { is_tonight_list: false }));
        }
      }
      // Wait for all unsets to complete
      await Promise.all(updates);

      // Then set this event as tonight's list
      return base44.entities.Event.update(eventId, {
        is_tonight_list: true // Always set to true, as the button implies "Set as Tonight's List"
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] }); // Changed query key
      queryClient.invalidateQueries({ queryKey: ['tonight-list'] });
      toast.success('Tonight\'s List updated!');
    },
  });

  const syncEventbriteMutation = useMutation({
    mutationFn: async (eventId) => {
      const response = await base44.functions.invoke('syncEventbrite', { event_id: eventId });
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['events'] }); // Changed query key
      toast.success(data.message || 'Eventbrite data synced!');
      setSyncingEventId(null); // Use new state variable
    },
    onError: (error) => {
      toast.error(`Sync failed: ${error.message}`);
      setSyncingEventId(null); // Use new state variable
    }
  });

  const syncHumanitixMutation = useMutation({
    mutationFn: async (eventId) => {
      const response = await base44.functions.invoke('syncHumanitix', { event_id: eventId });
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['events'] }); // Changed query key
      setSyncingHumanitixId(null); // Use new state variable
      toast.success(data.message || 'Humanitix sync completed');
    },
    onError: (error) => {
      setSyncingHumanitixId(null); // Use new state variable
      toast.error(`Humanitix sync failed: ${error.message}`);
    }
  });

  const handleSyncEventbrite = (eventId) => {
    setSyncingEventId(eventId); // Use new state variable
    syncEventbriteMutation.mutate(eventId);
  };

  const handleSyncHumanitix = (eventId) => {
    setSyncingHumanitixId(eventId); // Use new state variable
    syncHumanitixMutation.mutate(eventId);
  };

  const now = new Date();
  const upcomingEvents = events.filter(e => new Date(e.date) >= now);
  const pastEvents = events.filter(e => new Date(e.date) < now);

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen p-6">
      <div className="max-w-6xl mx-auto"> {/* Changed max-w */}
        <div className="mb-8">
          <Button
            variant="ghost"
            onClick={() => navigate(createPageUrl("StaffDashboard"))}
            className="text-[#727CFF] hover:text-white mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Button>
          
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-white mb-2">Event Management</h1>
              <p className="text-[#727CFF]">Select tonight's event and sync Eventbrite data</p>
            </div>
            
            <Button
              onClick={() => setShowBulkImport(true)}
              className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white"
            >
              <Download className="w-4 h-4 mr-2" />
              Import from Eventbrite
            </Button>
          </div>
        </div>

        {/* Upcoming Events */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-white mb-4">Upcoming Events</h2>
          {upcomingEvents.length === 0 ? (
            <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent border-[#3210FC]/50 p-8 text-center">
              <Calendar className="w-12 h-12 text-[#727CFF] mx-auto mb-3" /> {/* Kept Calendar icon */}
              <p className="text-[#FEFEFE]">No upcoming events</p> {/* Changed text color from outline */}
            </Card>
          ) : (
            <div className="space-y-4"> {/* Changed to space-y-4 */}
              {upcomingEvents.map((event) => (
                <Card 
                  key={event.id} 
                  className={`p-6 border-2 transition-all ${
                    event.is_tonight_list 
                      ? 'bg-gradient-to-br from-[#3210FC]/40 to-purple-900/40 border-[#3210FC]' 
                      : 'bg-gradient-to-br from-[#3210FC]/20 to-transparent border-[#3210FC]/50'
                  }`}
                >
                  <div className="flex gap-6">
                    {event.image_url && (
                      <img 
                        src={event.image_url}
                        alt={event.title}
                        className="w-32 h-32 object-cover rounded-lg"
                      />
                    )}
                    <div className="flex-1">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <h3 className="text-xl font-bold text-white mb-1">{event.title}</h3>
                          <p className="text-[#727CFF]">
                            {format(new Date(event.date), "EEEE, MMMM d, yyyy 'at' h:mm a")}
                          </p>
                          {event.location && (
                            <p className="text-[#FEFEFE] text-sm mt-1">{event.location}</p>
                          )}
                        </div>
                        <div className="flex gap-2">
                          <Badge className={`${
                            event.event_type === 'marquee' ? 'bg-purple-600' :
                            event.event_type === 'online' ? 'bg-blue-600' :
                            'bg-[#3210FC]'
                          } text-white capitalize`}>
                            {event.event_type}
                          </Badge>
                          {event.is_tonight_list && (
                            <Badge className="bg-yellow-600 text-white">
                              Tonight's List
                            </Badge>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-4">
                        {/* Eventbrite Sync */}
                        {event.eventbrite_id && (
                          <Card className="bg-gradient-to-br from-blue-900/20 to-transparent border-blue-500/50 p-4">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h4 className="text-md font-semibold text-white">Eventbrite Sync</h4>
                                    {event.eventbrite_last_sync ? (
                                        <p className="text-blue-300 text-xs">
                                            Last synced: {format(new Date(event.eventbrite_last_sync), "MMM d, h:mm a")}
                                        </p>
                                    ) : (
                                        <p className="text-blue-300 text-xs">Not synced yet</p>
                                    )}
                                </div>
                                <Button
                                    onClick={() => handleSyncEventbrite(event.id)}
                                    variant="outline"
                                    className="border-blue-500/50 text-blue-400"
                                    disabled={syncingEventId === event.id}
                                >
                                    <RefreshCw className={`w-4 h-4 mr-2 ${syncingEventId === event.id ? 'animate-spin' : ''}`} />
                                    Sync
                                </Button>
                            </div>
                          </Card>
                        )}

                        {/* Humanitix Sync */}
                        {event.event_type === 'marquee' && (
                          <HumanitixSyncCard
                            event={event}
                            onSync={() => handleSyncHumanitix(event.id)}
                            isSyncing={syncingHumanitixId === event.id}
                            isConfigured={true} // Assuming true for now, can be dynamic
                          />
                        )}
                      </div>

                      <div className="flex gap-3 mt-4">
                        <Button
                          onClick={() => setTonightListMutation.mutate(event.id)}
                          disabled={event.is_tonight_list || setTonightListMutation.isPending} // Added mutation.isPending
                          className={`${
                            event.is_tonight_list 
                              ? 'bg-green-600 hover:bg-green-700' 
                              : 'bg-[#3210FC] hover:bg-[#3210FC]/90'
                          } text-white`}
                        >
                          {event.is_tonight_list ? (
                            <>
                              <CheckCircle2 className="w-4 h-4 mr-2" />
                              Currently Tonight's List
                            </>
                          ) : (
                            <>
                              <Star className="w-4 h-4 mr-2" />
                              Set as Tonight's List
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Past Events */}
        {pastEvents.length > 0 && (
          <div>
            <h2 className="text-2xl font-bold text-white mb-4">Past Events</h2>
            <div className="grid md:grid-cols-2 gap-4">
              {pastEvents.slice(0, 6).map((event) => ( {/* Kept slice(0, 6) */}
                <Card 
                  key={event.id}
                  className="bg-gradient-to-br from-gray-800/20 to-transparent border-gray-700/50 p-6 opacity-70"
                >
                  <h3 className="text-lg font-bold text-white mb-2">{event.title}</h3>
                  <p className="text-[#727CFF] text-sm">
                    {format(new Date(event.date), "MMM d, yyyy")}
                  </p>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Bulk Import Modal */}
      <BulkEventbriteImport
        isOpen={showBulkImport}
        onClose={() => setShowBulkImport(false)}
      />
    </div>
  );
}
