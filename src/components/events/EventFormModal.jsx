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
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { ExternalLink, Info, RefreshCw, Calendar } from "lucide-react";
import ImageUpload from "../shared/ImageUpload";
import { addDays, addWeeks, addMonths, format, getDay, setDay } from "date-fns";

const DAYS_OF_WEEK = [
  { value: 0, label: "Sun" },
  { value: 1, label: "Mon" },
  { value: 2, label: "Tue" },
  { value: 3, label: "Wed" },
  { value: 4, label: "Thu" },
  { value: 5, label: "Fri" },
  { value: 6, label: "Sat" },
];

export default function EventFormModal({ event, onClose }) {
  const queryClient = useQueryClient();
  const formatDateForInput = (dateString) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  };

  const [formData, setFormData] = useState({
    title: event?.title || "",
    description: event?.description || "",
    event_type: event?.event_type || "district_house",
    category: event?.category || "workshop",
    date: formatDateForInput(event?.date),
    venue_id: event?.venue_id || "",
    location: event?.location || "",
    image_url: event?.image_url || "",
    speaker_names: event?.speaker_names?.join(", ") || "",
    max_attendees: event?.max_attendees || "",
    required_tier: event?.required_tier || "online",
    eventbrite_id: event?.eventbrite_id || "",
    eventbrite_url: event?.eventbrite_url || "",
    eventbrite_discount_url: event?.eventbrite_discount_url || "",
    humanitix_id: event?.humanitix_id || "",
    humanitix_url: event?.humanitix_url || "",
    is_recurring: event?.is_recurring || false,
    recurrence_pattern: event?.recurrence_pattern || "weekly",
    recurrence_days: event?.recurrence_days || [],
    recurrence_end_date: event?.recurrence_end_date || ""
  });

  const [generatedDates, setGeneratedDates] = useState([]);
  const [showPreview, setShowPreview] = useState(false);

  const { data: venues = [] } = useQuery({
    queryKey: ['venues'],
    queryFn: async () => {
      const allVenues = await base44.entities.Venue.list();
      return allVenues.filter(v => v.is_active);
    },
    initialData: [],
  });

  const generateRecurringDates = () => {
    if (!formData.date || !formData.recurrence_end_date) {
      toast.error("Please set start date and end date");
      return [];
    }

    const startDate = new Date(formData.date);
    const endDate = new Date(formData.recurrence_end_date);
    const dates = [];
    let currentDate = new Date(startDate);

    while (currentDate <= endDate) {
      if (formData.recurrence_pattern === "daily") {
        dates.push(new Date(currentDate));
        currentDate = addDays(currentDate, 1);
      } else if (formData.recurrence_pattern === "weekly") {
        if (formData.recurrence_days.length > 0) {
          formData.recurrence_days.forEach(day => {
            const dayDate = setDay(currentDate, day, { weekStartsOn: 0 });
            if (dayDate >= startDate && dayDate <= endDate && !dates.some(d => d.getTime() === dayDate.getTime())) {
              dates.push(new Date(dayDate));
            }
          });
          currentDate = addWeeks(currentDate, 1);
        } else {
          dates.push(new Date(currentDate));
          currentDate = addWeeks(currentDate, 1);
        }
      } else if (formData.recurrence_pattern === "biweekly") {
        if (formData.recurrence_days.length > 0) {
          formData.recurrence_days.forEach(day => {
            const dayDate = setDay(currentDate, day, { weekStartsOn: 0 });
            if (dayDate >= startDate && dayDate <= endDate && !dates.some(d => d.getTime() === dayDate.getTime())) {
              dates.push(new Date(dayDate));
            }
          });
          currentDate = addWeeks(currentDate, 2);
        } else {
          dates.push(new Date(currentDate));
          currentDate = addWeeks(currentDate, 2);
        }
      } else if (formData.recurrence_pattern === "monthly") {
        dates.push(new Date(currentDate));
        currentDate = addMonths(currentDate, 1);
      }
    }

    const sortedDates = dates.sort((a, b) => a.getTime() - b.getTime());
    setGeneratedDates(sortedDates);
    setShowPreview(true);
    return sortedDates;
  };

  const saveMutation = useMutation({
    mutationFn: (data) => {
      const eventData = {
        ...data,
        speaker_names: data.speaker_names.split(",").map(s => s.trim()).filter(Boolean),
        max_attendees: data.max_attendees ? parseInt(data.max_attendees) : null,
        venue_id: data.venue_id || null,
        eventbrite_id: data.eventbrite_id || null,
        eventbrite_url: data.eventbrite_url || null,
        eventbrite_discount_url: data.eventbrite_discount_url || null,
        humanitix_id: data.humanitix_id || null,
        humanitix_url: data.humanitix_url || null,
        is_recurring: data.is_recurring || false,
        recurrence_pattern: data.is_recurring ? data.recurrence_pattern : null,
        recurrence_days: data.is_recurring ? data.recurrence_days : null,
        recurrence_end_date: data.is_recurring ? data.recurrence_end_date : null
      };
      
      if (event) {
        return base44.entities.Event.update(event.id, eventData);
      } else {
        return base44.entities.Event.create(eventData);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['marquee-events'] });
      queryClient.invalidateQueries({ queryKey: ['all-staff-events'] });
      queryClient.invalidateQueries({ queryKey: ['staff-events'] });
      toast.success(event ? 'Event updated!' : 'Event created!');
      onClose();
    },
  });

  const generateEventsMutation = useMutation({
    mutationFn: async () => {
      const dates = generatedDates.length > 0 ? generatedDates : generateRecurringDates();
      if (dates.length === 0) return;

      const baseTime = new Date(formData.date);
      const hours = baseTime.getHours();
      const minutes = baseTime.getMinutes();

      const parentEvent = await base44.entities.Event.create({
        title: formData.title,
        description: formData.description,
        event_type: formData.event_type,
        category: formData.category,
        date: formData.date,
        venue_id: formData.venue_id || null,
        location: formData.location,
        image_url: formData.image_url,
        speaker_names: formData.speaker_names.split(",").map(s => s.trim()).filter(Boolean),
        max_attendees: formData.max_attendees ? parseInt(formData.max_attendees) : null,
        required_tier: formData.required_tier,
        is_recurring: true,
        recurrence_pattern: formData.recurrence_pattern,
        recurrence_days: formData.recurrence_days,
        recurrence_end_date: formData.recurrence_end_date
      });

      const childEvents = dates.slice(1).map(date => {
        const eventDate = new Date(date);
        eventDate.setHours(hours, minutes, 0, 0);
        
        return {
          title: formData.title,
          description: formData.description,
          event_type: formData.event_type,
          category: formData.category,
          date: eventDate.toISOString(),
          venue_id: formData.venue_id || null,
          location: formData.location,
          image_url: formData.image_url,
          speaker_names: formData.speaker_names.split(",").map(s => s.trim()).filter(Boolean),
          max_attendees: formData.max_attendees ? parseInt(formData.max_attendees) : null,
          required_tier: formData.required_tier,
          parent_event_id: parentEvent.id
        };
      });

      if (childEvents.length > 0) {
        await base44.entities.Event.bulkCreate(childEvents);
      }

      return { count: dates.length };
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['all-staff-events'] });
      toast.success(`Created ${result.count} recurring events!`);
      onClose();
    },
    onError: (error) => {
      toast.error(`Failed to create events: ${error.message}`);
    }
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    saveMutation.mutate(formData);
  };

  const toggleRecurrenceDay = (day) => {
    const days = formData.recurrence_days.includes(day)
      ? formData.recurrence_days.filter(d => d !== day)
      : [...formData.recurrence_days, day];
    setFormData({ ...formData, recurrence_days: days });
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="bg-[#0f0a2e] border-white/[0.08] max-w-2xl max-h-[90vh] overflow-y-auto">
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
              className="bg-white/[0.05] border-white/[0.08] text-white"
              required
            />
          </div>

          <div>
            <label className="block text-sm text-[#727CFF] mb-2">Description</label>
            <Textarea
              value={formData.description}
              onChange={(e) => setFormData({...formData, description: e.target.value})}
              className="bg-white/[0.05] border-white/[0.08] text-white h-24"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-[#727CFF] mb-2">Event Type *</label>
              <Select value={formData.event_type} onValueChange={(val) => setFormData({...formData, event_type: val})}>
                <SelectTrigger className="bg-white/[0.05] border-white/[0.08] text-white">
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
                <SelectTrigger className="bg-white/[0.05] border-white/[0.08] text-white">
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
              className="bg-white/[0.05] border-white/[0.08] text-white"
              required
            />
          </div>

          {/* Recurring Event Section */}
          <div className="pt-4 border-t border-white/[0.08]">
            <div className="flex items-center gap-3 mb-4">
              <Checkbox
                id="is_recurring"
                checked={formData.is_recurring}
                onCheckedChange={(checked) => setFormData({...formData, is_recurring: checked})}
              />
              <label htmlFor="is_recurring" className="text-white font-semibold flex items-center gap-2 cursor-pointer">
                <RefreshCw className="w-4 h-4 text-[#3210FC]" />
                Recurring Event
              </label>
            </div>

            {formData.is_recurring && (
              <div className="space-y-4 pl-6 border-l-2 border-white/[0.08]">
                <div>
                  <label className="block text-sm text-[#727CFF] mb-2">Recurrence Pattern</label>
                  <Select value={formData.recurrence_pattern} onValueChange={(val) => setFormData({...formData, recurrence_pattern: val})}>
                    <SelectTrigger className="bg-white/[0.05] border-white/[0.08] text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="daily">Daily</SelectItem>
                      <SelectItem value="weekly">Weekly</SelectItem>
                      <SelectItem value="biweekly">Biweekly</SelectItem>
                      <SelectItem value="monthly">Monthly</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {(formData.recurrence_pattern === "weekly" || formData.recurrence_pattern === "biweekly") && (
                  <div>
                    <label className="block text-sm text-[#727CFF] mb-2">Days of Week</label>
                    <div className="flex gap-2 flex-wrap">
                      {DAYS_OF_WEEK.map(day => (
                        <button
                          key={day.value}
                          type="button"
                          onClick={() => toggleRecurrenceDay(day.value)}
                          className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                            formData.recurrence_days.includes(day.value)
                              ? "bg-[#3210FC] text-white"
                              : "bg-white/[0.05] text-[#727CFF] hover:bg-[#3210FC]/40"
                          }`}
                        >
                          {day.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-sm text-[#727CFF] mb-2">Recurrence End Date</label>
                  <Input
                    type="date"
                    value={formData.recurrence_end_date}
                    onChange={(e) => setFormData({...formData, recurrence_end_date: e.target.value})}
                    className="bg-white/[0.05] border-white/[0.08] text-white"
                  />
                </div>

                <div className="flex gap-2">
                  <Button
                    type="button"
                    onClick={generateRecurringDates}
                    variant="outline"
                    className="border-white/[0.08] text-[#727CFF] hover:bg-white/[0.05]"
                  >
                    <Calendar className="w-4 h-4 mr-2" />
                    Preview Schedule
                  </Button>
                  <Button
                    type="button"
                    onClick={() => generateEventsMutation.mutate()}
                    disabled={generateEventsMutation.isPending}
                    className="bg-green-600 hover:bg-green-700 text-white"
                  >
                    <RefreshCw className={`w-4 h-4 mr-2 ${generateEventsMutation.isPending ? 'animate-spin' : ''}`} />
                    Generate All Events
                  </Button>
                </div>

                {showPreview && generatedDates.length > 0 && (
                  <div className="bg-white/[0.04] rounded-lg p-4 max-h-40 overflow-y-auto">
                    <p className="text-white font-semibold mb-2">{generatedDates.length} events will be created:</p>
                    <div className="space-y-1">
                      {generatedDates.map((date, idx) => (
                        <p key={idx} className="text-[#727CFF] text-sm">
                          {format(date, "EEEE, MMMM d, yyyy")}
                        </p>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm text-[#727CFF] mb-2">Venue</label>
            <Select value={formData.venue_id} onValueChange={(val) => setFormData({...formData, venue_id: val})}>
              <SelectTrigger className="bg-white/[0.05] border-white/[0.08] text-white">
                <SelectValue placeholder="Select a venue..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={null}>None (use custom location)</SelectItem>
                {venues.map(venue => (
                  <SelectItem key={venue.id} value={venue.id}>
                    {venue.name} - {venue.city}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="block text-sm text-[#727CFF] mb-2">Location (Custom)</label>
            <Input
              value={formData.location}
              onChange={(e) => setFormData({...formData, location: e.target.value})}
              className="bg-white/[0.05] border-white/[0.08] text-white"
              placeholder="Use if no venue selected"
            />
          </div>

          <ImageUpload
            value={formData.image_url}
            onChange={(url) => setFormData({...formData, image_url: url})}
            label="Event Image"
          />

          <div>
            <label className="block text-sm text-[#727CFF] mb-2">Speakers (comma separated)</label>
            <Input
              value={formData.speaker_names}
              onChange={(e) => setFormData({...formData, speaker_names: e.target.value})}
              className="bg-white/[0.05] border-white/[0.08] text-white"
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
                className="bg-white/[0.05] border-white/[0.08] text-white"
                placeholder="50"
              />
            </div>

            <div>
              <label className="block text-sm text-[#727CFF] mb-2">Required Tier</label>
              <Select value={formData.required_tier} onValueChange={(val) => setFormData({...formData, required_tier: val})}>
                <SelectTrigger className="bg-white/[0.05] border-white/[0.08] text-white">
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

          {/* Eventbrite Integration Section */}
          <div className="pt-4 border-t border-white/[0.08]">
            <div className="flex items-center gap-2 mb-3">
              <ExternalLink className="w-4 h-4 text-[#3210FC]" />
              <h3 className="text-white font-semibold">Eventbrite Integration</h3>
            </div>
            
            <div className="space-y-3">
              <div>
                <label className="block text-sm text-[#727CFF] mb-2 flex items-center gap-2">
                  Eventbrite Event ID
                  <Info className="w-3 h-3" title="Find this in your Eventbrite event URL" />
                </label>
                <Input
                  value={formData.eventbrite_id}
                  onChange={(e) => setFormData({...formData, eventbrite_id: e.target.value})}
                  className="bg-white/[0.05] border-white/[0.08] text-white"
                  placeholder="123456789"
                />
              </div>

              <div>
                <label className="block text-sm text-[#727CFF] mb-2">Eventbrite Full Price URL</label>
                <Input
                  value={formData.eventbrite_url}
                  onChange={(e) => setFormData({...formData, eventbrite_url: e.target.value})}
                  className="bg-white/[0.05] border-white/[0.08] text-white"
                  placeholder="https://www.eventbrite.com/e/..."
                />
              </div>

              <div>
                <label className="block text-sm text-[#727CFF] mb-2">Eventbrite Discount URL (Online Members)</label>
                <Input
                  value={formData.eventbrite_discount_url}
                  onChange={(e) => setFormData({...formData, eventbrite_discount_url: e.target.value})}
                  className="bg-white/[0.05] border-white/[0.08] text-white"
                  placeholder="https://www.eventbrite.com/e/...?discount=..."
                />
              </div>
            </div>
          </div>

          {/* Humanitix Integration Section */}
          <div className="pt-4 border-t border-white/[0.08]">
            <div className="flex items-center gap-2 mb-3">
              <ExternalLink className="w-4 h-4 text-purple-500" />
              <h3 className="text-white font-semibold">Humanitix Integration (Marquee)</h3>
            </div>
            
            <div className="space-y-3">
              <div>
                <label className="block text-sm text-[#727CFF] mb-2">Humanitix Event ID</label>
                <Input
                  value={formData.humanitix_id}
                  onChange={(e) => setFormData({...formData, humanitix_id: e.target.value})}
                  className="bg-white/[0.05] border-white/[0.08] text-white"
                  placeholder="abc123"
                />
              </div>

              <div>
                <label className="block text-sm text-[#727CFF] mb-2">Humanitix Ticket URL</label>
                <Input
                  value={formData.humanitix_url}
                  onChange={(e) => setFormData({...formData, humanitix_url: e.target.value})}
                  className="bg-white/[0.05] border-white/[0.08] text-white"
                  placeholder="https://humanitix.com/..."
                />
              </div>
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="flex-1 border-white/[0.08] text-[#727CFF]"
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