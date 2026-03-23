import React, { useState, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { 
  Calendar, Users, CheckSquare, Package, 
  ListChecks, UserCheck, ShoppingBag, Settings,
  ArrowRight, AlertCircle, Star,
  CalendarDays, CalendarCheck, MapPin, Clock
} from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { startOfDay, endOfDay, addDays, startOfWeek, endOfWeek, startOfMonth, endOfMonth } from "date-fns";
import { hasRole } from "@/lib/roles";
import InteractiveCalendar from "../components/staff/InteractiveCalendar";
import QuickCreateMenu from "../components/staff/QuickCreateMenu";
import EventFormModal from "../components/events/EventFormModal";
import EventDetailsModal from "../components/staff/EventDetailsModal";
import StatsWidget from "../components/staff/StatsWidget";
import SearchFilterBar from "../components/staff/SearchFilterBar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";

export default function StaffDashboard() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const calendarRef = useRef(null);
  
  const [showEventForm, setShowEventForm] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [viewingEvent, setViewingEvent] = useState(null);
  const [activeWidget, setActiveWidget] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState("tonight");
  const [filters, setFilters] = useState({
    eventType: "all",
    category: "all",
    dateRange: "all",
    location: "all"
  });

  const { data: user, isLoading } = useQuery({
    queryKey: ['user'],
    queryFn: async () => {
      const user = await base44.auth.me();
      if (!user || !hasRole(user, 'manager')) {
        navigate(createPageUrl("StaffDashboard"));
        return null;
      }
      return user;
    },
  });

  const { data: allEvents = [] } = useQuery({
    queryKey: ['all-staff-events'],
    queryFn: () => base44.entities.Event.list('-date', 100),
    enabled: !!user,
  });

  const { data: tonightEvent } = useQuery({
    queryKey: ['tonight-list'],
    queryFn: async () => {
      const now = new Date();
      
      // First check if any event is marked as tonight's list
      const markedEvents = await base44.entities.Event.filter({ is_tonight_list: true });
      if (markedEvents.length > 0) {
        const markedEvent = markedEvents[0];
        const markedDate = new Date(markedEvent.date);
        
        // Only use marked event if it's today or in the future
        if (markedDate >= startOfDay(now)) {
          return markedEvent;
        }
      }
      
      // Find the closest upcoming event (today or future only)
      const allEvents = await base44.entities.Event.list('date', 100);
      const upcomingEvents = allEvents.filter(e => {
        const eventDate = new Date(e.date);
        return eventDate >= startOfDay(now);
      });
      
      if (upcomingEvents.length > 0) {
        // Sort by date ascending to get the closest event
        upcomingEvents.sort((a, b) => new Date(a.date) - new Date(b.date));
        return upcomingEvents[0];
      }
      
      return null;
    },
    enabled: !!user,
  });

  const deleteEventMutation = useMutation({
    mutationFn: (eventId) => base44.entities.Event.delete(eventId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-staff-events'] });
      queryClient.invalidateQueries({ queryKey: ['today-events'] });
      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['tonight-list'] });
      setViewingEvent(null);
      toast.success('Event deleted successfully');
    },
    onError: (error) => {
      toast.error(`Failed to delete event: ${error.message}`);
    }
  });

  const filteredEvents = allEvents.filter(event => {
    const now = new Date();
    const eventDate = new Date(event.date);
    
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      const matchesSearch = 
        event.title?.toLowerCase().includes(searchLower) ||
        event.description?.toLowerCase().includes(searchLower) ||
        event.location?.toLowerCase().includes(searchLower) ||
        event.speaker_names?.some(s => s.toLowerCase().includes(searchLower));
      
      if (!matchesSearch) return false;
    }

    if (filters.eventType !== "all" && event.event_type !== filters.eventType) {
      return false;
    }

    if (filters.category !== "all" && event.category !== filters.category) {
      return false;
    }

    if (filters.dateRange !== "all") {
      const today = startOfDay(now);
      const tomorrow = startOfDay(addDays(now, 1));
      const weekStart = startOfWeek(now);
      const weekEnd = endOfWeek(now);
      const nextWeekStart = addDays(weekStart, 7);
      const nextWeekEnd = addDays(weekEnd, 7);
      const monthStart = startOfMonth(now);
      const monthEnd = endOfMonth(now);

      switch (filters.dateRange) {
        case "today":
          if (eventDate < today || eventDate > endOfDay(today)) return false;
          break;
        case "tomorrow":
          if (eventDate < tomorrow || eventDate > endOfDay(tomorrow)) return false;
          break;
        case "this_week":
          if (eventDate < weekStart || eventDate > weekEnd) return false;
          break;
        case "next_week":
          if (eventDate < nextWeekStart || eventDate > nextWeekEnd) return false;
          break;
        case "this_month":
          if (eventDate < monthStart || eventDate > monthEnd) return false;
          break;
        case "past":
          if (eventDate >= now) return false;
          break;
      }
    }

    if (filters.location !== "all") {
      if (filters.location === "district_house" && !event.location?.toLowerCase().includes("district house")) {
        return false;
      }
      if (filters.location === "online" && event.event_type !== "online") {
        return false;
      }
      if (filters.location === "other" && (event.location?.toLowerCase().includes("district house") || event.event_type === "online")) {
        return false;
      }
    }

    return true;
  });

  const now = new Date();
  const today = startOfDay(now);
  const tomorrow = startOfDay(addDays(now, 1));
  const weekStart = startOfWeek(now);
  const weekEnd = endOfWeek(now);

  const todayEvents = allEvents.filter(e => {
    const eventDate = new Date(e.date);
    return eventDate >= today && eventDate <= endOfDay(today);
  });

  const tomorrowEvents = allEvents.filter(e => {
    const eventDate = new Date(e.date);
    return eventDate >= tomorrow && eventDate <= endOfDay(tomorrow);
  });

  const thisWeekEvents = allEvents.filter(e => {
    const eventDate = new Date(e.date);
    return eventDate >= weekStart && eventDate <= weekEnd;
  });
  
  const eventsNeedingAttention = allEvents.filter(e => {
    const eventDate = new Date(e.date);
    return eventDate >= now && (!e.eventbrite_id && !e.humanitix_id);
  });

  const upcomingEvents = allEvents.filter(e => {
    const eventDate = new Date(e.date);
    return eventDate >= now;
  }).sort((a, b) => new Date(a.date) - new Date(b.date));

  const pastEvents = allEvents.filter(e => {
    const eventDate = new Date(e.date);
    return eventDate < now;
  }).sort((a, b) => new Date(b.date) - new Date(a.date));

  const handleWidgetClick = (widgetType) => {
    setActiveWidget(widgetType);
    
    const newFilters = {
      eventType: "all",
      category: "all",
      dateRange: "all",
      location: "all"
    };

    switch (widgetType) {
      case "today":
        newFilters.dateRange = "today";
        break;
      case "tomorrow":
        newFilters.dateRange = "tomorrow";
        break;
      case "week":
        newFilters.dateRange = "this_week";
        break;
      case "tonight":
        if (tonightEvent) {
          navigate(createPageUrl("StaffTonightList"));
        }
        return;
      case "attention":
        // For 'attention', we want to filter by events needing attention directly, 
        // which is not a standard dateRange filter. 
        // We'll reset other filters and rely on the activeWidget state to potentially highlight/handle this in the future if needed.
        // For now, it just clicks, the interactive calendar would reflect the original unfiltered state unless further logic is added.
        // If the intent is to show only events needing attention, the filtering logic would need adjustment.
        // For now, it just sets activeWidget.
        break;
      default:
        setActiveWidget(null);
        return;
    }

    setFilters(newFilters);
    
    setTimeout(() => {
      calendarRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  };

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
    if (window.confirm('Are you sure you want to delete this event?')) {
      deleteEventMutation.mutate(eventId);
    }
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
      title: "Member Management",
      description: "View and sync member data",
      icon: Users,
      url: createPageUrl("StaffMembers"),
      color: "from-blue-500 to-indigo-600"
    },
    {
      title: "Venue Management",
      description: "Manage event locations and venues",
      icon: MapPin,
      url: createPageUrl("StaffVenues"),
      color: "from-teal-500 to-green-600"
    },
    {
      title: "Volunteer Management",
      description: "Manage volunteer roles, shifts & assignments",
      icon: Users,
      url: createPageUrl("StaffVolunteerManagement"),
      color: "from-indigo-500 to-purple-600"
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
      description: "Manage event volunteers and comp lists",
      icon: Users,
      url: createPageUrl("StaffVolunteers"),
      color: "from-violet-500 to-purple-600"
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
        <div className="text-[#727CFF] text-lg">Loading Staff Dashboard...</div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen pt-20 p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col sm:flex-row items-start justify-between gap-4"
          >
            <div>
              <p className="text-[#727CFF]/60 text-sm font-medium tracking-[0.15em] uppercase mb-2">Staff</p>
              <h1 className="d216-heading text-3xl font-bold text-white mb-2">D216 Dashboard</h1>
              <p className="text-white/40 text-[15px]">Event management and operations control center</p>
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

        <div className="sticky top-16 z-40 bg-[#0f0a2e]/95 backdrop-blur-md py-4 -mx-4 md:-mx-6 px-4 md:px-6 mb-4">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3 md:gap-4">
            <StatsWidget
              icon={CalendarCheck}
              title="Today"
              value={todayEvents.length}
              subtitle="events"
              color="border-[#3210FC]"
              bgColor="from-[#3210FC]/20 to-transparent"
              onClick={() => handleWidgetClick("today")}
              isActive={activeWidget === "today"}
            />

            <StatsWidget
              icon={CalendarDays}
              title="Tomorrow"
              value={tomorrowEvents.length}
              subtitle="events"
              color="border-blue-500"
              bgColor="from-blue-900/20 to-transparent"
              onClick={() => handleWidgetClick("tomorrow")}
              isActive={activeWidget === "tomorrow"}
            />

            <StatsWidget
              icon={Calendar}
              title="This Week"
              value={thisWeekEvents.length}
              subtitle="events"
              color="border-purple-500"
              bgColor="from-purple-900/20 to-transparent"
              onClick={() => handleWidgetClick("week")}
              isActive={activeWidget === "week"}
            />

            <StatsWidget
              icon={Star}
              title="Today's Event"
              value={todayEvents.length}
              subtitle={todayEvents.length > 0 ? todayEvents[0].title.substring(0, 15) + (todayEvents[0].title.length > 15 ? '...' : '') : "none"}
              color="border-yellow-500"
              bgColor="from-yellow-900/20 to-transparent"
              onClick={() => handleWidgetClick("tonight")}
              isActive={activeWidget === "tonight"}
            />

            <StatsWidget
              icon={AlertCircle}
              title="Attention"
              value={eventsNeedingAttention.length}
              subtitle="no tickets"
              color="border-orange-500"
              bgColor="from-orange-900/20 to-transparent"
              onClick={() => handleWidgetClick("attention")}
              isActive={activeWidget === "attention"}
            />
          </div>
        </div>

        <div className="mb-8">
          <SearchFilterBar
            onSearch={setSearchTerm}
            onFilterChange={setFilters}
            activeFilters={filters}
          />
        </div>

        <div className="mb-8">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="bg-white/[0.04] border border-white/[0.06] p-1 w-full grid grid-cols-3 rounded-xl">
              <TabsTrigger 
                value="tonight" 
                className="data-[state=active]:bg-[#3210FC] data-[state=active]:text-white text-white/40 rounded-lg"
              >
                <Star className="w-4 h-4 mr-2" />
                Today
              </TabsTrigger>
              <TabsTrigger 
                value="upcoming" 
                className="data-[state=active]:bg-[#3210FC] data-[state=active]:text-white text-white/40 rounded-lg"
              >
                <CalendarDays className="w-4 h-4 mr-2" />
                Upcoming ({upcomingEvents.length})
              </TabsTrigger>
              <TabsTrigger 
                value="past" 
                className="data-[state=active]:bg-[#3210FC] data-[state=active]:text-white text-white/40 rounded-lg"
              >
                <Calendar className="w-4 h-4 mr-2" />
                Past
              </TabsTrigger>
            </TabsList>

            <TabsContent value="tonight" className="mt-6">
              {tonightEvent ? (
                <Card 
                  className="bg-gradient-to-br from-yellow-500/20 to-transparent border-yellow-500/50 p-6 hover:border-yellow-500 transition-all cursor-pointer"
                  onClick={() => handleEventClick(tonightEvent)}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-3">
                        <Star className="w-6 h-6 text-yellow-500 fill-yellow-500" />
                        <h3 className="text-2xl font-bold text-white">{tonightEvent.title}</h3>
                      </div>
                      
                      <div className="space-y-2 mb-4">
                        <div className="flex items-center gap-2 text-[#727CFF]">
                          <Clock className="w-4 h-4" />
                          {format(new Date(tonightEvent.date), "EEEE, MMMM d, yyyy 'at' h:mm a")}
                        </div>
                        {tonightEvent.location && (
                          <div className="flex items-center gap-2 text-[#727CFF]">
                            <MapPin className="w-4 h-4" />
                            {tonightEvent.location}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <Badge className="bg-yellow-500 text-black capitalize">
                          {tonightEvent.event_type?.replace('_', ' ')}
                        </Badge>
                        {tonightEvent.category && (
                          <Badge variant="outline" className="border-yellow-500/50 text-yellow-400 capitalize">
                            {tonightEvent.category}
                          </Badge>
                        )}
                      </div>
                    </div>

                    <Button
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(createPageUrl("StaffTonightList"));
                      }}
                      className="bg-yellow-500 hover:bg-yellow-600 text-black"
                    >
                      Manage Event
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </div>
                </Card>
              ) : (
                <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent border-white/[0.08] p-12 text-center">
                  <Star className="w-16 h-16 text-[#727CFF] mx-auto mb-4 opacity-50" />
                  <h3 className="text-xl font-semibold text-white mb-2">No Event Selected</h3>
                  <p className="text-[#727CFF] mb-6">Select an upcoming event to set as tonight's event</p>
                  <Button
                    onClick={() => setActiveTab("upcoming")}
                    variant="outline"
                    className="border-white/[0.08] text-[#727CFF]"
                  >
                    View Upcoming Events
                  </Button>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="upcoming" className="mt-6">
              <div className="space-y-3">
                {upcomingEvents.length > 0 ? (
                  upcomingEvents.map((event) => (
                    <Card
                      key={event.id}
                      className="bg-gradient-to-br from-[#3210FC]/20 to-transparent border-white/[0.08] p-4 hover:border-[#3210FC] transition-all cursor-pointer"
                      onClick={() => handleEventClick(event)}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h3 className="text-lg font-bold text-white">{event.title}</h3>
                            {event.is_tonight_list && (
                              <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                            )}
                          </div>
                          
                          <div className="space-y-1 mb-3">
                            <div className="flex items-center gap-2 text-sm text-[#727CFF]">
                              <Clock className="w-4 h-4" />
                              {format(new Date(event.date), "MMM d, yyyy 'at' h:mm a")}
                            </div>
                            {event.location && (
                              <div className="flex items-center gap-2 text-sm text-[#727CFF]">
                                <MapPin className="w-4 h-4" />
                                {event.location}
                              </div>
                            )}
                          </div>

                          <div className="flex flex-wrap gap-2">
                            <Badge className={`capitalize ${
                              event.event_type === 'district_house' ? 'bg-blue-500' :
                              event.event_type === 'marquee' ? 'bg-purple-500' : 'bg-green-500'
                            } text-white`}>
                              {event.event_type?.replace('_', ' ')}
                            </Badge>
                            {event.category && (
                              <Badge variant="outline" className="border-white/[0.08] text-[#727CFF] capitalize">
                                {event.category}
                              </Badge>
                            )}
                          </div>
                        </div>

                        <Button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleEditEvent(event);
                          }}
                          size="sm"
                          variant="outline"
                          className="border-white/[0.08] text-[#727CFF]"
                        >
                          Edit
                        </Button>
                      </div>
                    </Card>
                  ))
                ) : (
                  <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent border-white/[0.08] p-12 text-center">
                    <CalendarDays className="w-16 h-16 text-[#727CFF] mx-auto mb-4 opacity-50" />
                    <h3 className="text-xl font-semibold text-white mb-2">No Upcoming Events</h3>
                    <p className="text-[#727CFF]">Create a new event to get started</p>
                  </Card>
                )}
              </div>
            </TabsContent>

            <TabsContent value="past" className="mt-6">
              <div className="space-y-3">
                {pastEvents.length > 0 ? (
                  pastEvents.slice(0, 20).map((event) => (
                    <Card
                      key={event.id}
                      className="bg-gradient-to-br from-gray-500/10 to-transparent border-gray-500/30 p-4 hover:border-gray-500/50 transition-all cursor-pointer opacity-75"
                      onClick={() => handleEventClick(event)}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <h3 className="text-lg font-bold text-white mb-2">{event.title}</h3>
                          
                          <div className="space-y-1 mb-3">
                            <div className="flex items-center gap-2 text-sm text-[#727CFF]">
                              <Clock className="w-4 h-4" />
                              {format(new Date(event.date), "MMM d, yyyy 'at' h:mm a")}
                            </div>
                            {event.location && (
                              <div className="flex items-center gap-2 text-sm text-[#727CFF]">
                                <MapPin className="w-4 h-4" />
                                {event.location}
                              </div>
                            )}
                          </div>

                          <div className="flex flex-wrap gap-2">
                            <Badge className="bg-gray-600 text-white capitalize">
                              {event.event_type?.replace('_', ' ')}
                            </Badge>
                            {event.category && (
                              <Badge variant="outline" className="border-gray-500/50 text-gray-400 capitalize">
                                {event.category}
                              </Badge>
                            )}
                          </div>
                        </div>

                        <Button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleEventClick(event);
                          }}
                          size="sm"
                          variant="ghost"
                          className="text-[#727CFF]"
                        >
                          View
                        </Button>
                      </div>
                    </Card>
                  ))
                ) : (
                  <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent border-white/[0.08] p-12 text-center">
                    <Calendar className="w-16 h-16 text-[#727CFF] mx-auto mb-4 opacity-50" />
                    <h3 className="text-xl font-semibold text-white mb-2">No Past Events</h3>
                    <p className="text-[#727CFF]">Past events will appear here</p>
                  </Card>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </div>

        <div className="mb-6">
          <h2 className="text-2xl font-bold text-white mb-4">Staff Tools</h2>
        </div>
        
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 md:gap-4 mb-8">
          {staffSections.map((section, index) => {
            const Icon = section.icon;
            return (
              <motion.div
                key={section.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.03 }}
              >
                <Card 
                  className="bg-gradient-to-br from-[#3210FC]/20 to-transparent border-white/[0.08] p-3 md:p-4 hover:border-[#3210FC] transition-all cursor-pointer group h-full"
                  onClick={() => navigate(section.url)}
                >
                  <div className="flex flex-col items-center text-center gap-2">
                    <div className={`p-2 md:p-3 bg-gradient-to-br ${section.color} rounded-lg`}>
                      <Icon className="w-5 h-5 md:w-6 md:h-6 text-white" />
                    </div>
                    <h3 className="text-xs md:text-sm font-semibold text-white group-hover:text-[#3210FC] transition-colors line-clamp-2">
                      {section.title}
                    </h3>
                    {section.badge && (
                      <span className="px-2 py-0.5 bg-[#3210FC] text-white text-[10px] rounded-full">
                        {section.badge}
                      </span>
                    )}
                  </div>
                </Card>
              </motion.div>
            );
          })}
        </div>
      </div>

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