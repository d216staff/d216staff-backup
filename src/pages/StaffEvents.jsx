import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Calendar, Star, StarOff, ArrowLeft, RefreshCw, Download } from "lucide-react";
import { format } from "date-fns";
import { motion } from "framer-motion";
import { toast } from "sonner";
import BulkEventbriteImport from "../components/staff/BulkEventbriteImport";

export default function StaffEvents() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [syncing, setSyncing] = useState(null);
  const [showBulkImport, setShowBulkImport] = useState(false);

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
    queryKey: ['staff-events'],
    queryFn: () => base44.entities.Event.list('-date', 50),
    initialData: [],
  });

  const toggleTonightMutation = useMutation({
    mutationFn: async (event) => {
      // First, unset all other events
      const allEvents = await base44.entities.Event.list();
      for (const e of allEvents) {
        if (e.is_tonight_list && e.id !== event.id) {
          await base44.entities.Event.update(e.id, { is_tonight_list: false });
        }
      }
      
      // Then toggle this event
      return base44.entities.Event.update(event.id, { 
        is_tonight_list: !event.is_tonight_list 
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['staff-events'] });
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
      queryClient.invalidateQueries({ queryKey: ['staff-events'] });
      toast.success(data.message || 'Eventbrite data synced!');
      setSyncing(null);
    },
    onError: (error) => {
      toast.error(`Sync failed: ${error.message}`);
      setSyncing(null);
    }
  });

  const syncHumanitixMutation = useMutation({
    mutationFn: async (eventId) => {
      const response = await base44.functions.invoke('syncHumanitix', { event_id: eventId });
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['staff-events'] });
      toast.success(data.message || 'Humanitix data synced!');
      setSyncing(null);
    },
    onError: (error) => {
      toast.error(`Sync failed: ${error.message}`);
      setSyncing(null);
    }
  });

  const handleSyncEventbrite = (eventId) => {
    setSyncing(eventId);
    syncEventbriteMutation.mutate(eventId);
  };

  const handleSyncHumanitix = (eventId) => {
    setSyncing(eventId);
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
      <div className="max-w-7xl mx-auto">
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
              <Calendar className="w-12 h-12 text-[#727CFF] mx-auto mb-3" />
              <p className="text-[#FEFEFE]">No upcoming events</p>
            </Card>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {upcomingEvents.map((event, index) => (
                <motion.div
                  key={event.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <Card className={`p-6 border-2 transition-all ${
                    event.is_tonight_list 
                      ? 'bg-gradient-to-br from-[#3210FC]/40 to-purple-900/40 border-[#3210FC]' 
                      : 'bg-gradient-to-br from-[#3210FC]/20 to-transparent border-[#3210FC]/50'
                  }`}>
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex-1">
                        <h3 className="text-xl font-bold text-white mb-2">{event.title}</h3>
                        <div className="flex flex-wrap gap-2 mb-2">
                          <Badge className="bg-[#3210FC] text-white capitalize">
                            {event.event_type.replace('_', ' ')}
                          </Badge>
                          {event.is_tonight_list && (
                            <Badge className="bg-gradient-to-r from-purple-500 to-pink-500 text-white">
                              Tonight's List
                            </Badge>
                          )}
                          {event.eventbrite_id && (
                            <Badge className="bg-green-600 text-white">
                              Eventbrite
                            </Badge>
                          )}
                          {event.humanitix_id && (
                            <Badge className="bg-purple-600 text-white">
                              Humanitix
                            </Badge>
                          )}
                        </div>
                        <p className="text-[#727CFF] text-sm mb-1">
                          {format(new Date(event.date), "EEEE, MMMM d, yyyy 'at' h:mm a")}
                        </p>
                        {event.location && (
                          <p className="text-[#727CFF] text-sm">{event.location}</p>
                        )}
                        {event.eventbrite_last_sync && (
                          <p className="text-green-400 text-xs mt-2">
                            Eventbrite synced: {format(new Date(event.eventbrite_last_sync), "MMM d, h:mm a")}
                          </p>
                        )}
                        {event.humanitix_last_sync && (
                          <p className="text-purple-400 text-xs mt-2">
                            Humanitix synced: {format(new Date(event.humanitix_last_sync), "MMM d, h:mm a")}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <Button
                        onClick={() => toggleTonightMutation.mutate(event)}
                        variant={event.is_tonight_list ? "default" : "outline"}
                        className={event.is_tonight_list 
                          ? "bg-[#3210FC] text-white flex-1" 
                          : "border-[#3210FC]/50 text-[#727CFF] flex-1"
                        }
                        disabled={toggleTonightMutation.isPending}
                      >
                        {event.is_tonight_list ? <StarOff className="w-4 h-4 mr-2" /> : <Star className="w-4 h-4 mr-2" />}
                        {event.is_tonight_list ? "Remove from Tonight" : "Set as Tonight"}
                      </Button>
                      
                      {event.eventbrite_id && (
                        <Button
                          onClick={() => handleSyncEventbrite(event.id)}
                          variant="outline"
                          className="border-green-500/50 text-green-400"
                          disabled={syncing === event.id}
                        >
                          <RefreshCw className={`w-4 h-4 mr-2 ${syncing === event.id ? 'animate-spin' : ''}`} />
                          Eventbrite
                        </Button>
                      )}
                      {event.humanitix_id && (
                        <Button
                          onClick={() => handleSyncHumanitix(event.id)}
                          variant="outline"
                          className="border-purple-500/50 text-purple-400"
                          disabled={syncing === event.id}
                        >
                          <RefreshCw className={`w-4 h-4 mr-2 ${syncing === event.id ? 'animate-spin' : ''}`} />
                          Humanitix
                        </Button>
                      )}
                    </div>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}
        </div>

        {/* Past Events */}
        {pastEvents.length > 0 && (
          <div>
            <h2 className="text-2xl font-bold text-white mb-4">Past Events</h2>
            <div className="grid md:grid-cols-2 gap-4">
              {pastEvents.slice(0, 6).map((event, index) => (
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