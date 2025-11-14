
import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { 
  ArrowLeft, Search, CheckCircle, Users, Gift, 
  Star, UserCheck, AlertCircle, QrCode, Hash
} from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";

export default function StaffCheckIn() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [pinInput, setPinInput] = useState("");
  const [checkInMethod, setCheckInMethod] = useState("search"); // search, pin, qr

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
    queryKey: ['checkin-volunteers', tonightEvent?.id],
    queryFn: () => base44.entities.Volunteer.filter({ event_id: tonightEvent.id }),
    initialData: [],
    enabled: !!tonightEvent,
  });

  const { data: comps } = useQuery({
    queryKey: ['checkin-comps', tonightEvent?.id],
    queryFn: () => base44.entities.Comp.filter({ event_id: tonightEvent.id }),
    initialData: [],
    enabled: !!tonightEvent,
  });

  const { data: rsvps } = useQuery({
    queryKey: ['checkin-rsvps', tonightEvent?.id],
    queryFn: () => base44.entities.RSVP.filter({ event_id: tonightEvent.id, status: 'going' }),
    initialData: [],
    enabled: !!tonightEvent,
  });

  const { data: members } = useQuery({
    queryKey: ['all-members'],
    queryFn: () => base44.entities.Member.list(),
    initialData: [],
  });

  const checkInVolunteerMutation = useMutation({
    mutationFn: (id) => base44.entities.Volunteer.update(id, { 
      status: 'checked_in',
      check_in_time: new Date().toISOString()
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['checkin-volunteers'] });
      queryClient.invalidateQueries({ queryKey: ['tonight-volunteers'] }); // Added
      toast.success('Volunteer checked in!');
      setSearchQuery(""); // Added
    },
  });

  const checkInCompMutation = useMutation({
    mutationFn: (id) => base44.entities.Comp.update(id, { 
      status: 'checked_in',
      check_in_time: new Date().toISOString()
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['checkin-comps'] });
      queryClient.invalidateQueries({ queryKey: ['tonight-comps'] }); // Added
      toast.success('Comp checked in!');
      setSearchQuery(""); // Added
    },
  });

  const checkInGuestMutation = useMutation({
    mutationFn: async ({ memberEmail, guestName }) => {
      // Get member to check guest allowance
      const member = members.find(m => m.created_by === memberEmail);
      
      if (!member || member.guests_remaining <= 0) {
        throw new Error('No guest passes remaining for this member');
      }

      // Create guest entry
      const guestEntry = await base44.entities.GuestEntry.create({
        event_id: tonightEvent.id,
        member_email: memberEmail,
        member_name: member.created_by, // This would ideally be full name
        guest_name: guestName,
        check_in_time: new Date().toISOString(),
        status: 'checked_in'
      });

      // Decrement guest allowance
      await base44.entities.Member.update(member.id, {
        guests_remaining: member.guests_remaining - 1
      });

      return guestEntry;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-members'] });
      queryClient.invalidateQueries({ queryKey: ['tonight-guests'] });
      toast.success('Guest checked in! Guest pass deducted.');
      setSearchQuery(""); // Added
    },
    onError: (error) => {
      toast.error(error.message);
    }
  });

  const createCheckInRecordMutation = useMutation({
    mutationFn: (rsvpId) => {
      const rsvp = rsvps.find(r => r.id === rsvpId);
      return base44.entities.EventCheckIn.create({
        event_id: tonightEvent.id,
        user_email: rsvp.user_email,
        user_name: rsvp.user_name,
        check_in_time: new Date().toISOString(),
        check_in_method: checkInMethod === 'pin' ? 'manual' : checkInMethod === 'qr' ? 'qr_code' : 'manual'
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries();
      toast.success('Member/Attendee checked in!');
      setPinInput("");
      setSearchQuery(""); // Added
    },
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

  // PIN check-in
  const handlePinCheckIn = () => {
    if (!pinInput || pinInput.length !== 5) {
      toast.error('Please enter a valid 5-digit PIN');
      return;
    }

    const rsvp = rsvps.find(r => r.pin === pinInput);
    if (rsvp) {
      createCheckInRecordMutation.mutate(rsvp.id);
    } else {
      toast.error('Invalid PIN. Please try again.');
    }
  };

  // Filter by search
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

  return (
    <div className="min-h-screen p-4 md:p-6"> {/* Updated padding */}
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <Button
            variant="ghost"
            onClick={() => navigate(createPageUrl("StaffDashboard"))}
            className="text-[#727CFF] hover:text-white mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Button>
          <h1 className="text-3xl font-bold text-white mb-2">Check-In Station</h1>
          <p className="text-[#727CFF]">{tonightEvent.title}</p>
        </div>

        {/* Check-In Method Tabs */}
        <Tabs value={checkInMethod} onValueChange={setCheckInMethod} className="mb-6">
          <TabsList className="bg-[#3210FC]/20 border border-[#3210FC]/50 grid grid-cols-3 w-full">
            <TabsTrigger value="search">
              <Search className="w-4 h-4 mr-2" />
              Search
            </TabsTrigger>
            <TabsTrigger value="pin">
              <Hash className="w-4 h-4 mr-2" />
              PIN Entry
            </TabsTrigger>
            <TabsTrigger value="qr">
              <QrCode className="w-4 h-4 mr-2" />
              QR Code
            </TabsTrigger>
          </TabsList>

          {/* Search Method */}
          <TabsContent value="search" className="space-y-6 mt-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-[#727CFF]" />
              <Input
                placeholder="Search by name or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 bg-[#3210FC]/20 border-[#3210FC]/50 text-white placeholder:text-[#727CFF] text-lg py-6"
              />
            </div>

            {/* Volunteers */}
            {filteredVolunteers.length > 0 && (
              <div>
                <h3 className="text-lg font-bold text-white mb-3 flex items-center gap-2">
                  <UserCheck className="w-5 h-5" />
                  Volunteers ({filteredVolunteers.length})
                </h3>
                <div className="space-y-2">
                  {filteredVolunteers.map(v => (
                    <Card key={v.id} className="bg-gradient-to-br from-[#3210FC]/20 to-transparent border-[#3210FC]/50 p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-white font-semibold">{v.name}</p>
                          <p className="text-[#727CFF] text-sm">{v.email}</p>
                          {v.role && <p className="text-[#727CFF] text-xs">Role: {v.role}</p>}
                        </div>
                        {v.status === 'checked_in' ? (
                          <Badge className="bg-green-600">Checked In</Badge>
                        ) : (
                          <Button
                            onClick={() => checkInVolunteerMutation.mutate(v.id)}
                            className="bg-[#3210FC] hover:bg-[#3210FC]/90"
                          >
                            <CheckCircle className="w-4 h-4 mr-2" />
                            Check In
                          </Button>
                        )}
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {/* Comps */}
            {filteredComps.length > 0 && (
              <div>
                <h3 className="text-lg font-bold text-white mb-3 flex items-center gap-2">
                  <Gift className="w-5 h-5" />
                  Comps ({filteredComps.length})
                </h3>
                <div className="space-y-2">
                  {filteredComps.map(c => (
                    <Card key={c.id} className="bg-gradient-to-br from-[#3210FC]/20 to-transparent border-[#3210FC]/50 p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-white font-semibold">{c.name}</p>
                          <p className="text-[#727CFF] text-sm">{c.email}</p>
                          {c.reason && <Badge variant="outline" className="mt-1 border-[#727CFF] text-[#727CFF]">{c.reason}</Badge>}
                        </div>
                        {c.status === 'checked_in' ? (
                          <Badge className="bg-green-600">Checked In</Badge>
                        ) : (
                          <Button
                            onClick={() => checkInCompMutation.mutate(c.id)}
                            className="bg-[#3210FC] hover:bg-[#3210FC]/90"
                          >
                            <CheckCircle className="w-4 h-4 mr-2" />
                            Check In
                          </Button>
                        )}
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {/* Members */}
            {filteredMemberRsvps.length > 0 && (
              <div>
                <h3 className="text-lg font-bold text-white mb-3 flex items-center gap-2">
                  <Users className="w-5 h-5" />
                  Members ({filteredMemberRsvps.length})
                </h3>
                <div className="space-y-2">
                  {filteredMemberRsvps.map(r => {
                    const member = getMemberForEmail(r.user_email);
                    return (
                      <Card key={r.id} className="bg-gradient-to-br from-[#3210FC]/20 to-transparent border-[#3210FC]/50 p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-white font-semibold">{r.user_name}</p>
                            <p className="text-[#727CFF] text-sm">{r.user_email}</p>
                            <div className="flex items-center gap-2 mt-1">
                              {member && (
                                <>
                                  <Badge className="bg-[#3210FC] text-white text-xs capitalize">
                                    {member.membership_tier}
                                  </Badge>
                                  <span className="text-green-400 text-xs">
                                    {member.guests_remaining} guests left
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                          <Button
                            onClick={() => createCheckInRecordMutation.mutate(r.id)}
                            className="bg-[#3210FC] hover:bg-[#3210FC]/90"
                          >
                            <CheckCircle className="w-4 h-4 mr-2" />
                            Check In
                          </Button>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Eventbrite */}
            {filteredEventbriteRsvps.length > 0 && (
              <div>
                <h3 className="text-lg font-bold text-white mb-3 flex items-center gap-2">
                  <Star className="w-5 h-5" />
                  Eventbrite ({filteredEventbriteRsvps.length})
                </h3>
                <div className="space-y-2">
                  {filteredEventbriteRsvps.map(r => (
                    <Card key={r.id} className="bg-gradient-to-br from-[#3210FC]/20 to-transparent border-[#3210FC]/50 p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-white font-semibold">{r.user_name}</p>
                          <p className="text-[#727CFF] text-sm">{r.user_email}</p>
                        </div>
                        <Button
                          onClick={() => createCheckInRecordMutation.mutate(r.id)}
                          className="bg-[#3210FC] hover:bg-[#3210FC]/90"
                        >
                          <CheckCircle className="w-4 h-4 mr-2" />
                          Check In
                        </Button>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {searchQuery && !filteredVolunteers.length && !filteredComps.length && !filteredMemberRsvps.length && !filteredEventbriteRsvps.length && (
              <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent border-[#3210FC]/50 p-8 text-center">
                <AlertCircle className="w-12 h-12 text-[#727CFF] mx-auto mb-3" />
                <p className="text-[#FEFEFE]">No results found</p>
                <p className="text-[#727CFF] text-sm">Try searching by name or email</p>
              </Card>
            )}
          </TabsContent>

          {/* PIN Entry Method */}
          <TabsContent value="pin" className="space-y-6 mt-6">
            <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent border-[#3210FC]/50 p-8">
              <div className="text-center mb-6">
                <Hash className="w-16 h-16 text-[#3210FC] mx-auto mb-4" />
                <h2 className="text-2xl font-bold text-white mb-2">Enter PIN</h2>
                <p className="text-[#727CFF]">Guest should provide their 5-digit check-in PIN</p>
              </div>

              <div className="max-w-md mx-auto space-y-4">
                <Input
                  type="number"
                  placeholder="Enter 5-digit PIN"
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  maxLength={5}
                  className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white text-center text-3xl tracking-widest py-8"
                />
                <Button
                  onClick={handlePinCheckIn}
                  className="w-full bg-[#3210FC] hover:bg-[#3210FC]/90 text-white text-lg py-6"
                >
                  <CheckCircle className="w-5 h-5 mr-2" />
                  Check In
                </Button>
              </div>
            </Card>
          </TabsContent>

          {/* QR Code Method */}
          <TabsContent value="qr" className="space-y-6 mt-6">
            <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent border-[#3210FC]/50 p-8 text-center">
              <QrCode className="w-16 h-16 text-[#3210FC] mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-white mb-2">QR Code Scanner</h2>
              <p className="text-[#727CFF] mb-6">
                QR code scanning functionality would integrate here
              </p>
              <div className="bg-[#3210FC]/10 rounded-lg p-6">
                <p className="text-[#FEFEFE] text-sm">
                  In production, this would use device camera to scan QR codes from RSVPs
                </p>
              </div>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
