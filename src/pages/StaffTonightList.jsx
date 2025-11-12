import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { 
  ArrowLeft, Search, Users, Star, Gift, UserCheck, 
  Calendar, MapPin, Clock, AlertCircle
} from "lucide-react";
import { format } from "date-fns";
import { motion } from "framer-motion";

export default function StaffTonightList() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");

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

  const { data: tonightEvent } = useQuery({
    queryKey: ['tonight-event'],
    queryFn: async () => {
      const events = await base44.entities.Event.filter({ is_tonight_list: true });
      return events[0] || null;
    },
    initialData: null,
  });

  const { data: volunteers } = useQuery({
    queryKey: ['tonight-volunteers', tonightEvent?.id],
    queryFn: () => base44.entities.Volunteer.filter({ event_id: tonightEvent.id }),
    initialData: [],
    enabled: !!tonightEvent,
  });

  const { data: comps } = useQuery({
    queryKey: ['tonight-comps', tonightEvent?.id],
    queryFn: () => base44.entities.Comp.filter({ event_id: tonightEvent.id }),
    initialData: [],
    enabled: !!tonightEvent,
  });

  const { data: rsvps } = useQuery({
    queryKey: ['tonight-rsvps', tonightEvent?.id],
    queryFn: () => base44.entities.RSVP.filter({ event_id: tonightEvent.id, status: 'going' }),
    initialData: [],
    enabled: !!tonightEvent,
  });

  const { data: guestEntries } = useQuery({
    queryKey: ['tonight-guests', tonightEvent?.id],
    queryFn: () => base44.entities.GuestEntry.filter({ event_id: tonightEvent.id }),
    initialData: [],
    enabled: !!tonightEvent,
  });

  const { data: members } = useQuery({
    queryKey: ['all-members'],
    queryFn: () => base44.entities.Member.list(),
    initialData: [],
  });

  if (!user) {
    return null;
  }

  if (!tonightEvent) {
    return (
      <div className="min-h-screen p-6">
        <div className="max-w-4xl mx-auto">
          <Button
            variant="ghost"
            onClick={() => navigate(createPageUrl("StaffDashboard"))}
            className="text-[#727CFF] hover:text-white mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Button>
          <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent border-[#3210FC]/50 p-12 text-center">
            <AlertCircle className="w-16 h-16 text-[#727CFF] mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-white mb-3">No Event Selected</h2>
            <p className="text-[#727CFF] mb-6">
              Please select an event as "Tonight's List" from Event Management
            </p>
            <Button 
              onClick={() => navigate(createPageUrl("StaffEvents"))}
              className="bg-[#3210FC] hover:bg-[#3210FC]/90 text-white"
            >
              Go to Event Management
            </Button>
          </Card>
        </div>
      </div>
    );
  }

  // Get member data for RSVPs
  const getMemberForEmail = (email) => {
    return members.find(m => m.created_by === email);
  };

  // Separate member RSVPs from Eventbrite RSVPs
  const memberRsvps = rsvps.filter(r => {
    const member = getMemberForEmail(r.user_email);
    return member && member.membership_tier;
  });

  const eventbriteRsvps = rsvps.filter(r => {
    const member = getMemberForEmail(r.user_email);
    return !member || !member.membership_tier;
  });

  // Filter lists based on search
  const filterBySearch = (list, nameField, emailField = 'email') => {
    if (!searchQuery) return list;
    const query = searchQuery.toLowerCase();
    return list.filter(item => 
      item[nameField]?.toLowerCase().includes(query) ||
      item[emailField]?.toLowerCase().includes(query)
    );
  };

  const filteredVolunteers = filterBySearch(volunteers, 'name');
  const filteredComps = filterBySearch(comps, 'name');
  const filteredMemberRsvps = filterBySearch(memberRsvps, 'user_name', 'user_email');
  const filteredEventbriteRsvps = filterBySearch(eventbriteRsvps, 'user_name', 'user_email');
  const filteredGuests = filterBySearch(guestEntries, 'guest_name');

  const totalCount = volunteers.length + comps.length + memberRsvps.length + eventbriteRsvps.length + guestEntries.length;
  const checkedInCount = 
    volunteers.filter(v => v.status === 'checked_in').length +
    comps.filter(c => c.status === 'checked_in').length +
    rsvps.filter(r => r.status === 'going').length + // Simplified - would need check-in tracking
    guestEntries.length; // All guests are checked in by definition

  return (
    <div className="min-h-screen p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <Button
            variant="ghost"
            onClick={() => navigate(createPageUrl("StaffDashboard"))}
            className="text-[#727CFF] hover:text-white mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Button>
          <h1 className="text-3xl font-bold text-white mb-2">Tonight's List</h1>
        </div>

        {/* Event Info Card */}
        <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent border-[#3210FC]/50 p-6 mb-6">
          <div className="flex justify-between items-start">
            <div>
              <h2 className="text-2xl font-bold text-white mb-3">{tonightEvent.title}</h2>
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-[#FEFEFE]">
                  <Calendar className="w-4 h-4 text-[#727CFF]" />
                  {format(new Date(tonightEvent.date), "EEEE, MMMM d, yyyy")}
                </div>
                <div className="flex items-center gap-2 text-[#FEFEFE]">
                  <Clock className="w-4 h-4 text-[#727CFF]" />
                  {format(new Date(tonightEvent.date), "h:mm a")}
                </div>
                {tonightEvent.location && (
                  <div className="flex items-center gap-2 text-[#FEFEFE]">
                    <MapPin className="w-4 h-4 text-[#727CFF]" />
                    {tonightEvent.location}
                  </div>
                )}
              </div>
            </div>
            <div className="text-right">
              <div className="text-3xl font-bold text-white">{totalCount}</div>
              <div className="text-sm text-[#727CFF]">Total on List</div>
              <div className="text-lg font-semibold text-green-400 mt-2">{checkedInCount}</div>
              <div className="text-xs text-green-300">Checked In</div>
            </div>
          </div>
        </Card>

        {/* Search Bar */}
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-[#727CFF]" />
            <Input
              placeholder="Search by name or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-[#3210FC]/20 border-[#3210FC]/50 text-white placeholder:text-[#727CFF] text-lg py-6"
            />
          </div>
        </div>

        {/* Tabs for Different Lists */}
        <Tabs defaultValue="all" className="space-y-6">
          <TabsList className="bg-[#3210FC]/20 border border-[#3210FC]/50 grid grid-cols-6 w-full">
            <TabsTrigger value="all">All ({totalCount})</TabsTrigger>
            <TabsTrigger value="volunteers">Volunteers ({volunteers.length})</TabsTrigger>
            <TabsTrigger value="comps">Comps ({comps.length})</TabsTrigger>
            <TabsTrigger value="members">Members ({memberRsvps.length})</TabsTrigger>
            <TabsTrigger value="guests">Guests ({guestEntries.length})</TabsTrigger>
            <TabsTrigger value="eventbrite">Eventbrite ({eventbriteRsvps.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="space-y-3">
            {renderListSection("Volunteers", filteredVolunteers, UserCheck, "volunteer")}
            {renderListSection("Comps", filteredComps, Gift, "comp")}
            {renderListSection("Members", filteredMemberRsvps, Users, "member")}
            {renderListSection("Member Guests", filteredGuests, Users, "guest")}
            {renderListSection("Eventbrite", filteredEventbriteRsvps, Star, "eventbrite")}
          </TabsContent>

          <TabsContent value="volunteers">
            {renderList(filteredVolunteers, UserCheck, "volunteer")}
          </TabsContent>

          <TabsContent value="comps">
            {renderList(filteredComps, Gift, "comp")}
          </TabsContent>

          <TabsContent value="members">
            {renderList(filteredMemberRsvps, Users, "member")}
          </TabsContent>

          <TabsContent value="guests">
            {renderList(filteredGuests, Users, "guest")}
          </TabsContent>

          <TabsContent value="eventbrite">
            {renderList(filteredEventbriteRsvps, Star, "eventbrite")}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );

  function renderListSection(title, items, Icon, type) {
    if (items.length === 0) return null;
    return (
      <div className="mb-6">
        <h3 className="text-xl font-bold text-white mb-3 flex items-center gap-2">
          <Icon className="w-5 h-5" />
          {title}
        </h3>
        {renderList(items, Icon, type)}
      </div>
    );
  }

  function renderList(items, Icon, type) {
    if (items.length === 0) {
      return (
        <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent border-[#3210FC]/50 p-8 text-center">
          <p className="text-[#727CFF]">No {type}s on the list</p>
        </Card>
      );
    }

    return (
      <div className="grid gap-3">
        {items.map((item, index) => (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.02 }}
          >
            <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent border-[#3210FC]/50 p-4 hover:border-[#3210FC] transition-all">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-[#3210FC]/20 rounded-lg">
                    <Icon className="w-5 h-5 text-[#3210FC]" />
                  </div>
                  <div>
                    <p className="text-white font-semibold">
                      {type === 'guest' ? item.guest_name : 
                       type === 'member' || type === 'eventbrite' ? item.user_name :
                       item.name}
                    </p>
                    <p className="text-[#727CFF] text-sm">
                      {type === 'guest' ? `Guest of ${item.member_name}` :
                       type === 'member' || type === 'eventbrite' ? item.user_email :
                       item.email}
                    </p>
                    {type === 'member' && (
                      <div className="flex items-center gap-2 mt-1">
                        {(() => {
                          const member = getMemberForEmail(item.user_email);
                          if (member) {
                            return (
                              <>
                                <Badge className="bg-[#3210FC] text-white text-xs capitalize">
                                  {member.membership_tier}
                                </Badge>
                                <span className="text-green-400 text-xs">
                                  {member.guests_remaining} guests left
                                </span>
                              </>
                            );
                          }
                          return null;
                        })()}
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {item.status === 'checked_in' ? (
                    <Badge className="bg-green-600 text-white">Checked In</Badge>
                  ) : (
                    <Button
                      onClick={() => navigate(createPageUrl("StaffCheckIn"))}
                      size="sm"
                      className="bg-[#3210FC] hover:bg-[#3210FC]/90 text-white"
                    >
                      Check In
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          </motion.div>
        ))}
      </div>
    );
  }
}