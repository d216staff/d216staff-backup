
import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar, MapPin, Users, Clock, CheckCircle, X, QrCode, Edit, Trash2 } from "lucide-react";
import { format, isPast, isToday } from "date-fns";
import { toast } from "sonner";

import EventFormModal from "./EventFormModal";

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

// Helper function to construct page URLs. This assumes a simple routing convention.
// Adjust this function based on your actual routing setup (e.g., Next.js useRouter, etc.)
const createPageUrl = (pageName) => {
  switch (pageName) {
    case 'Events':
      return '/app/events'; // Example path for an 'Events' page
    // Add other cases as needed for different page names
    default:
      return `/app/${pageName.toLowerCase().replace(/\s/g, '-')}`;
  }
};

export default function EventDetailsModal({ event, user, onClose, isAdmin }) {
  const queryClient = useQueryClient();
  const [showEditForm, setShowEditForm] = useState(false);
  const [showQRCode, setShowQRCode] = useState(false);
  
  const { data: rsvps } = useQuery({
    queryKey: ['rsvps', event.id],
    queryFn: () => base44.entities.RSVP.filter({ event_id: event.id }),
    initialData: [],
  });

  const { data: checkIn } = useQuery({
    queryKey: ['checkin', event.id, user?.email],
    queryFn: async () => {
      if (!user) return null;
      const checkIns = await base44.entities.EventCheckIn.filter({ 
        event_id: event.id,
        user_email: user.email 
      });
      return checkIns[0];
    },
    enabled: !!user,
  });

  const userRsvp = rsvps.find(r => r.user_email === user?.email);
  const attendeeCount = rsvps.filter(r => r.status === 'going').length;
  const eventDate = new Date(event.date);
  const canCheckIn = isToday(eventDate) && userRsvp?.status === 'going';

  const rsvpMutation = useMutation({
    mutationFn: async (status) => {
      if (userRsvp) {
        return base44.entities.RSVP.update(userRsvp.id, { status });
      } else {
        const checkInCode = `${event.id}-${user.email}-${Date.now()}`.replace(/[^a-zA-Z0-9]/g, '');
        const pin = Math.floor(10000 + Math.random() * 90000).toString();
        
        const rsvp = await base44.entities.RSVP.create({
          event_id: event.id,
          user_email: user.email,
          user_name: user.full_name,
          status,
          check_in_code: checkInCode,
          pin: pin
        });

        // Send RSVP confirmation email
        if (status === 'going') {
          try {
            await base44.functions.invoke('sendEmail', {
              type: 'rsvp_confirmation',
              data: {
                recipient_email: user.email,
                user_name: user.full_name,
                event_title: event.title,
                event_date: format(new Date(event.date), "EEEE, MMMM d, yyyy 'at' h:mm a'),
                event_location: event.location,
                pin: pin,
                app_url: window.location.origin + createPageUrl('Events')
              }
            });

            // Create notification
            await base44.entities.Notification.create({
              user_email: user.email,
              title: "RSVP Confirmed!",
              message: `You're registered for ${event.title}. Check your email for your check-in PIN.`,
              type: "rsvp",
              action_url: createPageUrl('Events'),
              related_id: event.id
            });
          } catch (emailError) {
            console.error('Failed to send email:', emailError);
            // Don't fail the RSVP if email fails
          }
        }

        return rsvp;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rsvps', event.id] });
      queryClient.invalidateQueries({ queryKey: ['my-rsvps'] });
      queryClient.invalidateQueries({ queryKey: ['all-rsvps'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] }); // Added this invalidation
      toast.success(userRsvp ? 'RSVP updated!' : 'RSVP confirmed! Check your email for your check-in PIN.');
    },
  });

  const checkInMutation = useMutation({
    mutationFn: async () => {
      const checkIn = await base44.entities.EventCheckIn.create({
        event_id: event.id,
        user_email: user.email,
        user_name: user.full_name, // Added user_name
        check_in_time: new Date().toISOString(),
        check_in_method: 'mobile_app' // Added check_in_method
      });

      // Send check-in confirmation email
      try {
        await base44.functions.invoke('sendEmail', {
          type: 'check_in_confirmation',
          data: {
            recipient_email: user.email,
            user_name: user.full_name,
            event_title: event.title,
            check_in_time: format(new Date(), "h:mm a"),
            app_url: window.location.origin + createPageUrl('Events')
          }
        });

        // Create notification
        await base44.entities.Notification.create({
          user_email: user.email,
          title: "Thanks for attending!",
          message: `You've checked in to ${event.title}. We hope you enjoy the event!`,
          type: "event",
          action_url: createPageUrl('Events'),
          related_id: event.id
        });
      } catch (emailError) {
        console.error('Failed to send email:', emailError);
      }

      return checkIn;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['checkin', event.id, user?.email] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      toast.success('Checked in successfully!');
    },
  });

  const deleteEventMutation = useMutation({
    mutationFn: () => base44.entities.Event.delete(event.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
      toast.success('Event deleted');
      onClose();
    },
  });

  if (showEditForm) {
    return (
      <EventFormModal
        event={event}
        onClose={() => {
          setShowEditForm(false);
          onClose();
        }}
      />
    );
  }

  return (
    <>
      <Dialog open={true} onOpenChange={onClose}>
        <DialogContent className="bg-[#20124D] border-[#3210FC]/50 max-w-3xl max-h-[90vh] overflow-y-auto">
          <button
            onClick={onClose}
            className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 z-50"
          >
            <X className="h-4 w-4 text-white" />
          </button>
          
          <DialogHeader>
            <div className="relative h-64 -mt-6 -mx-6 mb-6 overflow-hidden rounded-t-lg">
              {event.image_url && (
                <img 
                  src={event.image_url}
                  alt={event.title}
                  className="absolute inset-0 w-full h-full object-cover"
                />
              )}
              <div className={`absolute inset-0 bg-gradient-to-br ${typeColors[event.event_type]} opacity-60`} />
              <div className="absolute bottom-4 left-4 flex gap-2 flex-wrap">
                <Badge className={`bg-gradient-to-r ${typeColors[event.event_type]} text-white border-0`}>
                  {typeLabels[event.event_type]}
                </Badge>
                {isAdmin && (
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => setShowEditForm(true)}
                      className="bg-white/20 hover:bg-white/30 text-white border-0"
                    >
                      <Edit className="w-3 h-3 mr-1" /> Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => {
                        if (confirm('Are you sure you want to delete this event?')) {
                          deleteEventMutation.mutate();
                        }
                      }}
                    >
                      <Trash2 className="w-3 h-3 mr-1" /> Delete
                    </Button>
                  </div>
                )}
              </div>
            </div>
            <DialogTitle className="text-3xl font-bold text-white">{event.title}</DialogTitle>
          </DialogHeader>

          <div className="space-y-6">
            <p className="text-[#FEFEFE] text-lg leading-relaxed">
              {event.description}
            </p>

            <div className="grid md:grid-cols-2 gap-4">
              <div className="flex items-start gap-3 bg-[#3210FC]/20 p-4 rounded-lg border border-[#3210FC]/30">
                <Calendar className="w-5 h-5 text-[#727CFF] mt-0.5" />
                <div>
                  <div className="text-white font-medium">Date & Time</div>
                  <div className="text-[#727CFF] text-sm">
                    {format(eventDate, "EEEE, MMMM d, yyyy")}<br/>
                    {format(eventDate, "h:mm a")}
                  </div>
                </div>
              </div>

              {event.location && (
                <div className="flex items-start gap-3 bg-[#3210FC]/20 p-4 rounded-lg border border-[#3210FC]/30">
                  <MapPin className="w-5 h-5 text-[#727CFF] mt-0.5" />
                  <div>
                    <div className="text-white font-medium">Location</div>
                    <div className="text-[#727CFF] text-sm">{event.location}</div>
                  </div>
                </div>
              )}

              {event.speaker_names && event.speaker_names.length > 0 && (
                <div className="flex items-start gap-3 bg-[#3210FC]/20 p-4 rounded-lg border border-[#3210FC]/30 md:col-span-2">
                  <Users className="w-5 h-5 text-[#727CFF] mt-0.5" />
                  <div>
                    <div className="text-white font-medium">Featured Speakers</div>
                    <div className="text-[#727CFF] text-sm">{event.speaker_names.join(", ")}</div>
                  </div>
                </div>
              )}

              <div className="flex items-start gap-3 bg-[#3210FC]/20 p-4 rounded-lg border border-[#3210FC]/30">
                <Users className="w-5 h-5 text-[#727CFF] mt-0.5" />
                <div>
                  <div className="text-white font-medium">Attendees</div>
                  <div className="text-[#727CFF] text-sm">
                    {attendeeCount} {attendeeCount === 1 ? 'person' : 'people'} going
                    {event.max_attendees && ` • ${event.max_attendees - attendeeCount} spots left`}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3 bg-[#3210FC]/20 p-4 rounded-lg border border-[#3210FC]/30">
                <Clock className="w-5 h-5 text-[#727CFF] mt-0.5" />
                <div>
                  <div className="text-white font-medium">Membership Tier</div>
                  <div className="text-[#727CFF] text-sm capitalize">
                    {event.required_tier || 'All'} members and above
                  </div>
                </div>
              </div>
            </div>

            {user && !isPast(eventDate) && (
              <div className="space-y-3 pt-4">
                {userRsvp?.status === 'going' ? (
                  <>
                    <Button 
                      onClick={() => rsvpMutation.mutate('not_going')}
                      className="w-full bg-green-600 hover:bg-green-700 text-white"
                      disabled={rsvpMutation.isPending}
                    >
                      <CheckCircle className="w-4 h-4 mr-2" />
                      You're Going!
                    </Button>
                    
                    {userRsvp.check_in_code && (
                      <Button
                        onClick={() => setShowQRCode(true)}
                        variant="outline"
                        className="w-full border-[#3210FC]/50 text-[#727CFF]"
                      >
                        <QrCode className="w-4 h-4 mr-2" />
                        Show My QR Code
                      </Button>
                    )}

                    {canCheckIn && !checkIn && (
                      <Button
                        onClick={() => checkInMutation.mutate()}
                        className="w-full bg-[#3210FC] hover:bg-[#3210FC]/90 text-white"
                        disabled={checkInMutation.isPending}
                      >
                        <QrCode className="w-4 h-4 mr-2" />
                        Check In to Event
                      </Button>
                    )}

                    {checkIn && (
                      <div className="bg-green-600/20 border border-green-600/50 rounded-lg p-4 text-center">
                        <CheckCircle className="w-8 h-8 text-green-400 mx-auto mb-2" />
                        <p className="text-white font-medium">Checked In</p>
                        <p className="text-green-300 text-sm">
                          {format(new Date(checkIn.check_in_time), "h:mm a")}
                        </p>
                      </div>
                    )}
                  </>
                ) : (
                  <Button 
                    onClick={() => rsvpMutation.mutate('going')}
                    className="w-full bg-[#3210FC] hover:bg-[#3210FC]/90 text-white"
                    disabled={rsvpMutation.isPending}
                  >
                    RSVP to Event
                  </Button>
                )}
              </div>
            )}

            {!user && !isPast(eventDate) && (
              <Button 
                onClick={() => base44.auth.redirectToLogin(window.location.pathname)}
                className="w-full bg-[#3210FC] hover:bg-[#3210FC]/90 text-white"
              >
                Sign In to RSVP
              </Button>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {showQRCode && userRsvp?.check_in_code && (
        <Dialog open={showQRCode} onOpenChange={setShowQRCode}>
          <DialogContent className="bg-[#20124D] border-[#3210FC]/50 max-w-md">
            <DialogHeader>
              <DialogTitle className="text-white text-center text-2xl">Your Event QR Code</DialogTitle>
            </DialogHeader>
            <div className="flex flex-col items-center gap-6 py-6">
              <div className="bg-white p-6 rounded-lg">
                <img 
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=256x256&data=${encodeURIComponent(userRsvp.check_in_code)}`}
                  alt="Your Check-In QR Code"
                  className="w-64 h-64"
                />
              </div>
              <div className="text-center">
                <h3 className="text-white font-semibold mb-2">{event.title}</h3>
                <p className="text-[#727CFF] text-sm mb-2">
                  {format(new Date(event.date), "MMM d, yyyy • h:mm a")}
                </p>
                <div className="bg-[#3210FC]/20 border border-[#3210FC]/50 rounded-lg p-4 mt-4">
                  <p className="text-white font-medium mb-1">{user.full_name}</p>
                  <p className="text-[#727CFF] text-sm">{user.email}</p>
                  {userRsvp.pin && (
                    <div className="mt-3 pt-3 border-t border-[#3210FC]/50">
                      <p className="text-[#727CFF] text-xs mb-1">Your Check-In PIN:</p>
                      <p className="text-[#3210FC] text-2xl font-bold tracking-wider">{userRsvp.pin}</p>
                    </div>
                  )}
                </div>
              </div>
              <p className="text-[#727CFF] text-sm text-center">
                Show this QR code at the event entrance for quick check-in
              </p>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
