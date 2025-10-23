
import React, { useState, useCallback, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label"; // New import for ImageUpload component
import { BookOpen, Calendar, User, Plus, Edit, Trash2, UploadCloud, X, Loader2 } from "lucide-react"; // Added UploadCloud, X, Loader2
import { format } from "date-fns";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { toast } from "sonner";

// ImageUpload Component
interface ImageUploadProps {
  value: string;
  onChange: (url: string) => void;
  label?: string;
}

const ImageUpload: React.FC<ImageUploadProps> = ({ value, onChange, label = "Image" }) => {
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error("Please upload an image file (e.g., JPG, PNG, GIF).");
      return;
    }

    setIsUploading(true);
    try {
      const uploadedFile = await base44.files.upload(file); // Assuming base44.files.upload returns { url: string }
      onChange(uploadedFile.url);
      toast.success("Image uploaded successfully!");
    } catch (error) {
      console.error("Image upload failed:", error);
      toast.error("Image upload failed. Please try again.");
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = ""; // Reset the file input to allow re-uploading the same file
      }
    }
  }, [onChange]);

  const handleRemoveImage = useCallback(() => {
    onChange("");
  }, [onChange]);

  return (
    <div>
      <Label className="block text-sm text-[#727CFF] mb-2">{label}</Label>
      {value ? (
        <div className="relative w-full h-48 rounded-md overflow-hidden group">
          <img src={value} alt={label} className="w-full h-full object-cover" />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={handleRemoveImage}
            className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity z-10 text-red-400 hover:bg-red-500/10"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      ) : (
        <div className="flex items-center justify-center w-full">
          <label
            htmlFor="dropzone-file"
            className="flex flex-col items-center justify-center w-full h-48 border-2 border-dashed rounded-lg cursor-pointer bg-[#3210FC]/20 border-[#3210FC]/50 hover:bg-[#3210FC]/30 transition-colors"
          >
            {isUploading ? (
              <Loader2 className="w-8 h-8 text-[#727CFF] animate-spin" />
            ) : (
              <>
                <UploadCloud className="w-8 h-8 mb-3 text-[#727CFF]" />
                <p className="mb-2 text-sm text-[#727CFF]">
                  <span className="font-semibold">Click to upload</span> or drag and drop
                </p>
                <p className="text-xs text-[#727CFF]">SVG, PNG, JPG or GIF</p>
              </>
            )}
            <input
              id="dropzone-file"
              type="file"
              className="hidden"
              onChange={handleFileChange}
              ref={fileInputRef}
              accept="image/*"
              disabled={isUploading}
            />
          </label>
        </div>
      )}
      {/* Fallback to direct URL input if no image is uploaded and not currently uploading */}
      {!value && !isUploading && (
        <div className="mt-2">
            <Input
              type="text"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder="Or paste image URL here"
              className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white"
            />
        </div>
      )}
    </div>
  );
};


export default function Journal() {
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [editingArticle, setEditingArticle] = useState(null);
  const queryClient = useQueryClient();

  const { data: articles, isLoading } = useQuery({
    queryKey: ['articles'],
    queryFn: () => base44.entities.Article.list("-published_date"),
    initialData: [],
  });

  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: () => base44.auth.me().catch(() => null),
  });

  const isAdmin = user?.role === 'admin';

  const createArticleMutation = useMutation({
    mutationFn: (data) => base44.entities.Article.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['articles'] });
      setShowForm(false);
      setEditingArticle(null);
      toast.success('Article created!');
    },
  });

  const updateArticleMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Article.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['articles'] });
      setShowForm(false);
      setEditingArticle(null);
      toast.success('Article updated!');
    },
  });

  const deleteArticleMutation = useMutation({
    mutationFn: (id) => base44.entities.Article.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['articles'] });
      toast.success('Article deleted!');
    },
  });

  const filteredArticles = selectedCategory === "all"
    ? articles
    : articles.filter(article => article.category === selectedCategory);

  const categoryColors = {
    research: "bg-blue-600",
    community: "bg-[#3210FC]",
    healing: "bg-green-600",
    policy: "bg-orange-600",
    culture: "bg-pink-600",
    science: "bg-cyan-600"
  };

  const ArticleFormDialog = () => {
    const [formData, setFormData] = useState({
      title: editingArticle?.title || '',
      content: editingArticle?.content || '',
      excerpt: editingArticle?.excerpt || '',
      cover_image_url: editingArticle?.cover_image_url || '',
      author_name: editingArticle?.author_name || user?.full_name || '',
      category: editingArticle?.category || 'research',
      published_date: editingArticle?.published_date || new Date().toISOString().split('T')[0],
      tags: editingArticle?.tags?.join(', ') || ''
    });

    const handleSubmit = (e) => {
      e.preventDefault();
      const articleData = {
        ...formData,
        tags: formData.tags.split(',').map(t => t.trim()).filter(Boolean)
      };

      if (editingArticle) {
        updateArticleMutation.mutate({ id: editingArticle.id, data: articleData });
      } else {
        createArticleMutation.mutate(articleData);
      }
    };

    return (
      <Dialog open={showForm} onOpenChange={(open) => {
        setShowForm(open);
        if (!open) setEditingArticle(null);
      }}>
        <DialogContent className="bg-[#20124D] border-[#3210FC]/50 max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-white text-2xl">
              {editingArticle ? 'Edit Article' : 'Create Article'}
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
              <label className="block text-sm text-[#727CFF] mb-2">Excerpt</label>
              <Textarea
                value={formData.excerpt}
                onChange={(e) => setFormData({...formData, excerpt: e.target.value})}
                className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white h-20"
                placeholder="Short description of the article..."
              />
            </div>

            <div>
              <label className="block text-sm text-[#727CFF] mb-2">Content (Markdown) *</label>
              <Textarea
                value={formData.content}
                onChange={(e) => setFormData({...formData, content: e.target.value})}
                className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white h-64 font-mono text-sm"
                required
              />
            </div>

            <ImageUpload
              value={formData.cover_image_url}
              onChange={(url) => setFormData({...formData, cover_image_url: url})}
              label="Cover Image"
            />

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-[#727CFF] mb-2">Category</label>
                <Select value={formData.category} onValueChange={(val) => setFormData({...formData, category: val})}>
                  <SelectTrigger className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="research">Research</SelectItem>
                    <SelectItem value="community">Community</SelectItem>
                    <SelectItem value="healing">Healing</SelectItem>
                    <SelectItem value="policy">Policy</SelectItem>
                    <SelectItem value="culture">Culture</SelectItem>
                    <SelectItem value="science">Science</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="block text-sm text-[#727CFF] mb-2">Published Date</label>
                <Input
                  type="date"
                  value={formData.published_date}
                  onChange={(e) => setFormData({...formData, published_date: e.target.value})}
                  className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm text-[#727CFF] mb-2">Author Name</label>
              <Input
                value={formData.author_name}
                onChange={(e) => setFormData({...formData, author_name: e.target.value})}
                className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white"
              />
            </div>

            <div>
              <label className="block text-sm text-[#727CFF] mb-2">Tags (comma separated)</label>
              <Input
                value={formData.tags}
                onChange={(e) => setFormData({...formData, tags: e.target.value})}
                className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white"
                placeholder="psychedelics, research, mental health"
              />
            </div>

            <div className="flex gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setShowForm(false);
                  setEditingArticle(null);
                }}
                className="flex-1 border-[#3210FC]/50 text-[#727CFF]"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createArticleMutation.isPending || updateArticleMutation.isPending || isUploading}
                className="flex-1 bg-[#3210FC] hover:bg-[#3210FC]/90 text-white"
              >
                {editingArticle ? 'Update Article' : 'Create Article'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    );
  };

  return (
    <div className="pb-6">
      {/* Header */}
      <div className="px-4 pt-6 pb-6">
        <div className="flex justify-between items-start">
          <div>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <BookOpen className="w-12 h-12 text-[#3210FC] mb-4" />
              <h1 className="text-3xl md:text-4xl font-bold text-white mb-4">
                From The Journal
              </h1>
              <p className="text-[#FEFEFE] text-lg">
                Insights, research, and stories from the psychedelic community
              </p>
            </motion.div>
          </div>
          {isAdmin && (
            <Button
              onClick={() => {
                setEditingArticle(null);
                setShowForm(true);
              }}
              className="bg-[#3210FC] hover:bg-[#3210FC]/90 text-white"
              size="sm"
            >
              <Plus className="w-4 h-4 mr-1" />
              Create
            </Button>
          )}
        </div>
      </div>

      {/* Category Filter */}
      <div className="px-4 mb-8 overflow-x-auto">
        <Tabs value={selectedCategory} onValueChange={setSelectedCategory}>
          <TabsList className="bg-[#3210FC]/20 border border-[#3210FC]/50 flex-wrap justify-center">
            <TabsTrigger value="all" className="text-xs data-[state=active]:bg-[#3210FC] data-[state=active]:text-white text-[#727CFF]">All</TabsTrigger>
            <TabsTrigger value="research" className="text-xs data-[state=active]:bg-[#3210FC] data-[state=active]:text-white text-[#727CFF]">Research</TabsTrigger>
            <TabsTrigger value="community" className="text-xs data-[state=active]:bg-[#3210FC] data-[state=active]:text-white text-[#727CFF]">Community</TabsTrigger>
            <TabsTrigger value="healing" className="text-xs data-[state=active]:bg-[#3210FC] data-[state=active]:text-white text-[#727CFF]">Healing</TabsTrigger>
            <TabsTrigger value="policy" className="text-xs data-[state=active]:bg-[#3210FC] data-[state=active]:text-white text-[#727CFF]">Policy</TabsTrigger>
            <TabsTrigger value="culture" className="text-xs data-[state=active]:bg-[#3210FC] data-[state=active]:text-white text-[#727CFF]">Culture</TabsTrigger>
            <TabsTrigger value="science" className="text-xs data-[state=active]:bg-[#3210FC] data-[state=active]:text-white text-[#727CFF]">Science</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Articles Grid */}
      <div className="px-4 space-y-4">
        {filteredArticles.map((article, index) => (
          <motion.div
            key={article.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
          >
            <Card className="overflow-hidden border-[#3210FC]/50 bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm hover:border-[#3210FC] transition-all">
              {article.cover_image_url && (
                <div className="relative h-48 overflow-hidden">
                  <img 
                    src={article.cover_image_url}
                    alt={article.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#20124D] to-transparent" />
                </div>
              )}
              
              <div className="p-4">
                <div className="flex justify-between items-start mb-3">
                  <div className="flex-1">
                    {article.category && (
                      <Badge className={`${categoryColors[article.category]} text-white border-0 mb-3`}>
                        {article.category}
                      </Badge>
                    )}
                    
                    <Link to={createPageUrl(`ArticleView?id=${article.id}`)}>
                      <h3 className="text-xl font-bold text-white mb-3 line-clamp-2 hover:text-[#3210FC] transition-colors">
                        {article.title}
                      </h3>
                    </Link>
                    
                    <p className="text-[#FEFEFE] text-sm mb-4 line-clamp-3">
                      {article.excerpt}
                    </p>
                    
                    <div className="flex items-center gap-4 text-xs text-[#727CFF]">
                      {article.author_name && (
                        <div className="flex items-center gap-1">
                          <User className="w-3 h-3" />
                          {article.author_name}
                        </div>
                      )}
                      {article.published_date && (
                        <div className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {format(new Date(article.published_date), "MMM d, yyyy")}
                        </div>
                      )}
                    </div>
                  </div>

                  {isAdmin && (
                    <div className="flex gap-2 ml-4">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setEditingArticle(article);
                          setShowForm(true);
                        }}
                        className="text-[#3210FC] hover:bg-[#3210FC]/10"
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          if (confirm('Delete this article?')) {
                            deleteArticleMutation.mutate(article.id);
                          }
                        }}
                        className="text-red-400 hover:bg-red-500/10"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </Card>
          </motion.div>
        ))}
      </div>

      {filteredArticles.length === 0 && !isLoading && (
        <div className="text-center py-20">
          <BookOpen className="w-16 h-16 text-[#727CFF] mx-auto mb-4" />
          <p className="text-[#FEFEFE] text-xl">No articles found</p>
        </div>
      )}

      {showForm && <ArticleFormDialog />}
    </div>
  );
}
