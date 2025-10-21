import React from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar, MapPin, Users } from "lucide-react";
import { format } from "date-fns";
import { motion } from "framer-motion";

const typeColors = {
  district_house: "from-blue-500 to-cyan-600",
  marquee: "from-purple-500 to-pink-600",
  online: "from-indigo-500 to-purple-600"
};

const typeLabels = {
  district_house: "TDH",
  marquee: "Marquee",
  online: "Online"
};

export default function EventCard({ event, index, onClick, compact = false }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
    >
      <Card 
        onClick={onClick}
        className={`overflow-hidden border-purple-700/50 bg-gradient-to-br from-purple-900/40 to-transparent backdrop-blur-sm cursor-pointer hover:scale-105 transition-all duration-300 ${compact ? 'h-64' : 'h-96'}`}
      >
        <div className="relative h-full">
          {/* Background Image */}
          {event.image_url && (
            <img 
              src={event.image_url}
              alt={event.title}
              className="absolute inset-0 w-full h-full object-cover opacity-40"
            />
          )}
          <div className={`absolute inset-0 bg-gradient-to-br ${typeColors[event.event_type]} opacity-30`} />
          
          {/* Content */}
          <div className="relative h-full p-6 flex flex-col justify-between">
            <div>
              <Badge className={`bg-gradient-to-r ${typeColors[event.event_type]} text-white border-0 mb-3`}>
                {typeLabels[event.event_type]}
              </Badge>
              <h3 className={`font-bold text-white mb-2 line-clamp-2 ${compact ? 'text-lg' : 'text-xl'}`}>
                {event.title}
              </h3>
              {!compact && (
                <p className="text-purple-200 text-sm line-clamp-2 mb-4">
                  {event.description}
                </p>
              )}
            </div>
            
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-white text-sm">
                <Calendar className="w-4 h-4" />
                {format(new Date(event.date), "MMM d, yyyy • h:mm a")}
              </div>
              {event.location && (
                <div className="flex items-center gap-2 text-purple-200 text-sm">
                  <MapPin className="w-4 h-4" />
                  {event.location}
                </div>
              )}
              {event.speaker_names && event.speaker_names.length > 0 && (
                <div className="flex items-center gap-2 text-purple-200 text-sm">
                  <Users className="w-4 h-4" />
                  {event.speaker_names.join(", ")}
                </div>
              )}
            </div>
          </div>
        </div>
      </Card>
    </motion.div>
  );
}