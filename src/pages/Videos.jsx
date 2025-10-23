import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Search, PlayCircle, Clock, Shield } from "lucide-react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function Videos() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const navigate = useNavigate();

  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: () => base44.auth.me().catch(() => null),
  });

  const { data: videos, isLoading } = useQuery({
    queryKey: ['videos'],
    queryFn: () => base44.entities.Video.list("-created_date"),
    initialData: [],
  });

  const hasAccess = !!user;

  const filteredVideos = videos.filter(video => {
    const matchesSearch = video.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         video.speaker_name?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === "all" || video.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  if (!hasAccess) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/50 p-8 text-center max-w-md">
          <Shield className="w-16 h-16 text-[#3210FC] mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-white mb-2">Members Only</h1>
          <p className="text-[#727CFF] mb-6">
            Access to our "Change Your Lens Series" video library is exclusive to District 216 members.
          </p>
          <div className="space-y-3">
            <button
              onClick={() => base44.auth.redirectToLogin(window.location.pathname)}
              className="w-full bg-gradient-to-r from-[#3210FC] to-[#727CFF] hover:from-[#2808d4] hover:to-[#5a6ce6] text-white py-3 rounded-lg font-medium transition-all"
            >
              Sign In
            </button>
            <button
              onClick={() => navigate(createPageUrl("Memberships"))}
              className="w-full border border-[#3210FC] text-[#727CFF] hover:bg-[#3210FC]/10 py-3 rounded-lg font-medium transition-all"
            >
              Become a Member
            </button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="pb-6">
      {/* Header */}
      <div className="px-4 pt-6 pb-4">
        <h1 className="text-2xl font-bold text-white mb-2 flex items-center gap-2">
          <PlayCircle className="w-7 h-7 text-[#3210FC]" />
          Change Your Lens Series
        </h1>
        <p className="text-[#FEFEFE] text-sm">
          Explore dozens of full length interviews, presentations and discussion panels from both our evenings at The District House and our Marquee Events.
        </p>
      </div>

      {/* Search */}
      <div className="px-4 mb-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-[#727CFF]" />
          <Input
            placeholder="Search videos..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 bg-[#3210FC]/20 border-[#3210FC]/50 text-white placeholder:text-[#727CFF]"
          />
        </div>
      </div>

      {/* Category Filter */}
      <div className="px-4 mb-6 overflow-x-auto">
        <Tabs value={selectedCategory} onValueChange={setSelectedCategory}>
          <TabsList className="bg-[#3210FC]/20 border border-[#3210FC]/50 w-full justify-start">
            <TabsTrigger value="all" className="text-xs data-[state=active]:bg-[#3210FC] data-[state=active]:text-white text-[#727CFF]">All</TabsTrigger>
            <TabsTrigger value="interview" className="text-xs data-[state=active]:bg-[#3210FC] data-[state=active]:text-white text-[#727CFF]">Interviews</TabsTrigger>
            <TabsTrigger value="workshop" className="text-xs data-[state=active]:bg-[#3210FC] data-[state=active]:text-white text-[#727CFF]">Workshops</TabsTrigger>
            <TabsTrigger value="panel" className="text-xs data-[state=active]:bg-[#3210FC] data-[state=active]:text-white text-[#727CFF]">Panels</TabsTrigger>
            <TabsTrigger value="marquee_event" className="text-xs data-[state=active]:bg-[#3210FC] data-[state=active]:text-white text-[#727CFF]">Marquee</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Video Grid */}
      <div className="px-4 space-y-4">
        {filteredVideos.map((video, index) => (
          <motion.div
            key={video.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
          >
            <a href={video.video_url} target="_blank" rel="noopener noreferrer">
              <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/50 overflow-hidden hover:border-[#3210FC] transition-all">
                <div className="relative h-48">
                  {video.thumbnail_url ? (
                    <img src={video.thumbnail_url} alt={video.title} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-[#3210FC] to-[#727CFF] flex items-center justify-center">
                      <PlayCircle className="w-16 h-16 text-white opacity-70" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                  <div className="absolute bottom-2 left-2 right-2">
                    <h3 className="font-semibold text-white text-sm mb-1 line-clamp-2">{video.title}</h3>
                  </div>
                  {video.duration_minutes && (
                    <div className="absolute top-2 right-2 bg-black/80 text-white text-xs px-2 py-1 rounded flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {video.duration_minutes}min
                    </div>
                  )}
                </div>
                <div className="p-3">
                  {video.speaker_name && (
                    <p className="text-sm text-[#727CFF] mb-2">{video.speaker_name}</p>
                  )}
                  <p className="text-xs text-[#FEFEFE] line-clamp-2">{video.description}</p>
                </div>
              </Card>
            </a>
          </motion.div>
        ))}
      </div>

      {filteredVideos.length === 0 && !isLoading && (
        <div className="text-center py-20">
          <PlayCircle className="w-16 h-16 text-[#727CFF] mx-auto mb-4" />
          <p className="text-[#FEFEFE]">No videos found</p>
        </div>
      )}
    </div>
  );
}