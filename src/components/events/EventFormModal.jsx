import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

export default function EventFormModal({ event, onClose }) {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState({
    title: event?.title || "",
    description: event?.description || "",
    event_type: event?.event_type || "district_house",
    category: event?.category || "workshop",
    date: event?.date ? new Date(event.date).toISOString().slice(0, 16) : "",
    location: event?.location || "",
    image_url: event?.image_url || "",
    speaker_names: event?.speaker_names?.join(", ") || "",
    max_attendees: event?.max_attendees || "",
    required_tier: event?.required_tier || "online"
  });

  const saveMutation = useMutation({
    mutationFn: (data) => {
      const eventData = {
        ...data,
        speaker_names: data.speaker_names.split(",").map(s => s.trim()).filter(Boolean),
        max_attendees: data.max_attendees ? parseInt(data.max_attendees) : null
      };
      
      if (event) {
        return base44.entities.Event.update(event.id, eventData);
      } else {
        return base44.entities.Event.create(eventData);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
      toast.success(event ? 'Event updated!' : 'Event created!');
      onClose();
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    saveMutation.mutate(formData);
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="bg-[#20124D] border-[#3210FC]/50 max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-white text-2xl">
            {event ? 'Edit Event' : 'Create Event'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm text-[#727CFF] mb-2">Event Title *</label>
            <Input
              value={formData.title}
              onChange={(e) => setFormData({...formData, title: e.target.value})}
              className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white"
              required
            />
          </div>

          <div>
            <label className="block text-sm text-[#727CFF] mb-2">Description</label>
            <Textarea
              value={formData.description}
              onChange={(e) => setFormData({...formData, description: e.target.value})}
              className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white h-24"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-[#727CFF] mb-2">Event Type *</label>
              <Select value={formData.event_type} onValueChange={(val) => setFormData({...formData, event_type: val})}>
                <SelectTrigger className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="district_house">The District House</SelectItem>
                  <SelectItem value="marquee">Marquee Event</SelectItem>
                  <SelectItem value="online">Online Event</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="block text-sm text-[#727CFF] mb-2">Category</label>
              <Select value={formData.category} onValueChange={(val) => setFormData({...formData, category: val})}>
                <SelectTrigger className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="interview">Interview</SelectItem>
                  <SelectItem value="roundtable">Roundtable</SelectItem>
                  <SelectItem value="screening">Screening</SelectItem>
                  <SelectItem value="workshop">Workshop</SelectItem>
                  <SelectItem value="panel">Panel</SelectItem>
                  <SelectItem value="experience">Experience</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <label className="block text-sm text-[#727CFF] mb-2">Date & Time *</label>
            <Input
              type="datetime-local"
              value={formData.date}
              onChange={(e) => setFormData({...formData, date: e.target.value})}
              className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white"
              required
            />
          </div>

          <div>
            <label className="block text-sm text-[#727CFF] mb-2">Location</label>
            <Input
              value={formData.location}
              onChange={(e) => setFormData({...formData, location: e.target.value})}
              className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white"
              placeholder="The District House, Santa Barbara"
            />
          </div>

          <div>
            <label className="block text-sm text-[#727CFF] mb-2">Image URL</label>
            <Input
              value={formData.image_url}
              onChange={(e) => setFormData({...formData, image_url: e.target.value})}
              className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white"
              placeholder="https://..."
            />
          </div>

          <div>
            <label className="block text-sm text-[#727CFF] mb-2">Speakers (comma separated)</label>
            <Input
              value={formData.speaker_names}
              onChange={(e) => setFormData({...formData, speaker_names: e.target.value})}
              className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white"
              placeholder="Dr. Sarah Chen, Rick Doblin"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-[#727CFF] mb-2">Max Attendees</label>
              <Input
                type="number"
                value={formData.max_attendees}
                onChange={(e) => setFormData({...formData, max_attendees: e.target.value})}
                className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white"
                placeholder="50"
              />
            </div>

            <div>
              <label className="block text-sm text-[#727CFF] mb-2">Required Tier</label>
              <Select value={formData.required_tier} onValueChange={(val) => setFormData({...formData, required_tier: val})}>
                <SelectTrigger className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="online">Online</SelectItem>
                  <SelectItem value="tdh">TDH</SelectItem>
                  <SelectItem value="marquee">Marquee</SelectItem>
                  <SelectItem value="business">Business</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="flex-1 border-[#3210FC]/50 text-[#727CFF]"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={saveMutation.isPending}
              className="flex-1 bg-[#3210FC] hover:bg-[#3210FC]/90 text-white"
            >
              {event ? 'Update Event' : 'Create Event'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}