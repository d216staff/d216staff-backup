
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
        // Generate unique check-in code and 5-digit PIN
        const checkInCode = `${event.id}-${user.email}-${Date.now()}`.replace(/[^a-zA-Z0-9]/g, '');
        const pin = Math.floor(10000 + Math.random() * 90000).toString();
        
        return base44.entities.RSVP.create({
          event_id: event.id,
          user_email: user.email,
          user_name: user.full_name,
          status,
          check_in_code: checkInCode,
          pin: pin
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rsvps', event.id] });
      queryClient.invalidateQueries({ queryKey: ['my-rsvps'] });
      toast.success(userRsvp ? 'RSVP updated!' : 'RSVP confirmed! Check your email for your check-in PIN.');
    },
  });

  const checkInMutation = useMutation({
    mutationFn: () => base44.entities.EventCheckIn.create({
      event_id: event.id,
      user_email: user.email,
      check_in_time: new Date().toISOString(),
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['checkin', event.id, user?.email] });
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
    <Dialog open={true} onValueChange={onClose}>
      <DialogContent className="bg-[#20124D] border-[#3210FC]/50 max-w-3xl max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 z-50"
        >
          <X className="h-4 w-4 text-white" />
        </button>
        
        <DialogHeader>
          <div className="relative h-64 -mt-6 -mx-6 mb-6 overflow-hidden rounded-t-lg group">
            {isAdmin && (
              <Button
                size="icon"
                variant="secondary"
                className="absolute top-4 right-4 z-20 opacity-0 group-hover:opacity-100 transition-opacity bg-white/20 hover:bg-white/30 text-white"
                onClick={() => setShowEditForm(true)}
                aria-label="Edit event image and general details"
              >
                <Edit className="w-4 h-4" />
              </Button>
            )}
            {event.image_url && (
              <img 
                src={event.image_url}
                alt={event.title}
                className="absolute inset-0 w-full h-full object-cover"
              />
            )}
            <div className={`absolute inset-0 bg-gradient-to-br ${typeColors[event.event_type]} opacity-60`} />
            <div className="absolute bottom-4 left-4 flex gap-2">
              <Badge className={`bg-gradient-to-r ${typeColors[event.event_type]} text-white border-0`}>
                {typeLabels[event.event_type]}
              </Badge>
              {isAdmin && (
                <div className="flex gap-2">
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
          <div className="relative group flex items-center justify-between">
            <DialogTitle className="text-3xl font-bold text-white pr-10">{event.title}</DialogTitle>
            {isAdmin && (
              <Button
                size="icon"
                variant="ghost"
                className="absolute right-0 top-1 opacity-0 group-hover:opacity-100 transition-opacity text-white hover:bg-white/20"
                onClick={() => setShowEditForm(true)}
                aria-label="Edit event title"
              >
                <Edit className="w-4 h-4" />
              </Button>
            )}
          </div>
        </DialogHeader>

        <div className="space-y-6">
          <div className="relative group">
            <p className="text-[#FEFEFE] text-lg leading-relaxed pr-10">
              {event.description}
            </p>
            {isAdmin && (
              <Button
                size="icon"
                variant="ghost"
                className="absolute right-0 top-0 opacity-0 group-hover:opacity-100 transition-opacity text-white hover:bg-white/20"
                onClick={() => setShowEditForm(true)}
                aria-label="Edit event description"
              >
                <Edit className="w-4 h-4" />
              </Button>
            )}
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div className="flex items-start gap-3 bg-[#3210FC]/20 p-4 rounded-lg border border-[#3210FC]/30 relative group">
              <Calendar className="w-5 h-5 text-[#727CFF] mt-0.5" />
              <div>
                <div className="text-white font-medium">Date & Time</div>
                <div className="text-[#727CFF] text-sm">
                  {format(eventDate, "EEEE, MMMM d, yyyy")}<br/>
                  {format(eventDate, "h:mm a")}
                </div>
              </div>
              {isAdmin && (
                <Button
                  size="icon"
                  variant="ghost"
                  className="absolute right-2 top-2 opacity-0 group-hover:opacity-100 transition-opacity text-white hover:bg-white/20"
                  onClick={() => setShowEditForm(true)}
                  aria-label="Edit event date and time"
                >
                  <Edit className="w-4 h-4" />
                </Button>
              )}
            </div>

            {event.location && (
              <div className="flex items-start gap-3 bg-[#3210FC]/20 p-4 rounded-lg border border-[#3210FC]/30 relative group">
                <MapPin className="w-5 h-5 text-[#727CFF] mt-0.5" />
                <div>
                  <div className="text-white font-medium">Location</div>
                  <div className="text-[#727CFF] text-sm">{event.location}</div>
                </div>
                {isAdmin && (
                  <Button
                    size="icon"
                    variant="ghost"
                    className="absolute right-2 top-2 opacity-0 group-hover:opacity-100 transition-opacity text-white hover:bg-white/20"
                    onClick={() => setShowEditForm(true)}
                    aria-label="Edit event location"
                  >
                    <Edit className="w-4 h-4" />
                  </Button>
                )}
              </div>
            )}

            {event.speaker_names && event.speaker_names.length > 0 && (
              <div className="flex items-start gap-3 bg-[#3210FC]/20 p-4 rounded-lg border border-[#3210FC]/30 md:col-span-2 relative group">
                <Users className="w-5 h-5 text-[#727CFF] mt-0.5" />
                <div>
                  <div className="text-white font-medium">Featured Speakers</div>
                  <div className="text-[#727CFF] text-sm">{event.speaker_names.join(", ")}</div>
                </div>
                {isAdmin && (
                  <Button
                    size="icon"
                    variant="ghost"
                    className="absolute right-2 top-2 opacity-0 group-hover:opacity-100 transition-opacity text-white hover:bg-white/20"
                    onClick={() => setShowEditForm(true)}
                    aria-label="Edit featured speakers"
                  >
                    <Edit className="w-4 h-4" />
                  </Button>
                )}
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

            <div className="flex items-start gap-3 bg-[#3210FC]/20 p-4 rounded-lg border border-[#3210FC]/30 relative group">
              <Clock className="w-5 h-5 text-[#727CFF] mt-0.5" />
              <div>
                <div className="text-white font-medium">Membership Tier</div>
                <div className="text-[#727CFF] text-sm capitalize">
                  {event.required_tier || 'All'} members and above
                </div>
              </div>
              {isAdmin && (
                <Button
                  size="icon"
                  variant="ghost"
                  className="absolute right-2 top-2 opacity-0 group-hover:opacity-100 transition-opacity text-white hover:bg-white/20"
                  onClick={() => setShowEditForm(true)}
                  aria-label="Edit membership tier"
                >
                  <Edit className="w-4 h-4" />
                </Button>
              )}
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

      {/* QR Code Dialog */}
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
                </div>
              </div>
              <p className="text-[#727CFF] text-sm text-center">
                Show this QR code at the event entrance for quick check-in
              </p>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </Dialog>
  );
}
