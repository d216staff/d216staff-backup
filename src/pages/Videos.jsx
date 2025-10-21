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

  // Check if user has access (must be logged in for video library)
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
        <Card className="bg-gradient-to-br from-purple-900/40 to-transparent backdrop-blur-sm border-purple-700/50 p-8 text-center max-w-md">
          <Shield className="w-16 h-16 text-purple-400 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-white mb-2">Members Only</h1>
          <p className="text-purple-300 mb-6">
            Access to our "Change Your Lens Series" video library is exclusive to District 216 members.
          </p>
          <div className="space-y-3">
            <button
              onClick={() => base44.auth.redirectToLogin(window.location.pathname)}
              className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white py-3 rounded-lg font-medium"
            >
              Sign In
            </button>
            <button
              onClick={() => navigate(createPageUrl("Memberships"))}
              className="w-full border border-purple-700 text-purple-300 hover:bg-purple-900/30 py-3 rounded-lg font-medium"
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
          <PlayCircle className="w-7 h-7 text-purple-400" />
          Change Your Lens Series
        </h1>
        <p className="text-purple-300 text-sm">
          Explore dozens of full length interviews, presentations and discussion panels from both our evenings at The District House and our Marquee Events.
        </p>
      </div>

      {/* Search */}
      <div className="px-4 mb-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-purple-400" />
          <Input
            placeholder="Search videos..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 bg-purple-900/30 border-purple-700/50 text-white placeholder:text-purple-400"
          />
        </div>
      </div>

      {/* Category Filter */}
      <div className="px-4 mb-6 overflow-x-auto">
        <Tabs value={selectedCategory} onValueChange={setSelectedCategory}>
          <TabsList className="bg-purple-900/30 border border-purple-700/50 w-full justify-start">
            <TabsTrigger value="all" className="text-xs">All</TabsTrigger>
            <TabsTrigger value="interview" className="text-xs">Interviews</TabsTrigger>
            <TabsTrigger value="workshop" className="text-xs">Workshops</TabsTrigger>
            <TabsTrigger value="panel" className="text-xs">Panels</TabsTrigger>
            <TabsTrigger value="marquee_event" className="text-xs">Marquee</TabsTrigger>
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
              <Card className="bg-gradient-to-br from-purple-900/40 to-transparent backdrop-blur-sm border-purple-700/50 overflow-hidden">
                <div className="relative h-48">
                  {video.thumbnail_url ? (
                    <img src={video.thumbnail_url} alt={video.title} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-purple-600 to-blue-600 flex items-center justify-center">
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
                    <p className="text-sm text-purple-300 mb-2">{video.speaker_name}</p>
                  )}
                  <p className="text-xs text-purple-400 line-clamp-2">{video.description}</p>
                </div>
              </Card>
            </a>
          </motion.div>
        ))}
      </div>

      {filteredVideos.length === 0 && !isLoading && (
        <div className="text-center py-20">
          <PlayCircle className="w-16 h-16 text-purple-400 mx-auto mb-4" />
          <p className="text-purple-300">No videos found</p>
        </div>
      )}
    </div>
  );
}