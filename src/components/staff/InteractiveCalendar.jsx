import React, { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ChevronLeft, ChevronRight, Calendar, Clock, MapPin, Users, Edit, Trash2, Star } from "lucide-react";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isSameMonth, addMonths, subMonths, startOfWeek, endOfWeek } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";

export default function InteractiveCalendar({ events, onEventClick, onEditEvent, onDeleteEvent }) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(null);

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const calendarStart = startOfWeek(monthStart);
  const calendarEnd = endOfWeek(monthEnd);
  const calendarDays = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

  const getEventsForDay = (day) => {
    return events.filter(event => {
      const eventDate = new Date(event.date);
      return isSameDay(eventDate, day);
    });
  };

  const handlePrevMonth = () => setCurrentMonth(subMonths(currentMonth, 1));
  const handleNextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));
  const handleToday = () => setCurrentMonth(new Date());

  const selectedDayEvents = selectedDate ? getEventsForDay(selectedDate) : [];

  const eventTypeColors = {
    district_house: "bg-blue-500",
    marquee: "bg-purple-500",
    online: "bg-green-500"
  };

  return (
    <div className="space-y-4">
      <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent border-[#3210FC]/50 p-6">
        {/* Calendar Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-white">
              {format(currentMonth, "MMMM yyyy")}
            </h2>
            <p className="text-sm text-[#727CFF]">Click on any date to view events</p>
          </div>
          <div className="flex gap-2">
            <Button
              onClick={handleToday}
              variant="outline"
              size="sm"
              className="border-[#3210FC]/50 text-[#727CFF] hover:bg-[#3210FC]/10"
            >
              Today
            </Button>
            <Button
              onClick={handlePrevMonth}
              variant="outline"
              size="sm"
              className="border-[#3210FC]/50 text-[#727CFF] hover:bg-[#3210FC]/10"
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <Button
              onClick={handleNextMonth}
              variant="outline"
              size="sm"
              className="border-[#3210FC]/50 text-[#727CFF] hover:bg-[#3210FC]/10"
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Calendar Grid */}
        <div className="grid grid-cols-7 gap-2">
          {/* Day Headers */}
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
            <div key={day} className="text-center text-sm font-medium text-[#727CFF] py-2">
              {day}
            </div>
          ))}

          {/* Calendar Days */}
          {calendarDays.map((day, idx) => {
            const dayEvents = getEventsForDay(day);
            const isCurrentMonth = isSameMonth(day, currentMonth);
            const isToday = isSameDay(day, new Date());
            const isSelected = selectedDate && isSameDay(day, selectedDate);

            return (
              <motion.button
                key={idx}
                onClick={() => setSelectedDate(day)}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className={`
                  min-h-[80px] p-2 rounded-lg border-2 transition-all
                  ${isCurrentMonth ? 'text-white' : 'text-[#727CFF]/40'}
                  ${isToday ? 'border-yellow-500 bg-yellow-500/10' : 'border-[#3210FC]/30'}
                  ${isSelected ? 'border-[#3210FC] bg-[#3210FC]/20' : ''}
                  ${dayEvents.length > 0 ? 'hover:border-[#3210FC] hover:bg-[#3210FC]/10' : 'hover:border-[#3210FC]/50'}
                `}
              >
                <div className="text-right text-sm font-medium mb-1">
                  {format(day, 'd')}
                </div>
                {dayEvents.length > 0 && (
                  <div className="space-y-1">
                    {dayEvents.slice(0, 2).map((event) => (
                      <div
                        key={event.id}
                        className={`w-full h-1 rounded ${eventTypeColors[event.event_type] || 'bg-gray-500'}`}
                      />
                    ))}
                    {dayEvents.length > 2 && (
                      <p className="text-xs text-[#727CFF]">+{dayEvents.length - 2}</p>
                    )}
                  </div>
                )}
              </motion.button>
            );
          })}
        </div>

        {/* Legend */}
        <div className="flex flex-wrap gap-4 mt-6 pt-4 border-t border-[#3210FC]/30">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded bg-blue-500" />
            <span className="text-xs text-[#727CFF]">District House</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded bg-purple-500" />
            <span className="text-xs text-[#727CFF]">Marquee</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded bg-green-500" />
            <span className="text-xs text-[#727CFF]">Online</span>
          </div>
        </div>
      </Card>

      {/* Selected Date Events */}
      <AnimatePresence>
        {selectedDate && selectedDayEvents.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent border-[#3210FC]/50 p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold text-white">
                  Events on {format(selectedDate, "MMMM d, yyyy")}
                </h3>
                <Button
                  onClick={() => setSelectedDate(null)}
                  variant="ghost"
                  size="sm"
                  className="text-[#727CFF]"
                >
                  Close
                </Button>
              </div>

              <div className="space-y-3">
                {selectedDayEvents.map((event) => (
                  <Card
                    key={event.id}
                    className="bg-gradient-to-br from-[#3210FC]/30 to-transparent border-[#3210FC]/50 p-4 hover:border-[#3210FC] transition-all cursor-pointer"
                    onClick={() => onEventClick(event)}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h4 className="text-lg font-bold text-white">{event.title}</h4>
                          {event.is_tonight_list && (
                            <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                          )}
                        </div>
                        
                        <div className="space-y-1 text-sm">
                          <div className="flex items-center gap-2 text-[#727CFF]">
                            <Clock className="w-4 h-4" />
                            {format(new Date(event.date), "h:mm a")}
                          </div>
                          
                          {event.location && (
                            <div className="flex items-center gap-2 text-[#727CFF]">
                              <MapPin className="w-4 h-4" />
                              {event.location}
                            </div>
                          )}

                          {event.max_attendees && (
                            <div className="flex items-center gap-2 text-[#727CFF]">
                              <Users className="w-4 h-4" />
                              Max {event.max_attendees} attendees
                            </div>
                          )}
                        </div>

                        <div className="flex flex-wrap gap-2 mt-3">
                          <Badge className={`${eventTypeColors[event.event_type]} text-white capitalize`}>
                            {event.event_type?.replace('_', ' ')}
                          </Badge>
                          {event.category && (
                            <Badge variant="outline" className="border-[#3210FC]/50 text-[#727CFF] capitalize">
                              {event.category}
                            </Badge>
                          )}
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <Button
                          onClick={(e) => {
                            e.stopPropagation();
                            onEditEvent(event);
                          }}
                          size="sm"
                          variant="outline"
                          className="border-[#3210FC]/50 text-[#727CFF] hover:bg-[#3210FC]/10"
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (confirm('Delete this event?')) {
                              onDeleteEvent(event.id);
                            }
                          }}
                          size="sm"
                          variant="outline"
                          className="border-red-500/50 text-red-400 hover:bg-red-900/30"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>

                    {event.description && (
                      <p className="text-sm text-[#FEFEFE] mt-3 line-clamp-2">
                        {event.description}
                      </p>
                    )}
                  </Card>
                ))}
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}