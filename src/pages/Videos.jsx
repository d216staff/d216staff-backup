import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Search, PlayCircle, Clock, Shield, Plus, Edit, Trash2 } from "lucide-react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { toast } from "sonner";
import ImageUpload from "../components/shared/ImageUpload";

export default function Videos() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [editingVideo, setEditingVideo] = useState(null);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: () => base44.auth.me().catch(() => null),
  });

  const { data: videos, isLoading } = useQuery({
    queryKey: ['videos'],
    queryFn: () => base44.entities.Video.list("-created_date"),
    initialData: [],
  });

  const createVideoMutation = useMutation({
    mutationFn: (data) => base44.entities.Video.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['videos'] });
      setShowForm(false);
      setEditingVideo(null);
      toast.success('Video added!');
    },
  });

  const updateVideoMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Video.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['videos'] });
      setShowForm(false);
      setEditingVideo(null);
      toast.success('Video updated!');
    },
  });

  const deleteVideoMutation = useMutation({
    mutationFn: (id) => base44.entities.Video.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['videos'] });
      toast.success('Video deleted!');
    },
  });

  const hasAccess = !!user;
  const isAdmin = user?.role === 'admin';

  const filteredVideos = videos.filter(video => {
    const matchesSearch = video.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         video.speaker_name?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === "all" || video.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const VideoFormDialog = () => {
    const [formData, setFormData] = useState({
      title: editingVideo?.title || '',
      description: editingVideo?.description || '',
      video_url: editingVideo?.video_url || '',
      thumbnail_url: editingVideo?.thumbnail_url || '',
      speaker_name: editingVideo?.speaker_name || '',
      duration_minutes: editingVideo?.duration_minutes || '',
      category: editingVideo?.category || 'interview',
      event_date: editingVideo?.event_date || ''
    });

    const handleSubmit = (e) => {
      e.preventDefault();
      const videoData = {
        ...formData,
        duration_minutes: formData.duration_minutes ? parseInt(formData.duration_minutes) : null
      };

      if (editingVideo) {
        updateVideoMutation.mutate({ id: editingVideo.id, data: videoData });
      } else {
        createVideoMutation.mutate(videoData);
      }
    };

    return (
      <Dialog open={showForm} onOpenChange={(open) => {
        setShowForm(open);
        if (!open) setEditingVideo(null);
      }}>
        <DialogContent className="bg-[#0f0a2e] border-white/[0.08] max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-white text-2xl">
              {editingVideo ? 'Edit Video' : 'Add Video'}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm text-[#727CFF] mb-2">Title *</label>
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

            <div>
              <label className="block text-sm text-[#727CFF] mb-2">Video URL (YouTube or direct) *</label>
              <Input
                value={formData.video_url}
                onChange={(e) => setFormData({...formData, video_url: e.target.value})}
                className="bg-white/[0.05] border-white/[0.08] text-white"
                placeholder="https://youtube.com/watch?v=..."
                required
              />
            </div>

            <ImageUpload
              value={formData.thumbnail_url}
              onChange={(url) => setFormData({...formData, thumbnail_url: url})}
              label="Thumbnail Image"
            />

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-[#727CFF] mb-2">Speaker Name</label>
                <Input
                  value={formData.speaker_name}
                  onChange={(e) => setFormData({...formData, speaker_name: e.target.value})}
                  className="bg-white/[0.05] border-white/[0.08] text-white"
                />
              </div>

              <div>
                <label className="block text-sm text-[#727CFF] mb-2">Duration (minutes)</label>
                <Input
                  type="number"
                  value={formData.duration_minutes}
                  onChange={(e) => setFormData({...formData, duration_minutes: e.target.value})}
                  className="bg-white/[0.05] border-white/[0.08] text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-[#727CFF] mb-2">Category</label>
                <Select value={formData.category} onValueChange={(val) => setFormData({...formData, category: val})}>
                  <SelectTrigger className="bg-white/[0.05] border-white/[0.08] text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="interview">Interview</SelectItem>
                    <SelectItem value="workshop">Workshop</SelectItem>
                    <SelectItem value="panel">Panel</SelectItem>
                    <SelectItem value="marquee_event">Marquee Event</SelectItem>
                    <SelectItem value="district_house">District House</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="block text-sm text-[#727CFF] mb-2">Event Date</label>
                <Input
                  type="date"
                  value={formData.event_date}
                  onChange={(e) => setFormData({...formData, event_date: e.target.value})}
                  className="bg-white/[0.05] border-white/[0.08] text-white"
                />
              </div>
            </div>

            <div className="flex gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setShowForm(false);
                  setEditingVideo(null);
                }}
                className="flex-1 border-white/[0.08] text-[#727CFF]"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createVideoMutation.isPending || updateVideoMutation.isPending}
                className="flex-1 bg-[#3210FC] hover:bg-[#3210FC]/90 text-white"
              >
                {editingVideo ? 'Update Video' : 'Add Video'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    );
  };

  if (!hasAccess) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="d216-glass rounded-2xl p-10 text-center max-w-md">
          <div className="w-16 h-16 rounded-2xl bg-white/[0.06] flex items-center justify-center mx-auto mb-6">
            <Shield className="w-8 h-8 text-[#727CFF]" />
          </div>
          <h1 className="d216-heading text-2xl font-bold text-white mb-3">Members Only</h1>
          <p className="text-white/50 mb-8 leading-relaxed">
            Access to our "Change Your Lens Series" video library is exclusive to District 216 members.
          </p>
          <div className="space-y-3">
            <button
              onClick={() => base44.auth.redirectToLogin(window.location.pathname)}
              className="w-full d216-btn-primary text-white py-3.5 rounded-xl font-medium"
            >
              Sign In
            </button>
            <button
              onClick={() => navigate(createPageUrl("Memberships"))}
              className="w-full border border-white/[0.08] text-white/60 hover:text-white hover:bg-white/[0.04] py-3.5 rounded-xl font-medium transition-all"
            >
              Become a Member
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pb-8">
      {/* Header */}
      <div className="px-4 md:px-8 pt-8 pb-6">
        <div className="flex justify-between items-start max-w-7xl mx-auto">
          <div>
            <p className="text-[#727CFF]/60 text-sm font-medium tracking-[0.15em] uppercase mb-2">Watch</p>
            <h1 className="d216-heading text-3xl font-bold text-white mb-1.5 flex items-center gap-3">
              <PlayCircle className="w-8 h-8 text-[#3210FC]" />
              Change Your Lens Series
            </h1>
            <p className="text-white/40 text-[15px]">
              Explore dozens of full length interviews, presentations and discussion panels from both our evenings at The District House and our Marquee Events.
            </p>
          </div>
          {isAdmin && (
            <Button
              onClick={() => {
                setEditingVideo(null);
                setShowForm(true);
              }}
              className="bg-[#3210FC] hover:bg-[#3210FC]/90 text-white"
              size="sm"
            >
              <Plus className="w-4 h-4 mr-1" />
              Add
            </Button>
          )}
        </div>
      </div>

      {/* Search */}
      <div className="px-4 mb-4 max-w-7xl mx-auto">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-4 h-4 text-white/25" />
          <Input
            placeholder="Search videos..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-11 h-12 bg-white/[0.04] border-white/[0.06] text-white placeholder:text-white/25 rounded-xl"
          />
        </div>
      </div>

      {/* Category Filter */}
      <div className="px-4 mb-6 overflow-x-auto max-w-7xl mx-auto">
        <Tabs value={selectedCategory} onValueChange={setSelectedCategory}>
          <TabsList className="bg-white/[0.04] border border-white/[0.06] w-full justify-start rounded-xl p-1">
            {['all', 'interview', 'workshop', 'panel', 'marquee_event'].map(cat => (
              <TabsTrigger 
                key={cat} 
                value={cat} 
                className="text-xs rounded-lg data-[state=active]:bg-[#3210FC] data-[state=active]:text-white text-white/40 capitalize"
              >
                {cat === 'all' ? 'All' : cat === 'marquee_event' ? 'Marquee' : cat + 's'}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      {/* Video Grid */}
      <div className="px-4 max-w-7xl mx-auto grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredVideos.map((video, index) => (
          <motion.div
            key={video.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
          >
            <div className="d216-card-hover overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.03] backdrop-blur-sm group">
              <div className="flex gap-3 p-3">
                <a href={video.video_url} target="_blank" rel="noopener noreferrer" className="flex-shrink-0">
                  <div className="relative w-36 h-24 rounded-xl overflow-hidden">
                    {video.thumbnail_url ? (
                      <img src={video.thumbnail_url} alt={video.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-[#3210FC] to-[#727CFF] flex items-center justify-center">
                        <PlayCircle className="w-12 h-12 text-white opacity-70" />
                      </div>
                    )}
                    {video.duration_minutes && (
                      <div className="absolute bottom-1.5 right-1.5 bg-black/80 text-white text-[10px] px-1.5 py-0.5 rounded-md flex items-center gap-1 font-medium">
                        <Clock className="w-2.5 h-2.5" />
                        {video.duration_minutes}min
                      </div>
                    )}
                  </div>
                </a>

                <div className="flex-1 min-w-0">
                  <a href={video.video_url} target="_blank" rel="noopener noreferrer">
                    <h3 className="d216-heading font-semibold text-white text-sm mb-1 line-clamp-2 hover:text-[#727CFF] transition-colors">{video.title}</h3>
                  </a>
                  {video.speaker_name && (
                    <p className="text-xs text-[#727CFF]/60 mb-2">{video.speaker_name}</p>
                  )}
                  <p className="text-xs text-white/40 line-clamp-2 leading-relaxed">{video.description}</p>
                </div>

                {isAdmin && (
                  <div className="flex flex-col gap-1">
                    <button
                      onClick={() => {
                        setEditingVideo(video);
                        setShowForm(true);
                      }}
                      className="w-8 h-8 rounded-xl flex items-center justify-center text-white/30 hover:text-[#3210FC] hover:bg-white/[0.04] transition-all"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => {
                        if (confirm('Delete this video?')) {
                          deleteVideoMutation.mutate(video.id);
                        }
                      }}
                      className="w-8 h-8 rounded-xl flex items-center justify-center text-white/30 hover:text-red-400 hover:bg-red-500/10 transition-all"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {filteredVideos.length === 0 && !isLoading && (
        <div className="text-center py-24">
          <div className="w-16 h-16 rounded-2xl bg-white/[0.04] flex items-center justify-center mx-auto mb-5">
            <PlayCircle className="w-8 h-8 text-[#727CFF]" />
          </div>
          <p className="text-white/60 text-lg font-medium mb-1">No videos found</p>
          <p className="text-white/30 text-sm">Try adjusting your search or filters</p>
        </div>
      )}

      {showForm && <VideoFormDialog />}
    </div>
  );
}