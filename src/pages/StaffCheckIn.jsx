import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { hasRole } from "@/lib/roles";
import {
  ArrowLeft, Search, CheckCircle, Users, Gift,
  UserCheck, AlertCircle, QrCode, Hash,
  CheckCircle2, Ticket, Package, Calendar, Clock, MapPin
} from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

export default function StaffCheckIn() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [pinInput, setPinInput] = useState("");
  const [checkInMethod, setCheckInMethod] = useState("search");

  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: async () => {
      const user = await base44.auth.me();
      if (!user || !hasRole(user, 'volunteer')) {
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

  const { data: volunteers = [] } = useQuery({
    queryKey: ['volunteers', tonightEvent?.id],
    queryFn: () => base44.entities.Volunteer.filter({ event_id: tonightEvent.id }),
    enabled: !!tonightEvent,
  });

  const { data: comps = [] } = useQuery({
    queryKey: ['comps', tonightEvent?.id],
    queryFn: () => base44.entities.Comp.filter({ event_id: tonightEvent.id }),
    enabled: !!tonightEvent,
  });

  const { data: rsvps = [] } = useQuery({
    queryKey: ['rsvps', tonightEvent?.id],
    queryFn: () => base44.entities.RSVP.filter({ event_id: tonightEvent.id, status: { '$ne': 'canceled' } }),
    enabled: !!tonightEvent,
  });

  const { data: vendorCheckIns = [] } = useQuery({
    queryKey: ['vendor-checkins', tonightEvent?.id],
    queryFn: () => base44.entities.VendorCheckIn.filter({ event_id: tonightEvent.id }),
    enabled: !!tonightEvent && tonightEvent.event_type === 'marquee',
  });

  const { data: allMembers = [] } = useQuery({
    queryKey: ['all-members-for-checkin'],
    queryFn: () => base44.entities.Member.list(),
    enabled: !!user && !!tonightEvent,
  });

  const { data: eventCheckIns = [] } = useQuery({
    queryKey: ['event-check-ins', tonightEvent?.id],
    queryFn: () => base44.entities.EventCheckIn.filter({ event_id: tonightEvent.id }),
    enabled: !!tonightEvent,
    staleTime: 1000 * 10
  });

  const checkInVolunteerMutation = useMutation({
    mutationFn: ({ id, volunteer }) => base44.entities.Volunteer.update(id, {
      status: 'checked_in',
      check_in_time: new Date().toISOString()
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['volunteers'] });
      queryClient.invalidateQueries({ queryKey: ['event-check-ins'] });
      toast.success('Volunteer checked in successfully');
    },
  });

  const checkInCompMutation = useMutation({
    mutationFn: ({ id, comp }) => base44.entities.Comp.update(id, {
      status: 'checked_in',
      check_in_time: new Date().toISOString()
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['comps'] });
      queryClient.invalidateQueries({ queryKey: ['event-check-ins'] });
      toast.success('Comp checked in successfully');
    },
  });

  const checkInVendorMutation = useMutation({
    mutationFn: ({ id }) => base44.entities.VendorCheckIn.update(id, {
      status: 'checked_in',
      check_in_time: new Date().toISOString()
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendor-checkins'] });
      toast.success('Vendor checked in successfully');
    },
  });

  const checkInGuestMutation = useMutation({
    mutationFn: async ({ memberEmail, guestName }) => {
      const member = allMembers.find(m => m.created_by === memberEmail);

      if (!member) {
        throw new Error('Member not found');
      }

      if (member.guests_remaining <= 0) {
        throw new Error('Member has no guest passes remaining this year');
      }

      await base44.entities.GuestEntry.create({
        event_id: tonightEvent.id,
        member_email: memberEmail,
        member_name: member.name || member.created_by,
        guest_name: guestName,
        check_in_time: new Date().toISOString(),
        status: 'checked_in'
      });

      await base44.entities.Member.update(member.id, {
        guests_remaining: member.guests_remaining - 1
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['guest-entries'] });
      queryClient.invalidateQueries({ queryKey: ['all-members-for-checkin'] });
      queryClient.invalidateQueries({ queryKey: ['event-check-ins'] });
      toast.success('Guest checked in and pass deducted');
    },
    onError: (error) => {
      toast.error(error.message);
    }
  });

  const checkInRSVPMutation = useMutation({
    mutationFn: async (rsvp) => {
      await base44.entities.EventCheckIn.create({
        event_id: tonightEvent.id,
        user_email: rsvp.user_email,
        user_name: rsvp.user_name,
        check_in_time: new Date().toISOString(),
        check_in_method: checkInMethod === 'pin' ? 'manual' : checkInMethod === 'qr' ? 'qr_code' : 'manual'
      });
      return rsvp;
    },
    onSuccess: (rsvp) => {
      queryClient.invalidateQueries({ queryKey: ['event-check-ins'] });
      queryClient.invalidateQueries({ queryKey: ['rsvps'] });
      toast.success('Member/Attendee checked in successfully');
      setPinInput("");

      // Send check-in confirmation email (non-blocking)
      if (rsvp.user_email) {
        base44.functions.invoke('sendEmail', {
          type: 'check_in_confirmation',
          data: {
            recipient_email: rsvp.user_email,
            user_name: rsvp.user_name || rsvp.user_email,
            event_title: tonightEvent?.title,
            check_in_time: new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }),
            app_url: window.location.origin
          }
        }).catch(err => console.error('Failed to send check-in email:', err));
      }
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
          <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent border-white/[0.08] p-12 text-center">
            <div className="w-16 h-16 rounded-2xl bg-white/[0.04] flex items-center justify-center mx-auto mb-5">
              <AlertCircle className="w-8 h-8 text-[#727CFF]" />
            </div>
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
    return allMembers.find(m => m.created_by === email);
  };

  const getMemberGuestsRemaining = (email) => {
    const member = allMembers.find(m => m.created_by === email);
    return member?.guests_remaining || 0;
  };

  const memberRsvps = rsvps.filter(r => {
    const member = getMemberForEmail(r.user_email);
    return member && member.membership_tier;
  });

  const eventbriteRsvps = rsvps.filter(r => {
    const member = getMemberForEmail(r.user_email);
    return !member || !member.membership_tier;
  });

  const handlePinCheckIn = () => {
    if (!pinInput || pinInput.length !== 5) {
      toast.error('Please enter a valid 5-digit PIN');
      return;
    }

    const rsvp = rsvps.find(r => r.pin === pinInput);
    if (rsvp) {
      checkInRSVPMutation.mutate(rsvp);
    } else {
      toast.error('Invalid PIN. Please try again.');
    }
  };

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
  const filteredMembers = filterBySearch(memberRsvps, 'user_name', 'user_email');
  const filteredEventbriteRSVPs = filterBySearch(eventbriteRsvps, 'user_name', 'user_email');
  const filteredVendors = filterBySearch(vendorCheckIns, 'vendor_name', 'contact_person');

  return (
    <div className="min-h-screen pt-20 p-4 md:p-6">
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
          <div className="flex items-center gap-4 mb-4">
            <div className="w-14 h-14 rounded-2xl bg-[#3210FC]/15 flex items-center justify-center">
              <CheckCircle className="w-7 h-7 text-[#727CFF]" />
            </div>
            <div>
              <p className="text-[#727CFF]/60 text-sm font-medium tracking-[0.15em] uppercase mb-2">STAFF PORTAL</p>
              <h1 className="d216-heading text-3xl font-bold text-white mb-2">Check-In Station</h1>
            </div>
          </div>
          <Card className="bg-gradient-to-br from-[#3210FC]/10 to-transparent border-white/[0.08] p-4 mb-4">
            <h2 className="text-xl font-bold text-white mb-2">{tonightEvent.title}</h2>
            <div className="flex items-center gap-4 text-sm text-[#727CFF]">
              <div className="flex items-center gap-1">
                <Calendar className="w-4 h-4" />
                {format(new Date(tonightEvent.date), "MMM d, yyyy")}
              </div>
              <div className="flex items-center gap-1">
                <Clock className="w-4 h-4" />
                {format(new Date(tonightEvent.date), "h:mm a")}
              </div>
              {tonightEvent.location && (
                <div className="flex items-center gap-1">
                  <MapPin className="w-4 h-4" />
                  {tonightEvent.location}
                </div>
              )}
            </div>
          </Card>
        </div>

        <Tabs value={checkInMethod} onValueChange={setCheckInMethod} className="space-y-6">
          <TabsList className="bg-white/[0.04] border border-white/[0.06] rounded-xl p-1 grid w-full grid-cols-3">
            <TabsTrigger value="search" className="rounded-lg data-[state=active]:bg-[#3210FC] data-[state=active]:text-white text-white/40">
              <Search className="w-4 h-4 mr-2" />
              Search
            </TabsTrigger>
            <TabsTrigger value="pin" className="rounded-lg data-[state=active]:bg-[#3210FC] data-[state=active]:text-white text-white/40">
              <Hash className="w-4 h-4 mr-2" />
              PIN Entry
            </TabsTrigger>
            <TabsTrigger value="qr" className="rounded-lg data-[state=active]:bg-[#3210FC] data-[state=active]:text-white text-white/40">
              <QrCode className="w-4 h-4 mr-2" />
              QR Code
            </TabsTrigger>
          </TabsList>

          <TabsContent value="search" className="space-y-6 mt-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-[#727CFF]" />
              <Input
                placeholder="Search by name or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 bg-white/[0.05] border-white/[0.08] text-white placeholder:text-white/25 text-lg py-6"
              />
            </div>

            {filteredVolunteers.length > 0 && (
              <div>
                <h3 className="text-lg font-bold text-white mb-3 flex items-center gap-2">
                  <Users className="w-5 h-5 text-purple-400" />
                  Volunteers ({filteredVolunteers.length})
                </h3>
                <div className="space-y-2">
                  {filteredVolunteers.map(volunteer => (
                    <Card key={volunteer.id} className="bg-gradient-to-br from-purple-900/20 to-transparent border-purple-500/50 p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-semibold text-white">{volunteer.name}</p>
                          <p className="text-sm text-purple-300">{volunteer.email}</p>
                          <p className="text-xs text-purple-400">{volunteer.role || 'Volunteer'}</p>
                        </div>
                        <Button
                          onClick={() => checkInVolunteerMutation.mutate({ id: volunteer.id, volunteer })}
                          disabled={volunteer.status === 'checked_in' || volunteer.status === 'clocked_in'}
                          className={volunteer.status === 'checked_in' || volunteer.status === 'clocked_in' ? 'bg-green-600' : 'bg-purple-600 hover:bg-purple-700'}
                        >
                          {volunteer.status === 'checked_in' || volunteer.status === 'clocked_in' ? (
                            <>
                              <CheckCircle2 className="w-4 h-4 mr-2" />
                              Checked In
                            </>
                          ) : (
                            'Check In'
                          )}
                        </Button>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {filteredComps.length > 0 && (
              <div>
                <h3 className="text-lg font-bold text-white mb-3 flex items-center gap-2">
                  <Gift className="w-5 h-5 text-yellow-400" />
                  Comps ({filteredComps.length})
                </h3>
                <div className="space-y-2">
                  {filteredComps.map(comp => (
                    <Card key={comp.id} className="bg-gradient-to-br from-yellow-900/20 to-transparent border-yellow-500/50 p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-semibold text-white">{comp.name}</p>
                          <p className="text-sm text-yellow-300">{comp.email}</p>
                          {comp.reason && <p className="text-xs text-yellow-400">{comp.reason}</p>}
                        </div>
                        <Button
                          onClick={() => checkInCompMutation.mutate({ id: comp.id, comp })}
                          disabled={comp.status === 'checked_in'}
                          className={comp.status === 'checked_in' ? 'bg-green-600' : 'bg-yellow-600 hover:bg-yellow-700'}
                        >
                          {comp.status === 'checked_in' ? (
                            <>
                              <CheckCircle2 className="w-4 h-4 mr-2" />
                              Checked In
                            </>
                          ) : (
                            'Check In'
                          )}
                        </Button>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {filteredMembers.length > 0 && (
              <div>
                <h3 className="text-lg font-bold text-white mb-3 flex items-center gap-2">
                  <UserCheck className="w-5 h-5 text-blue-400" />
                  Members ({filteredMembers.length})
                </h3>
                <div className="space-y-2">
                  {filteredMembers.map(rsvp => {
                    const guestsRemaining = getMemberGuestsRemaining(rsvp.user_email);
                    const alreadyCheckedIn = eventCheckIns.some(c => c.user_email === rsvp.user_email);

                    return (
                      <Card key={rsvp.id} className="bg-gradient-to-br from-blue-900/20 to-transparent border-blue-500/50 p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <p className="font-semibold text-white">{rsvp.user_name}</p>
                            <p className="text-sm text-blue-300">{rsvp.user_email}</p>
                            {guestsRemaining > 0 && (
                              <p className="text-xs text-green-400 mt-1">
                                {guestsRemaining} guest pass{guestsRemaining !== 1 ? 'es' : ''} remaining
                              </p>
                            )}
                          </div>
                          <div className="flex gap-2">
                            {guestsRemaining > 0 && !alreadyCheckedIn && (
                              <Button
                                onClick={() => {
                                  const guestName = prompt('Enter guest name:');
                                  if (guestName) {
                                    checkInGuestMutation.mutate({
                                      memberEmail: rsvp.user_email,
                                      guestName
                                    });
                                  }
                                }}
                                variant="outline"
                                size="sm"
                                className="border-green-500/50 text-green-400"
                              >
                                + Guest
                              </Button>
                            )}
                            <Button
                              onClick={() => checkInRSVPMutation.mutate(rsvp)}
                              disabled={alreadyCheckedIn}
                              className={alreadyCheckedIn ? 'bg-green-600' : 'bg-blue-600 hover:bg-blue-700'}
                            >
                              {alreadyCheckedIn ? (
                                <>
                                  <CheckCircle2 className="w-4 h-4 mr-2" />
                                  Checked In
                                </>
                              ) : (
                                'Check In'
                              )}
                            </Button>
                          </div>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              </div>
            )}

            {filteredEventbriteRSVPs.length > 0 && (
              <div>
                <h3 className="text-lg font-bold text-white mb-3 flex items-center gap-2">
                  <Ticket className="w-5 h-5 text-orange-400" />
                  Eventbrite Tickets ({filteredEventbriteRSVPs.length})
                </h3>
                <div className="space-y-2">
                  {filteredEventbriteRSVPs.map(rsvp => {
                    const alreadyCheckedIn = eventCheckIns.some(c => c.user_email === rsvp.user_email);

                    return (
                      <Card key={rsvp.id} className="bg-gradient-to-br from-orange-900/20 to-transparent border-orange-500/50 p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-semibold text-white">{rsvp.user_name}</p>
                            <p className="text-sm text-orange-300">{rsvp.user_email}</p>
                          </div>
                          <Button
                            onClick={() => checkInRSVPMutation.mutate(rsvp)}
                            disabled={alreadyCheckedIn}
                            className={alreadyCheckedIn ? 'bg-green-600' : 'bg-orange-600 hover:bg-orange-700'}
                          >
                            {alreadyCheckedIn ? (
                              <>
                                <CheckCircle2 className="w-4 h-4 mr-2" />
                                Checked In
                              </>
                            ) : (
                              'Check In'
                            )}
                          </Button>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              </div>
            )}

            {tonightEvent.event_type === 'marquee' && filteredVendors.length > 0 && (
              <div>
                <h3 className="text-lg font-bold text-white mb-3 flex items-center gap-2">
                  <Package className="w-5 h-5 text-cyan-400" />
                  Vendors ({filteredVendors.length})
                </h3>
                <div className="space-y-2">
                  {filteredVendors.map(vendor => (
                    <Card key={vendor.id} className="bg-gradient-to-br from-cyan-900/20 to-transparent border-cyan-500/50 p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-semibold text-white">{vendor.vendor_name}</p>
                          <p className="text-sm text-cyan-300">{vendor.contact_person}</p>
                          {vendor.setup_location && <p className="text-xs text-cyan-400">{vendor.setup_location}</p>}
                        </div>
                        <Button
                          onClick={() => checkInVendorMutation.mutate({ id: vendor.id })}
                          disabled={vendor.status === 'checked_in' || vendor.status === 'setup_complete'}
                          className={vendor.status === 'checked_in' || vendor.status === 'setup_complete' ? 'bg-green-600' : 'bg-cyan-600 hover:bg-cyan-700'}
                        >
                          {vendor.status === 'checked_in' || vendor.status === 'setup_complete' ? (
                            <>
                              <CheckCircle2 className="w-4 h-4 mr-2" />
                              Checked In
                            </>
                          ) : (
                            'Check In'
                          )}
                        </Button>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {searchQuery && !filteredVolunteers.length && !filteredComps.length && !filteredMembers.length && !filteredEventbriteRSVPs.length && !filteredVendors.length && (
              <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent border-white/[0.08] p-8 text-center">
                <AlertCircle className="w-12 h-12 text-[#727CFF] mx-auto mb-3" />
                <p className="text-white/80">No results found</p>
                <p className="text-[#727CFF] text-sm">Try searching by name or email</p>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="pin" className="space-y-6 mt-6">
            <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent border-white/[0.08] p-8">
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
                  className="bg-white/[0.05] border-white/[0.08] text-white text-center text-3xl tracking-widest py-8"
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

          <TabsContent value="qr" className="space-y-6 mt-6">
            <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent border-white/[0.08] p-8 text-center">
              <QrCode className="w-16 h-16 text-[#3210FC] mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-white mb-2">QR Code Scanner</h2>
              <p className="text-[#727CFF] mb-6">
                QR code scanning functionality would integrate here
              </p>
              <div className="bg-white/[0.04] rounded-lg p-6">
                <p className="text-white/80 text-sm">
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