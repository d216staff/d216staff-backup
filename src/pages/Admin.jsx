import React from "react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Image, Calendar, BookOpen, Users, Video, MessageCircle, Shield, Crown, QrCode, Map } from "lucide-react";
import { motion } from "framer-motion";

export default function Admin() {
  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: () => base44.auth.me(),
  });

  if (user?.role !== 'admin') {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/50 p-8 text-center">
          <Shield className="w-16 h-16 text-[#727CFF] mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-white mb-2">Access Denied</h1>
          <p className="text-[#727CFF] mb-6">You need admin privileges to access this page.</p>
          <Link to={createPageUrl("Home")}>
            <Button className="bg-[#3210FC] hover:bg-[#3210FC]/90 text-white">
              Go Home
            </Button>
          </Link>
        </Card>
      </div>
    );
  }

  const adminSections = [
    {
      title: "QR Scanner",
      description: "Scan guest QR codes for check-in",
      icon: QrCode,
      url: createPageUrl("EventScanner"),
      color: "from-green-600 to-emerald-600"
    },
    {
      title: "Check-In Dashboard",
      description: "Monitor event attendance in real-time",
      icon: Users,
      url: createPageUrl("EventCheckInAdmin"),
      color: "from-cyan-600 to-blue-600"
    },
    {
      title: "Subscription Plans",
      description: "Manage membership plans and pricing",
      icon: Crown,
      url: createPageUrl("AdminPlans"),
      color: "from-yellow-600 to-orange-600"
    },
    {
      title: "Subscriptions",
      description: "Manage member subscriptions",
      icon: Crown,
      url: createPageUrl("AdminSubscriptions"),
      color: "from-purple-600 to-pink-600"
    },
    {
      title: "Media Library",
      description: "Manage images, videos, and documents",
      icon: Image,
      url: createPageUrl("MediaLibrary"),
      color: "from-purple-600 to-pink-600"
    },
    {
      title: "Events",
      description: "Create and manage events",
      icon: Calendar,
      url: createPageUrl("Events"),
      color: "from-blue-600 to-cyan-600"
    },
    {
      title: "Articles",
      description: "Manage journal articles",
      icon: BookOpen,
      url: createPageUrl("Journal"),
      color: "from-indigo-600 to-purple-600"
    },
    {
      title: "Videos",
      description: "Manage video library",
      icon: Video,
      url: createPageUrl("Videos"),
      color: "from-pink-600 to-rose-600"
    },
    {
      title: "Members",
      description: "Manage community members",
      icon: Users,
      url: createPageUrl("Profile"),
      color: "from-green-600 to-emerald-600"
    },
    {
      title: "Chat Moderation",
      description: "Monitor community chat",
      icon: MessageCircle,
      url: createPageUrl("Community"),
      color: "from-orange-600 to-amber-600"
    },
    {
      title: "Roadmap",
      description: "View product roadmap",
      icon: Map,
      url: createPageUrl("Roadmap"),
      color: "from-teal-600 to-cyan-600"
    }
  ];

  return (
    <div className="py-12 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <Shield className="w-16 h-16 text-[#3210FC] mx-auto mb-4" />
            <h1 className="text-4xl font-bold text-white mb-4">
              Admin Dashboard
            </h1>
            <p className="text-xl text-[#727CFF]">
              Manage your District 216 community
            </p>
          </motion.div>
        </div>

        {/* Admin Sections Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {adminSections.map((section, index) => (
            <motion.div
              key={section.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Link to={section.url}>
                <Card className="border-[#3210FC]/50 bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm p-6 hover:scale-105 transition-transform h-full">
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-r ${section.color} flex items-center justify-center mb-4`}>
                    <section.icon className="w-6 h-6 text-white" />
                  </div>
                  <h2 className="text-xl font-bold text-white mb-2">{section.title}</h2>
                  <p className="text-[#727CFF] text-sm">{section.description}</p>
                </Card>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}