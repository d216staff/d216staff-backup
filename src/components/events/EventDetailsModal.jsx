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
import { Calendar, MapPin, Users, Clock, CheckCircle, X, QrCode } from "lucide-react";
import { format, isPast, isToday } from "date-fns";
import { toast } from "sonner";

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

export default function EventDetailsModal({ event, user, onClose }) {
  const queryClient = useQueryClient();
  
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
    mutationFn: (status) => {
      if (userRsvp) {
        return base44.entities.RSVP.update(userRsvp.id, { status });
      } else {
        return base44.entities.RSVP.create({
          event_id: event.id,
          user_email: user.email,
          status
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rsvps', event.id] });
      queryClient.invalidateQueries({ queryKey: ['my-rsvps'] });
      toast.success(userRsvp ? 'RSVP updated!' : 'RSVP confirmed!');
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

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="bg-[#20124D] border-[#3210FC]/50 max-w-3xl max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100"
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
            <div className="absolute bottom-4 left-4">
              <Badge className={`bg-gradient-to-r ${typeColors[event.event_type]} text-white border-0`}>
                {typeLabels[event.event_type]}
              </Badge>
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
        </div>
      </DialogContent>
    </Dialog>
  );
}