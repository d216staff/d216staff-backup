import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Image, Upload, Trash2, Edit, Plus, Search, X, Shield } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";

export default function MediaLibrary() {
  const [showUploadDialog, setShowUploadDialog] = useState(false);
  const [editingMedia, setEditingMedia] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");
  const [uploading, setUploading] = useState(false);

  const queryClient = useQueryClient();

  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: () => base44.auth.me(),
  });

  const { data: mediaFiles, isLoading } = useQuery({
    queryKey: ['media-files'],
    queryFn: () => base44.entities.MediaFile.list("-created_date"),
    initialData: [],
  });

  const createMediaMutation = useMutation({
    mutationFn: (mediaData) => base44.entities.MediaFile.create(mediaData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['media-files'] });
      setShowUploadDialog(false);
      toast.success('Media uploaded successfully');
    },
  });

  const updateMediaMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.MediaFile.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['media-files'] });
      setEditingMedia(null);
      toast.success('Media updated successfully');
    },
  });

  const deleteMediaMutation = useMutation({
    mutationFn: (id) => base44.entities.MediaFile.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['media-files'] });
      toast.success('Media deleted successfully');
    },
  });

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      
      const fileType = file.type.startsWith('image/') ? 'image' : 
                      file.type.startsWith('video/') ? 'video' :
                      file.type.startsWith('audio/') ? 'audio' : 'document';

      createMediaMutation.mutate({
        title: file.name,
        file_url,
        file_type: fileType,
        file_size: file.size,
        category: "general"
      });
    } catch (error) {
      toast.error('Failed to upload file');
    } finally {
      setUploading(false);
    }
  };

  if (user?.role !== 'admin') {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <Card className="bg-gradient-to-br from-purple-900/40 to-transparent backdrop-blur-sm border-purple-700/50 p-8 text-center">
          <Shield className="w-16 h-16 text-purple-400 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-white mb-2">Access Denied</h1>
          <p className="text-purple-300">Only admins can access the media library.</p>
        </Card>
      </div>
    );
  }

  const filteredMedia = mediaFiles.filter(media => {
    const matchesSearch = media.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = filterCategory === "all" || media.category === filterCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="py-6 px-4 pb-24">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2 flex items-center gap-3">
            <Image className="w-8 h-8 text-purple-400" />
            Media Library
          </h1>
          <p className="text-purple-300">Manage all media files for District 216</p>
        </div>

        {/* Actions Bar */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-purple-400" />
            <Input
              placeholder="Search media..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-purple-900/30 border-purple-700/50 text-white placeholder:text-purple-400"
            />
          </div>
          
          <Select value={filterCategory} onValueChange={setFilterCategory}>
            <SelectTrigger className="w-full sm:w-40 bg-purple-900/30 border-purple-700/50 text-white">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              <SelectItem value="event">Event</SelectItem>
              <SelectItem value="article">Article</SelectItem>
              <SelectItem value="logo">Logo</SelectItem>
              <SelectItem value="marketing">Marketing</SelectItem>
              <SelectItem value="general">General</SelectItem>
            </SelectContent>
          </Select>

          <Button
            onClick={() => setShowUploadDialog(true)}
            className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
          >
            <Plus className="w-4 h-4 mr-2" />
            Upload Media
          </Button>
        </div>

        {/* Media Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          <AnimatePresence>
            {filteredMedia.map((media, index) => (
              <motion.div
                key={media.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ delay: index * 0.05 }}
              >
                <Card className="bg-gradient-to-br from-purple-900/40 to-transparent backdrop-blur-sm border-purple-700/50 overflow-hidden group">
                  <div className="relative aspect-square">
                    {media.file_type === 'image' ? (
                      <img src={media.file_url} alt={media.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-purple-600 to-blue-600 flex items-center justify-center">
                        <Image className="w-12 h-12 text-white opacity-50" />
                      </div>
                    )}
                    
                    {/* Hover Actions */}
                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="text-white hover:bg-white/20"
                        onClick={() => setEditingMedia(media)}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="text-red-400 hover:bg-red-500/20"
                        onClick={() => {
                          if (confirm('Delete this media file?')) {
                            deleteMediaMutation.mutate(media.id);
                          }
                        }}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                  <div className="p-2">
                    <p className="text-sm text-white truncate">{media.title}</p>
                    <p className="text-xs text-purple-400">{media.category}</p>
                  </div>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {filteredMedia.length === 0 && !isLoading && (
          <div className="text-center py-20">
            <Image className="w-16 h-16 text-purple-400 mx-auto mb-4" />
            <p className="text-purple-300">No media files found</p>
          </div>
        )}

        {/* Upload Dialog */}
        <Dialog open={showUploadDialog} onOpenChange={setShowUploadDialog}>
          <DialogContent className="cosmic-bg border-purple-700/50">
            <DialogHeader>
              <DialogTitle className="text-white">Upload Media</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-purple-300 mb-2">Select File</label>
                <Input
                  type="file"
                  onChange={handleFileUpload}
                  disabled={uploading}
                  className="bg-purple-900/30 border-purple-700/50 text-white"
                  accept="image/*,video/*,audio/*,.pdf,.doc,.docx"
                />
              </div>
              {uploading && (
                <p className="text-sm text-purple-400">Uploading...</p>
              )}
            </div>
          </DialogContent>
        </Dialog>

        {/* Edit Dialog */}
        {editingMedia && (
          <Dialog open={!!editingMedia} onOpenChange={() => setEditingMedia(null)}>
            <DialogContent className="cosmic-bg border-purple-700/50">
              <DialogHeader>
                <DialogTitle className="text-white">Edit Media</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm text-purple-300 mb-2">Title</label>
                  <Input
                    value={editingMedia.title}
                    onChange={(e) => setEditingMedia({...editingMedia, title: e.target.value})}
                    className="bg-purple-900/30 border-purple-700/50 text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm text-purple-300 mb-2">Description</label>
                  <Textarea
                    value={editingMedia.description || ''}
                    onChange={(e) => setEditingMedia({...editingMedia, description: e.target.value})}
                    className="bg-purple-900/30 border-purple-700/50 text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm text-purple-300 mb-2">Category</label>
                  <Select 
                    value={editingMedia.category} 
                    onValueChange={(value) => setEditingMedia({...editingMedia, category: value})}
                  >
                    <SelectTrigger className="bg-purple-900/30 border-purple-700/50 text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="event">Event</SelectItem>
                      <SelectItem value="article">Article</SelectItem>
                      <SelectItem value="logo">Logo</SelectItem>
                      <SelectItem value="marketing">Marketing</SelectItem>
                      <SelectItem value="general">General</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button
                  onClick={() => updateMediaMutation.mutate({ id: editingMedia.id, data: editingMedia })}
                  className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
                >
                  Save Changes
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>
    </div>
  );
}