
import React, { useState, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar, MapPin, Plus, Grid3x3, LayoutList, Layers, ChevronLeft, ChevronRight, Edit, Ticket, CheckCircle } from "lucide-react";
import { format } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { toast } from "sonner";

import EventDetailsModal from "../components/events/EventDetailsModal";
import EventFormModal from "../components/events/EventFormModal";

export default function Events() {
  const [selectedType, setSelectedType] = useState("all");
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [showPast, setShowPast] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [viewMode, setViewMode] = useState("grid");
  const [carouselIndex, setCarouselIndex] = useState(0);
  const [editingEvent, setEditingEvent] = useState(null);
  const touchStartX = useRef(0);
  const touchEndX = useRef(0);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: events, isLoading } = useQuery({
    queryKey: ['events'],
    queryFn: () => base44.entities.Event.list("-date"),
    initialData: [],
  });

  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: () => base44.auth.me().catch(() => null),
  });

  const { data: allRsvps } = useQuery({
    queryKey: ['all-rsvps'],
    queryFn: async () => {
      if (!user) return [];
      return base44.entities.RSVP.filter({ user_email: user.email, status: 'going' });
    },
    enabled: !!user,
    initialData: [],
  });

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
            await base44.functions.invoke('sendEmail', {
              type: 'rsvp_confirmation',
              data: {
                recipient_email: user.email,
                user_name: user.full_name,
                event_title: event.title,
                event_date: format(new Date(event.date), "EEEE, MMMM d, yyyy 'at' h:mm a"),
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

  const isAdmin = user?.role === 'admin';

  const filteredEvents = selectedType === "all" 
    ? events 
    : events.filter(event => event.event_type === selectedType);

  const upcomingEvents = filteredEvents.filter(e => new Date(e.date) >= new Date());
  const pastEvents = filteredEvents.filter(e => new Date(e.date) < new Date());
  const displayEvents = showPast ? pastEvents : upcomingEvents;

  const handlePrevSlide = () => {
    setCarouselIndex((prev) => (prev === 0 ? displayEvents.length - 1 : prev - 1));
  };

  const handleNextSlide = () => {
    setCarouselIndex((prev) => (prev === displayEvents.length - 1 ? 0 : prev + 1));
  };

  // Touch handlers for swipe
  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchMove = (e) => {
    touchEndX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (touchStartX.current - touchEndX.current > 50) {
      handleNextSlide();
    }
    if (touchEndX.current - touchStartX.current > 50) {
      handlePrevSlide();
    }
  };

  const handleRSVP = (e, event) => {
    e.stopPropagation();
    if (!user) {
      base44.auth.redirectToLogin(window.location.pathname);
      return;
    }
    rsvpMutation.mutate({ eventId: event.id, status: 'going' });
  };

  const handleEditClick = (e, event) => {
    e.stopPropagation();
    setEditingEvent(event);
  };

  const isRSVPed = (eventId) => {
    return allRsvps.some(r => r.event_id === eventId);
  };

  const typeColors = {
    district_house: "from-blue-500 to-cyan-600",
    marquee: "from-purple-500 to-pink-600",
    online: "from-indigo-500 to-purple-600"
  };

  const typeLabels = {
    district_house: "The District House",
    marquee: "Marquee Event",
    online: "Online Event"
  };

  React.useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 768) {
        setViewMode("carousel");
      } else {
        setViewMode("grid");
      }
    };
    
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <div className="pb-6">
      <div className="px-4 pt-6 pb-4">
        <div className="flex justify-between items-start mb-4">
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

        {displayEvents.length > 0 && (
          <div className="text-center mb-4">
            <div className="inline-flex items-center gap-2 bg-[#3210FC]/20 border border-[#3210FC]/50 rounded-full px-4 py-2">
              <span className="text-[#3210FC] font-bold text-lg">
                {String(viewMode === "carousel" ? carouselIndex + 1 : 1).padStart(2, '0')}
              </span>
              <span className="text-[#727CFF]">/</span>
              <span className="text-[#727CFF] font-medium">
                {String(displayEvents.length).padStart(2, '0')}
              </span>
              <span className="text-[#727CFF] text-sm ml-2">
                {showPast ? 'past' : 'upcoming'} events
              </span>
            </div>
          </div>
        )}
      </div>

      <div className="px-4 mb-4 flex justify-center gap-2 flex-wrap">
        <Button
          onClick={() => setViewMode("grid")}
          variant={viewMode === "grid" ? "default" : "outline"}
          size="sm"
          className={viewMode === "grid" 
            ? "bg-[#3210FC] text-white hover:bg-[#3210FC]/90" 
            : "border-[#3210FC]/50 text-[#727CFF] hover:bg-[#3210FC]/10"
          }
        >
          <Grid3x3 className="w-4 h-4 mr-2" />
          Grid
        </Button>
        <Button
          onClick={() => setViewMode("list")}
          variant={viewMode === "list" ? "default" : "outline"}
          size="sm"
          className={viewMode === "list" 
            ? "bg-[#3210FC] text-white hover:bg-[#3210FC]/90" 
            : "border-[#3210FC]/50 text-[#727CFF] hover:bg-[#3210FC]/10"
          }
        >
          <LayoutList className="w-4 h-4 mr-2" />
          List
        </Button>
        <Button
          onClick={() => setViewMode("carousel")}
          variant={viewMode === "carousel" ? "default" : "outline"}
          size="sm"
          className={viewMode === "carousel" 
            ? "bg-[#3210FC] text-white hover:bg-[#3210FC]/90" 
            : "border-[#3210FC]/50 text-[#727CFF] hover:bg-[#3210FC]/10"
          }
        >
          <Layers className="w-4 h-4 mr-2" />
          Carousel
        </Button>
      </div>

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

      {/* Carousel View */}
      {viewMode === "carousel" && displayEvents.length > 0 && (
        <div className="px-4 mb-8">
          <div 
            className="relative"
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={carouselIndex}
                initial={{ opacity: 0, x: 100 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -100 }}
                transition={{ duration: 0.3 }}
                onClick={() => setSelectedEvent(displayEvents[carouselIndex])}
                className="cursor-pointer"
              >
                <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/50 overflow-hidden relative">
                  {isAdmin && (
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={(e) => handleEditClick(e, displayEvents[carouselIndex])}
                      className="absolute top-2 right-2 z-10 bg-black/50 hover:bg-black/70 text-white h-8 w-8"
                    >
                      <Edit className="w-4 h-4" />
                    </Button>
                  )}
                  {displayEvents[carouselIndex].image_url && (
                    <div className="relative h-64 overflow-hidden">
                      <img 
                        src={displayEvents[carouselIndex].image_url}
                        alt={displayEvents[carouselIndex].title}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#20124D] via-transparent to-transparent" />
                      <Badge className={`absolute top-3 right-3 bg-gradient-to-r ${typeColors[displayEvents[carouselIndex].event_type]} text-white border-0`}>
                        {typeLabels[displayEvents[carouselIndex].event_type]}
                      </Badge>
                    </div>
                  )}
                  <div className="p-4">
                    <h3 className="text-xl font-bold text-white mb-3">
                      {displayEvents[carouselIndex].title}
                    </h3>
                    <div className="space-y-2 mb-4">
                      <div className="flex items-center gap-2 text-sm text-[#727CFF]">
                        <Calendar className="w-4 h-4" />
                        {format(new Date(displayEvents[carouselIndex].date), "EEEE, MMMM d • h:mm a")}
                      </div>
                      {displayEvents[carouselIndex].location && (
                        <div className="flex items-center gap-2 text-sm text-[#727CFF]">
                          <MapPin className="w-4 h-4" />
                          {displayEvents[carouselIndex].location}
                        </div>
                      )}
                    </div>
                    {displayEvents[carouselIndex].description && (
                      <p className="text-[#FEFEFE] text-sm line-clamp-3 mb-4">
                        {displayEvents[carouselIndex].description}
                      </p>
                    )}
                    <div className="flex gap-2">
                      {!showPast && (
                        isRSVPed(displayEvents[carouselIndex].id) ? (
                          <Button 
                            className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedEvent(displayEvents[carouselIndex]);
                            }}
                          >
                            <CheckCircle className="w-4 h-4 mr-2" />
                            You're Going
                          </Button>
                        ) : (
                          <Button 
                            onClick={(e) => handleRSVP(e, displayEvents[carouselIndex])}
                            className="flex-1 bg-[#3210FC] hover:bg-[#3210FC]/90 text-white"
                            disabled={rsvpMutation.isPending}
                          >
                            <Ticket className="w-4 h-4 mr-2" />
                            RSVP
                          </Button>
                        )
                      )}
                      <Button 
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedEvent(displayEvents[carouselIndex]);
                        }}
                        variant="outline"
                        className="flex-1 border-[#3210FC]/50 text-[#727CFF]"
                      >
                        View Details
                      </Button>
                    </div>
                  </div>
                </Card>
              </motion.div>
            </AnimatePresence>

            {displayEvents.length > 1 && (
              <>
                <Button
                  onClick={handlePrevSlide}
                  size="icon"
                  className="absolute left-2 top-1/2 -translate-y-1/2 bg-[#20124D]/80 hover:bg-[#3210FC] text-white border border-[#3210FC]/50"
                >
                  <ChevronLeft className="w-5 h-5" />
                </Button>
                <Button
                  onClick={handleNextSlide}
                  size="icon"
                  className="absolute right-2 top-1/2 -translate-y-1/2 bg-[#20124D]/80 hover:bg-[#3210FC] text-white border border-[#3210FC]/50"
                >
                  <ChevronRight className="w-5 h-5" />
                </Button>
              </>
            )}
          </div>

          {displayEvents.length > 1 && (
            <div className="flex justify-center gap-2 mt-4">
              {displayEvents.map((_, index) => (
                <button
                  key={index}
                  onClick={() => setCarouselIndex(index)}
                  className={`h-2 rounded-full transition-all ${
                    index === carouselIndex 
                      ? "w-8 bg-[#3210FC]" 
                      : "w-2 bg-[#727CFF]/50"
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Grid View */}
      {viewMode === "grid" && displayEvents.length > 0 && (
        <div className="px-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          {displayEvents.map((event, index) => (
            <motion.div
              key={event.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
            >
              <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/50 overflow-hidden cursor-pointer hover:border-[#3210FC] transition-all relative">
                {isAdmin && (
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={(e) => handleEditClick(e, event)}
                    className="absolute top-2 right-2 z-10 bg-black/50 hover:bg-black/70 text-white h-8 w-8"
                  >
                    <Edit className="w-4 h-4" />
                  </Button>
                )}
                {event.image_url && (
                  <div className="relative h-40 overflow-hidden" onClick={() => setSelectedEvent(event)}>
                    <img 
                      src={event.image_url}
                      alt={event.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#20124D] to-transparent" />
                    <Badge className={`absolute top-2 right-2 bg-gradient-to-r ${typeColors[event.event_type]} text-white border-0 text-xs`}>
                      {event.event_type === 'district_house' ? 'TDH' : event.event_type === 'marquee' ? 'Marquee' : 'Online'}
                    </Badge>
                  </div>
                )}
                <div className="p-3">
                  <h3 className="font-semibold text-white text-sm mb-2 line-clamp-2 cursor-pointer" onClick={() => setSelectedEvent(event)}>{event.title}</h3>
                  <div className="flex items-center gap-2 text-xs text-[#727CFF] mb-3">
                    <Calendar className="w-3 h-3" />
                    {format(new Date(event.date), "MMM d • h:mm a")}
                  </div>
                  <div className="flex gap-2">
                    {!showPast && (
                      isRSVPed(event.id) ? (
                        <Button 
                          size="sm"
                          className="flex-1 bg-green-600 hover:bg-green-700 text-white text-xs h-8"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedEvent(event);
                          }}
                        >
                          <CheckCircle className="w-3 h-3 mr-1" />
                          Going
                        </Button>
                      ) : (
                        <Button 
                          size="sm"
                          onClick={(e) => handleRSVP(e, event)}
                          className="flex-1 bg-[#3210FC] hover:bg-[#3210FC]/90 text-white text-xs h-8"
                          disabled={rsvpMutation.isPending}
                        >
                          <Ticket className="w-3 h-3 mr-1" />
                          RSVP
                        </Button>
                      )
                    )}
                    <Button 
                      size="sm"
                      variant="outline"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedEvent(event);
                      }}
                      className={`${!showPast ? 'flex-1' : 'w-full'} border-[#3210FC]/50 text-[#727CFF] hover:bg-[#3210FC]/10 text-xs h-8`}
                    >
                      Details
                    </Button>
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      {/* List View */}
      {viewMode === "list" && displayEvents.length > 0 && (
        <div className="px-4 space-y-3">
          {displayEvents.map((event, index) => (
            <motion.div
              key={event.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
            >
              <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/50 overflow-hidden cursor-pointer hover:border-[#3210FC] transition-all relative">
                {isAdmin && (
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={(e) => handleEditClick(e, event)}
                    className="absolute top-2 right-2 z-10 bg-black/50 hover:bg-black/70 text-white h-8 w-8"
                  >
                    <Edit className="w-4 h-4" />
                  </Button>
                )}
                <div className="flex gap-3 p-3">
                  {event.image_url && (
                    <div className="w-24 h-24 rounded-lg overflow-hidden flex-shrink-0 cursor-pointer" onClick={() => setSelectedEvent(event)}>
                      <img src={event.image_url} alt={event.title} className="w-full h-full object-cover" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <h3 className="font-semibold text-white text-sm line-clamp-2 flex-1 cursor-pointer" onClick={() => setSelectedEvent(event)}>{event.title}</h3>
                      <Badge className={`bg-gradient-to-r ${typeColors[event.event_type]} text-white border-0 text-xs flex-shrink-0`}>
                        {event.event_type === 'district_house' ? 'TDH' : event.event_type === 'marquee' ? 'Marquee' : 'Online'}
                      </Badge>
                    </div>
                    <div className="space-y-1 mb-2">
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
                    <div className="flex gap-2">
                      {!showPast && (
                        isRSVPed(event.id) ? (
                          <Button 
                            size="sm"
                            className="bg-green-600 hover:bg-green-700 text-white text-xs h-7"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedEvent(event);
                            }}
                          >
                            <CheckCircle className="w-3 h-3 mr-1" />
                            Going
                          </Button>
                        ) : (
                          <Button 
                            size="sm"
                            onClick={(e) => handleRSVP(e, event)}
                            className="bg-[#3210FC] hover:bg-[#3210FC]/90 text-white text-xs h-7"
                            disabled={rsvpMutation.isPending}
                          >
                            <Ticket className="w-3 h-3 mr-1" />
                            RSVP
                          </Button>
                        )
                      )}
                      <Button 
                        size="sm"
                        variant="outline"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedEvent(event);
                        }}
                        className="border-[#3210FC]/50 text-[#727CFF] hover:bg-[#3210FC]/10 text-xs h-7"
                      >
                        Details
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      {displayEvents.length === 0 && !isLoading && (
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

      {editingEvent && (
        <EventFormModal
          event={editingEvent}
          onClose={() => setEditingEvent(null)}
        />
      )}
    </div>
  );
}
