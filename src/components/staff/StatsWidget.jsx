import React from "react";
import { Card } from "@/components/ui/card";
import { motion } from "framer-motion";

export default function StatsWidget({ 
  icon: Icon, 
  title, 
  value, 
  subtitle, 
  color, 
  bgColor, 
  onClick, 
  isActive 
}) {
  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
    >
      <Card 
        className={`
          p-6 cursor-pointer transition-all
          ${isActive 
            ? `bg-gradient-to-br ${bgColor} border-2 ${color}` 
            : `bg-gradient-to-br ${bgColor}/30 border ${color}/50 hover:border-2 hover:${color}`
          }
        `}
        onClick={onClick}
      >
        <div className="flex items-center gap-4">
          <div className={`p-3 bg-gradient-to-br ${bgColor} rounded-lg`}>
            <Icon className={`w-6 h-6 ${color.replace('border-', 'text-')}`} />
          </div>
          <div className="flex-1">
            <p className={`text-2xl font-bold ${isActive ? 'text-white' : 'text-white'}`}>
              {value}
            </p>
            <p className={`text-sm ${isActive ? 'text-white/90' : 'text-[#727CFF]'}`}>
              {title}
            </p>
            {subtitle && (
              <p className={`text-xs mt-1 ${isActive ? 'text-white/70' : 'text-[#727CFF]/70'}`}>
                {subtitle}
              </p>
            )}
          </div>
        </div>
      </Card>
    </motion.div>
  );
}