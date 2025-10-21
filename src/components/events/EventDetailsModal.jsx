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
import { Calendar, MapPin, Users, Clock, CheckCircle } from "lucide-react";
import { format } from "date-fns";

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

  const userRsvp = rsvps.find(r => r.user_email === user?.email);
  const attendeeCount = rsvps.filter(r => r.status === 'going').length;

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
    },
  });

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="cosmic-bg border-purple-700/50 max-w-3xl max-h-[90vh] overflow-y-auto">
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
          <p className="text-purple-200 text-lg leading-relaxed">
            {event.description}
          </p>

          <div className="grid md:grid-cols-2 gap-4">
            <div className="flex items-start gap-3 bg-purple-900/30 p-4 rounded-lg">
              <Calendar className="w-5 h-5 text-purple-400 mt-0.5" />
              <div>
                <div className="text-white font-medium">Date & Time</div>
                <div className="text-purple-300 text-sm">
                  {format(new Date(event.date), "EEEE, MMMM d, yyyy")}<br/>
                  {format(new Date(event.date), "h:mm a")}
                </div>
              </div>
            </div>

            {event.location && (
              <div className="flex items-start gap-3 bg-purple-900/30 p-4 rounded-lg">
                <MapPin className="w-5 h-5 text-purple-400 mt-0.5" />
                <div>
                  <div className="text-white font-medium">Location</div>
                  <div className="text-purple-300 text-sm">{event.location}</div>
                </div>
              </div>
            )}

            {event.speaker_names && event.speaker_names.length > 0 && (
              <div className="flex items-start gap-3 bg-purple-900/30 p-4 rounded-lg md:col-span-2">
                <Users className="w-5 h-5 text-purple-400 mt-0.5" />
                <div>
                  <div className="text-white font-medium">Featured Speakers</div>
                  <div className="text-purple-300 text-sm">{event.speaker_names.join(", ")}</div>
                </div>
              </div>
            )}

            <div className="flex items-start gap-3 bg-purple-900/30 p-4 rounded-lg">
              <Users className="w-5 h-5 text-purple-400 mt-0.5" />
              <div>
                <div className="text-white font-medium">Attendees</div>
                <div className="text-purple-300 text-sm">
                  {attendeeCount} {attendeeCount === 1 ? 'person' : 'people'} going
                  {event.max_attendees && ` • ${event.max_attendees - attendeeCount} spots left`}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3 bg-purple-900/30 p-4 rounded-lg">
              <Clock className="w-5 h-5 text-purple-400 mt-0.5" />
              <div>
                <div className="text-white font-medium">Membership Tier</div>
                <div className="text-purple-300 text-sm capitalize">
                  {event.required_tier || 'All'} members and above
                </div>
              </div>
            </div>
          </div>

          {user && new Date(event.date) >= new Date() && (
            <div className="flex gap-3 pt-4">
              {userRsvp?.status === 'going' ? (
                <Button 
                  onClick={() => rsvpMutation.mutate('not_going')}
                  className="flex-1 bg-green-600 hover:bg-green-700"
                >
                  <CheckCircle className="w-4 h-4 mr-2" />
                  You're Going!
                </Button>
              ) : (
                <Button 
                  onClick={() => rsvpMutation.mutate('going')}
                  className="flex-1 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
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