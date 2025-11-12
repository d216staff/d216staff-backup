import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { 
  Calendar, Users, CheckSquare, Package, 
  ListChecks, UserCheck, ShoppingBag, Settings,
  ArrowRight, Clock, TrendingUp
} from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import InteractiveCalendar from "../components/staff/InteractiveCalendar";
import QuickCreateMenu from "../components/staff/QuickCreateMenu";
import EventFormModal from "../components/events/EventFormModal";
import EventDetailsModal from "../components/staff/EventDetailsModal";

export default function StaffDashboard() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  
  const [showEventForm, setShowEventForm] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [viewingEvent, setViewingEvent] = useState(null);

  const { data: user, isLoading } = useQuery({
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

  const { data: allEvents } = useQuery({
    queryKey: ['all-staff-events'],
    queryFn: () => base44.entities.Event.list('-date', 100),
    initialData: [],
  });

  const { data: todayEvents } = useQuery({
    queryKey: ['today-events'],
    queryFn: async () => {
      const events = await base44.entities.Event.list('-date', 20);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      return events.filter(e => {
        const eventDate = new Date(e.date);
        eventDate.setHours(0, 0, 0, 0);
        return eventDate.getTime() === today.getTime();
      });
    },
    initialData: [],
  });

  const { data: tonightEvent } = useQuery({
    queryKey: ['tonight-list'],
    queryFn: async () => {
      const events = await base44.entities.Event.filter({ is_tonight_list: true });
      return events[0] || null;
    },
    initialData: null,
  });

  const deleteEventMutation = useMutation({
    mutationFn: (eventId) => base44.entities.Event.delete(eventId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-staff-events'] });
      queryClient.invalidateQueries({ queryKey: ['today-events'] });
      queryClient.invalidateQueries({ queryKey: ['events'] });
      toast.success('Event deleted successfully');
    },
    onError: (error) => {
      toast.error(`Failed to delete event: ${error.message}`);
    }
  });

  const handleCreateEvent = () => {
    setEditingEvent(null);
    setShowEventForm(true);
  };

  const handleEditEvent = (event) => {
    setEditingEvent(event);
    setViewingEvent(null);
    setShowEventForm(true);
  };

  const handleEventClick = (event) => {
    setViewingEvent(event);
  };

  const handleDeleteEvent = (eventId) => {
    deleteEventMutation.mutate(eventId);
  };

  const staffSections = [
    {
      title: "Tonight's List",
      description: "Manage event check-ins and guest lists",
      icon: ListChecks,
      url: createPageUrl("StaffTonightList"),
      color: "from-purple-500 to-pink-600",
      badge: tonightEvent ? "Active" : null
    },
    {
      title: "Event Management",
      description: "Select events and manage details",
      icon: Calendar,
      url: createPageUrl("StaffEvents"),
      color: "from-blue-500 to-cyan-600",
      badge: todayEvents.length > 0 ? `${todayEvents.length} Today` : null
    },
    {
      title: "Check-In Station",
      description: "Quick check-in for guests and members",
      icon: UserCheck,
      url: createPageUrl("StaffCheckIn"),
      color: "from-green-500 to-emerald-600"
    },
    {
      title: "Door Sales",
      description: "Sell tickets at the door via QR codes",
      icon: ShoppingBag,
      url: createPageUrl("StaffDoorSales"),
      color: "from-orange-500 to-red-600"
    },
    {
      title: "Volunteers & Comps",
      description: "Manage volunteers and comp lists",
      icon: Users,
      url: createPageUrl("StaffVolunteers"),
      color: "from-indigo-500 to-purple-600"
    },
    {
      title: "Event Checklist",
      description: "Setup and breakdown task management",
      icon: CheckSquare,
      url: createPageUrl("StaffChecklist"),
      color: "from-pink-500 to-rose-600"
    },
    {
      title: "Vendor Check-In",
      description: "Marquee event vendor management",
      icon: Package,
      url: createPageUrl("StaffVendors"),
      color: "from-cyan-500 to-blue-600"
    },
    {
      title: "Sync Settings",
      description: "WordPress, Circle.so, Eventbrite sync",
      icon: Settings,
      url: createPageUrl("StaffSync"),
      color: "from-gray-500 to-slate-600"
    }
  ];

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-[#727CFF]">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header with Quick Create */}
        <div className="mb-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-start justify-between gap-4"
          >
            <div>
              <h1 className="text-3xl font-bold text-white mb-2">D216 Staff Dashboard</h1>
              <p className="text-[#727CFF]">Event management and operations control center</p>
            </div>
            <QuickCreateMenu
              onCreateEvent={handleCreateEvent}
              onCreateVolunteer={() => navigate(createPageUrl("StaffVolunteers"))}
              onCreateComp={() => navigate(createPageUrl("StaffVolunteers"))}
              onCreateTask={() => navigate(createPageUrl("StaffChecklist"))}
              onCreateVendor={() => navigate(createPageUrl("StaffVendors"))}
            />
          </motion.div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent border-[#3210FC]/50 p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-[#3210FC]/20 rounded-lg">
                <Calendar className="w-6 h-6 text-[#3210FC]" />
              </div>
              <div>
                <p className="text-2xl font-bold text-white">{todayEvents.length}</p>
                <p className="text-sm text-[#727CFF]">Events Today</p>
              </div>
            </div>
          </Card>

          <Card className="bg-gradient-to-br from-green-900/20 to-transparent border-green-700/50 p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-green-500/20 rounded-lg">
                <Clock className="w-6 h-6 text-green-400" />
              </div>
              <div>
                <p className="text-2xl font-bold text-white">{tonightEvent ? '1' : '0'}</p>
                <p className="text-sm text-green-300">Tonight's List Active</p>
              </div>
            </div>
          </Card>

          <Card className="bg-gradient-to-br from-purple-900/20 to-transparent border-purple-700/50 p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-purple-500/20 rounded-lg">
                <TrendingUp className="w-6 h-6 text-purple-400" />
              </div>
              <div>
                <p className="text-2xl font-bold text-white">{allEvents.length}</p>
                <p className="text-sm text-purple-300">Total Events</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Interactive Calendar */}
        <div className="mb-8">
          <InteractiveCalendar
            events={allEvents}
            onEventClick={handleEventClick}
            onEditEvent={handleEditEvent}
            onDeleteEvent={handleDeleteEvent}
          />
        </div>

        {/* Staff Sections Grid */}
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-white mb-4">Staff Tools</h2>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {staffSections.map((section, index) => {
            const Icon = section.icon;
            return (
              <motion.div
                key={section.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <Card 
                  className="bg-gradient-to-br from-[#3210FC]/20 to-transparent border-[#3210FC]/50 p-6 hover:border-[#3210FC] transition-all cursor-pointer group h-full"
                  onClick={() => navigate(section.url)}
                >
                  <div className="flex flex-col h-full">
                    <div className="flex items-start justify-between mb-4">
                      <div className={`p-3 bg-gradient-to-br ${section.color} rounded-lg`}>
                        <Icon className="w-6 h-6 text-white" />
                      </div>
                      {section.badge && (
                        <span className="px-2 py-1 bg-[#3210FC] text-white text-xs rounded-full">
                          {section.badge}
                        </span>
                      )}
                    </div>
                    
                    <h3 className="text-xl font-bold text-white mb-2 group-hover:text-[#3210FC] transition-colors">
                      {section.title}
                    </h3>
                    <p className="text-sm text-[#727CFF] mb-4 flex-grow">
                      {section.description}
                    </p>
                    
                    <div className="flex items-center text-[#3210FC] text-sm font-medium group-hover:gap-2 transition-all">
                      <span>Open</span>
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </div>
                </Card>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Event Form Modal */}
      {showEventForm && (
        <EventFormModal
          event={editingEvent}
          onClose={() => {
            setShowEventForm(false);
            setEditingEvent(null);
            queryClient.invalidateQueries({ queryKey: ['all-staff-events'] });
          }}
        />
      )}

      {/* Event Details Modal */}
      {viewingEvent && (
        <EventDetailsModal
          event={viewingEvent}
          onClose={() => setViewingEvent(null)}
          onEdit={handleEditEvent}
          onDelete={handleDeleteEvent}
        />
      )}
    </div>
  );
}