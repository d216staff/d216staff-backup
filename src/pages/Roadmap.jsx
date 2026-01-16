import React from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Circle, Clock, Sparkles } from "lucide-react";
import { motion } from "framer-motion";

export default function Roadmap() {
  const phases = [
    {
      title: "Phase 1: Core Staff Operations",
      status: "completed",
      items: [
        { name: "Calendar View & Tonight's List Selection", done: true },
        { name: "Staff View of Tonight's List (All 5 Categories)", done: true },
        { name: "Eventbrite Integration & Ticket Management", done: true },
        { name: "Staff Check-In System", done: true },
        { name: "Door Sales with Full & Discounted Tickets", done: true },
        { name: "Volunteer Management System", done: true },
        { name: "Complementary Guest Management", done: true },
        { name: "Member Management & Sync", done: true },
        { name: "Member's Guest Tracking (Annual Allowances)", done: true },
        { name: "End of Event Checklist with Assignments", done: true },
        { name: "Marquee Events Vendor Check-In", done: true },
        { name: "Humanitix Integration", done: true },
        { name: "WordPress/WooCommerce Data Sync", done: true },
        { name: "Circle.so Community Sync", done: true },
      ]
    },
    {
      title: "Phase 2: Member Experience",
      status: "completed",
      items: [
        { name: "Public Website & Event Discovery", done: true },
        { name: "Membership Plans & Tiers", done: true },
        { name: "Member Profile Management", done: true },
        { name: "Event RSVP System", done: true },
        { name: "Video Library", done: true },
        { name: "Journal (Blog)", done: true },
        { name: "Community Chat", done: true },
        { name: "Shop & Cart", done: true },
        { name: "Guest Pass Management", done: true },
      ]
    },
    {
      title: "Phase 3: Admin & Content Management",
      status: "completed",
      items: [
        { name: "Admin Dashboard", done: true },
        { name: "Event Creation & Management", done: true },
        { name: "Recurring Events", done: true },
        { name: "Venue Management", done: true },
        { name: "Media Library", done: true },
        { name: "Subscription Plan Management", done: true },
        { name: "Bulk Event Import from Eventbrite", done: true },
        { name: "Automated Sync Scheduling", done: true },
      ]
    },
    {
      title: "Phase 4: Enhancements & Polish",
      status: "in-progress",
      items: [
        { name: "QR Code Check-In Scanning", done: false },
        { name: "Advanced Analytics & Reporting", done: false },
        { name: "Email Notification System", done: false },
        { name: "Mobile App Optimization", done: false },
        { name: "Member Referral Program", done: false },
      ]
    },
    {
      title: "Phase 5: Future Considerations",
      status: "planned",
      items: [
        { name: "Payment Processing Integration", done: false },
        { name: "Advanced Member Perks System", done: false },
        { name: "Event Waitlist Management", done: false },
        { name: "Automated Marketing Campaigns", done: false },
        { name: "Member Community Forums", done: false },
        { name: "Virtual Event Hosting", done: false },
      ]
    }
  ];

  const getStatusColor = (status) => {
    switch (status) {
      case "completed": return "bg-green-500";
      case "in-progress": return "bg-blue-500";
      case "planned": return "bg-purple-500";
      default: return "bg-gray-500";
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case "completed": return <CheckCircle2 className="w-5 h-5" />;
      case "in-progress": return <Clock className="w-5 h-5" />;
      case "planned": return <Circle className="w-5 h-5" />;
      default: return <Circle className="w-5 h-5" />;
    }
  };

  const getStatusLabel = (status) => {
    switch (status) {
      case "completed": return "Completed";
      case "in-progress": return "In Progress";
      case "planned": return "Planned";
      default: return "Unknown";
    }
  };

  return (
    <div className="min-h-screen pt-6 pb-20">
      <div className="max-w-5xl mx-auto px-4">
        {/* Header */}
        <div className="text-center mb-12">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="flex items-center justify-center gap-3 mb-4">
              <Sparkles className="w-8 h-8 text-[#3210FC]" />
              <h1 className="text-4xl font-bold text-white">Product Roadmap</h1>
            </div>
            <p className="text-[#727CFF] text-lg">
              Track our progress and upcoming features for District 216 Staff & Member Platform
            </p>
          </motion.div>
        </div>

        {/* Legend */}
        <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent border-[#3210FC]/50 p-4 mb-8">
          <div className="flex flex-wrap gap-4 justify-center">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-green-500" />
              <span className="text-white text-sm">Completed</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-blue-500" />
              <span className="text-white text-sm">In Progress</span>
            </div>
            <div className="flex items-center gap-2">
              <Circle className="w-5 h-5 text-purple-500" />
              <span className="text-white text-sm">Planned</span>
            </div>
          </div>
        </Card>

        {/* Phases */}
        <div className="space-y-6">
          {phases.map((phase, phaseIndex) => (
            <motion.div
              key={phase.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: phaseIndex * 0.1 }}
            >
              <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent border-[#3210FC]/50 p-6">
                <div className="flex items-start gap-4 mb-4">
                  <div className={`p-2 rounded-lg ${getStatusColor(phase.status)}`}>
                    {getStatusIcon(phase.status)}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h2 className="text-2xl font-bold text-white">{phase.title}</h2>
                      <Badge className={`${getStatusColor(phase.status)} text-white`}>
                        {getStatusLabel(phase.status)}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-[#727CFF]">
                      <span>{phase.items.filter(i => i.done).length} of {phase.items.length} completed</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  {phase.items.map((item, itemIndex) => (
                    <div
                      key={itemIndex}
                      className="flex items-center gap-3 p-3 rounded-lg bg-[#20124D]/50 hover:bg-[#20124D]/70 transition-colors"
                    >
                      {item.done ? (
                        <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0" />
                      ) : (
                        <Circle className="w-5 h-5 text-[#727CFF] flex-shrink-0" />
                      )}
                      <span className={`text-sm ${item.done ? 'text-white' : 'text-[#727CFF]'}`}>
                        {item.name}
                      </span>
                    </div>
                  ))}
                </div>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Footer Note */}
        <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent border-[#3210FC]/50 p-6 mt-8 text-center">
          <p className="text-[#727CFF]">
            Last Updated: January 2026 • Have feedback? Contact the District 216 team
          </p>
        </Card>
      </div>
    </div>
  );
}