
import React, { useState, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Search, PlayCircle, Clock, Shield, Plus, Edit, Trash2, Loader2, UploadCloud, X } from "lucide-react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { toast } from "sonner";

// ImageUpload component
const ImageUpload = ({ value, onChange, label, className }) => {
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef(null);

  const handleFileChange = async (event) => {
    const file = event.target.files[0];
    if (file) {
      await uploadImage(file);
    }
  };

  const handleDrop = async (event) => {
    event.preventDefault();
    const file = event.dataTransfer.files[0];
    if (file) {
      await uploadImage(file);
    }
  };

  const uploadImage = async (file) => {
    setIsUploading(true);
    try {
      const response = await base44.upload.image(file);
      if (response.url) {
        onChange(response.url);
        toast.success("Image uploaded successfully!");
      } else {
        toast.error("Failed to upload image. Please try again.");
      }
    } catch (error) {
      console.error("Error uploading image:", error);
      toast.error("Error uploading image. " + error.message);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = ""; // Reset file input
      }
    }
  };

  const handleDragOver = (event) => {
    event.preventDefault(); // Prevent default to allow drop
  };

  const handleRemoveImage = () => {
    onChange(''); // Clear the image URL
  };

  return (
    <div className={`space-y-2 ${className}`}>
      {label && <label className="block text-sm text-[#727CFF] mb-2">{label}</label>}
      {value ? (
        <div className="relative w-full h-48 rounded-lg overflow-hidden border border-[#3210FC]/50 group">
          <img src={value} alt="Uploaded" className="w-full h-full object-cover" />
          <button
            type="button"
            onClick={handleRemoveImage}
            className="absolute top-2 right-2 bg-red-500/80 hover:bg-red-600 p-1 rounded-full text-white transition-opacity opacity-0 group-hover:opacity-100"
            aria-label="Remove image"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div
          className="flex flex-col items-center justify-center w-full h-48 border-2 border-dashed border-[#3210FC]/50 rounded-lg cursor-pointer bg-[#3210FC]/10 hover:bg-[#3210FC]/20 transition-colors"
          onClick={() => fileInputRef.current?.click()}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
        >
          {isUploading ? (
            <Loader2 className="h-8 w-8 text-[#727CFF] animate-spin" />
          ) : (
            <>
              <UploadCloud className="h-8 w-8 text-[#727CFF]" />
              <p className="mt-2 text-sm text-[#727CFF]">Drag 'n' drop or click to upload</p>
              <p className="text-xs text-[#FEFEFE]/70">(Max 5MB)</p>
            </>
          )}
          <input
            id="file-upload"
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            className="hidden"
            accept="image/*"
          />
        </div>
      )}
    </div>
  );
};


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
    onError: (error) => {
      toast.error(`Failed to add video: ${error.message || 'Unknown error'}`);
    }
  });

  const updateVideoMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Video.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['videos'] });
      setShowForm(false);
      setEditingVideo(null);
      toast.success('Video updated!');
    },
    onError: (error) => {
      toast.error(`Failed to update video: ${error.message || 'Unknown error'}`);
    }
  });

  const deleteVideoMutation = useMutation({
    mutationFn: (id) => base44.entities.Video.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['videos'] });
      toast.success('Video deleted!');
    },
    onError: (error) => {
      toast.error(`Failed to delete video: ${error.message || 'Unknown error'}`);
    }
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
        <DialogContent className="bg-[#20124D] border-[#3210FC]/50 max-w-2xl max-h-[90vh] overflow-y-auto">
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

            <div>
              <label className="block text-sm text-[#727CFF] mb-2">Video URL (YouTube or direct) *</label>
              <Input
                value={formData.video_url}
                onChange={(e) => setFormData({...formData, video_url: e.target.value})}
                className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white"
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
                  className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white"
                />
              </div>

              <div>
                <label className="block text-sm text-[#727CFF] mb-2">Duration (minutes)</label>
                <Input
                  type="number"
                  value={formData.duration_minutes}
                  onChange={(e) => setFormData({...formData, duration_minutes: e.target.value})}
                  className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-[#727CFF] mb-2">Category</label>
                <Select value={formData.category} onValueChange={(val) => setFormData({...formData, category: val})}>
                  <SelectTrigger className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white">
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
                  className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white"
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
                className="flex-1 border-[#3210FC]/50 text-[#727CFF]"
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
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-2xl font-bold text-white mb-2 flex items-center gap-2">
              <PlayCircle className="w-7 h-7 text-[#3210FC]" />
              Change Your Lens Series
            </h1>
            <p className="text-[#FEFEFE] text-sm">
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
            <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/50 overflow-hidden hover:border-[#3210FC] transition-all">
              <div className="flex gap-3 p-3">
                <a href={video.video_url} target="_blank" rel="noopener noreferrer" className="flex-shrink-0">
                  <div className="relative w-32 h-24 rounded-lg overflow-hidden">
                    {video.thumbnail_url ? (
                      <img src={video.thumbnail_url} alt={video.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-[#3210FC] to-[#727CFF] flex items-center justify-center">
                        <PlayCircle className="w-12 h-12 text-white opacity-70" />
                      </div>
                    )}
                    {video.duration_minutes && (
                      <div className="absolute bottom-1 right-1 bg-black/80 text-white text-xs px-1.5 py-0.5 rounded flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {video.duration_minutes}min
                      </div>
                    )}
                  </div>
                </a>

                <div className="flex-1 min-w-0">
                  <a href={video.video_url} target="_blank" rel="noopener noreferrer">
                    <h3 className="font-semibold text-white text-sm mb-1 line-clamp-2 hover:text-[#3210FC] transition-colors">{video.title}</h3>
                  </a>
                  {video.speaker_name && (
                    <p className="text-xs text-[#727CFF] mb-2">{video.speaker_name}</p>
                  )}
                  <p className="text-xs text-[#FEFEFE] line-clamp-2">{video.description}</p>
                </div>

                {isAdmin && (
                  <div className="flex flex-col gap-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setEditingVideo(video);
                        setShowForm(true);
                      }}
                      className="text-[#3210FC] hover:bg-[#3210FC]/10 h-8 w-8 p-0"
                    >
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        if (confirm('Delete this video?')) {
                          deleteVideoMutation.mutate(video.id);
                        }
                      }}
                      className="text-red-400 hover:bg-red-500/10 h-8 w-8 p-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                )}
              </div>
            </Card>
          </motion.div>
        ))}
      </div>

      {filteredVideos.length === 0 && !isLoading && (
        <div className="text-center py-20">
          <PlayCircle className="w-16 h-16 text-[#727CFF] mx-auto mb-4" />
          <p className="text-[#FEFEFE]">No videos found</p>
        </div>
      )}

      {showForm && <VideoFormDialog />}
    </div>
  );
}
