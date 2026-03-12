import React from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar, MapPin, Users } from "lucide-react";
import { format } from "date-fns";
import { motion } from "framer-motion";

const typeColors = {
  district_house: { badge: "bg-blue-500/90 text-white", glow: "from-blue-500/20 to-cyan-500/10" },
  marquee: { badge: "bg-purple-500/90 text-white", glow: "from-purple-500/20 to-pink-500/10" },
  online: { badge: "bg-indigo-500/90 text-white", glow: "from-indigo-500/20 to-purple-500/10" }
};

const typeLabels = {
  district_house: "TDH",
  marquee: "Marquee",
  online: "Online"
};

export default function EventCard({ event, index, onClick, compact = false }) {
  const colors = typeColors[event.event_type] || typeColors.district_house;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: (index || 0) * 0.08 }}
    >
      <div 
        onClick={onClick}
        className={`group relative overflow-hidden rounded-2xl cursor-pointer d216-card-hover ${compact ? 'h-56' : 'h-[380px]'}`}
        style={{
          background: 'rgba(50, 16, 252, 0.08)',
          border: '1px solid rgba(114, 124, 255, 0.12)',
        }}
      >
        {/* Background Image */}
        {event.image_url && (
          <img 
            src={event.image_url}
            alt={event.title}
            className="absolute inset-0 w-full h-full object-cover opacity-30 group-hover:opacity-40 group-hover:scale-105 transition-all duration-700"
          />
        )}
        
        {/* Gradient overlay */}
        <div className={`absolute inset-0 bg-gradient-to-b ${colors.glow}`} />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0f0a2e]/90 via-[#0f0a2e]/40 to-transparent" />
        
        {/* Content */}
        <div className="relative h-full p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <Badge className={`${colors.badge} border-0 text-[11px] font-semibold tracking-wider uppercase px-3 py-1 rounded-lg`}>
              {typeLabels[event.event_type]}
            </Badge>
            <h3 className={`d216-heading font-bold text-white mt-3 line-clamp-2 ${compact ? 'text-lg' : 'text-xl'} group-hover:text-white/90 transition-colors`}>
              {event.title}
            </h3>
            {!compact && event.description && (
              <p className="text-white/50 text-sm line-clamp-2 mt-2.5 leading-relaxed">
                {event.description}
              </p>
            )}
          </div>
          
          <div className="space-y-2">
            <div className="flex items-center gap-2.5 text-white/80 text-sm">
              <Calendar className="w-3.5 h-3.5 text-[#727CFF]" />
              <span>{format(new Date(event.date), "MMM d, yyyy \u00B7 h:mm a")}</span>
            </div>
            {event.location && (
              <div className="flex items-center gap-2.5 text-white/50 text-sm">
                <MapPin className="w-3.5 h-3.5 text-[#727CFF]/70" />
                <span className="truncate">{event.location}</span>
              </div>
            )}
            {event.speaker_names && event.speaker_names.length > 0 && (
              <div className="flex items-center gap-2.5 text-white/50 text-sm">
                <Users className="w-3.5 h-3.5 text-[#727CFF]/70" />
                <span className="truncate">{event.speaker_names.join(", ")}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}