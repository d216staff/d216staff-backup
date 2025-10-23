
import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Upload, Image as ImageIcon, Wand2, Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function ImageUpload({ value, onChange, label = "Image" }) {
  const [showDialog, setShowDialog] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [unsplashResults, setUnsplashResults] = useState([]);
  const [searching, setSearching] = useState(false);

  const { data: mediaFiles } = useQuery({
    queryKey: ['media-files'],
    queryFn: () => base44.entities.MediaFile.filter({ file_type: 'image' }),
    initialData: [],
  });

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      
      console.log('File uploaded successfully:', file_url);
      
      // Save to media library
      try {
        await base44.entities.MediaFile.create({
          title: file.name,
          file_url,
          file_type: 'image',
          file_size: file.size,
          category: 'general'
        });
      } catch (err) {
        console.error('Failed to save to media library:', err);
        // Continue anyway since we have the file_url
      }

      onChange(file_url);
      setShowDialog(false);
      toast.success('Image uploaded successfully!');
    } catch (error) {
      console.error('Upload error:', error);
      toast.error('Failed to upload image: ' + error.message);
    } finally {
      setUploading(false);
    }
  };

  const searchUnsplash = async () => {
    if (!searchQuery) return;
    
    setSearching(true);
    try {
      const response = await base44.integrations.Core.InvokeLLM({
        prompt: `Search Unsplash for "${searchQuery}" images. Return URLs of relevant high-quality photos.`,
        add_context_from_internet: true,
        response_json_schema: {
          type: "object",
          properties: {
            images: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  url: { type: "string" },
                  description: { type: "string" }
                }
              }
            }
          }
        }
      });
      
      setUnsplashResults(response.images || []);
    } catch (error) {
      console.error('Unsplash search error:', error);
      toast.error('Failed to search images');
    } finally {
      setSearching(false);
    }
  };

  return (
    <div>
      <label className="block text-sm text-[#727CFF] mb-2">{label}</label>
      
      {value && (
        <div className="mb-2 relative group">
          <img src={value} alt="Preview" className="w-full h-32 object-cover rounded-lg" />
          <Button
            size="sm"
            variant="destructive"
            className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
            onClick={() => onChange('')}
          >
            Remove
          </Button>
        </div>
      )}

      <Button
        type="button"
        variant="outline"
        className="w-full border-[#3210FC]/50 text-[#727CFF]"
        onClick={() => setShowDialog(true)}
      >
        <ImageIcon className="w-4 h-4 mr-2" />
        {value ? 'Change Image' : 'Select Image'}
      </Button>

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="bg-[#20124D] border-[#3210FC]/50 max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-white">Select Image</DialogTitle>
          </DialogHeader>

          <Tabs defaultValue="upload" className="w-full">
            <TabsList className="bg-[#3210FC]/20 border border-[#3210FC]/50 w-full">
              <TabsTrigger value="upload" className="flex-1">
                <Upload className="w-4 h-4 mr-2" />
                Upload
              </TabsTrigger>
              <TabsTrigger value="library" className="flex-1">
                <ImageIcon className="w-4 h-4 mr-2" />
                Library
              </TabsTrigger>
              <TabsTrigger value="ai" className="flex-1">
                <Wand2 className="w-4 h-4 mr-2" />
                AI Search
              </TabsTrigger>
            </TabsList>

            <TabsContent value="upload" className="space-y-4">
              <div className="border-2 border-dashed border-[#3210FC]/50 rounded-lg p-8 text-center">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  disabled={uploading}
                  className="hidden"
                  id="file-upload"
                />
                <label htmlFor="file-upload" className="cursor-pointer">
                  {uploading ? (
                    <Loader2 className="w-12 h-12 text-[#3210FC] mx-auto mb-4 animate-spin" />
                  ) : (
                    <Upload className="w-12 h-12 text-[#3210FC] mx-auto mb-4" />
                  )}
                  <p className="text-white mb-2">Click to upload or drag and drop</p>
                  <p className="text-sm text-[#727CFF]">PNG, JPG, GIF up to 10MB</p>
                </label>
              </div>
            </TabsContent>

            <TabsContent value="library" className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
                {mediaFiles.map((media) => (
                  <div
                    key={media.id}
                    className="relative aspect-square rounded-lg overflow-hidden cursor-pointer group hover:ring-2 hover:ring-[#3210FC]"
                    onClick={() => {
                      onChange(media.file_url);
                      setShowDialog(false);
                    }}
                  >
                    <img src={media.file_url} alt={media.title} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <p className="text-white text-sm text-center px-2">{media.title}</p>
                    </div>
                  </div>
                ))}
              </div>
              {mediaFiles.length === 0 && (
                <p className="text-center text-[#727CFF] py-8">No images in library</p>
              )}
            </TabsContent>

            <TabsContent value="ai" className="space-y-4">
              <div className="flex gap-2">
                <Input
                  placeholder="Describe the image you need..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && searchUnsplash()}
                  className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white"
                />
                <Button
                  onClick={searchUnsplash}
                  disabled={searching}
                  className="bg-[#3210FC] hover:bg-[#3210FC]/90"
                >
                  {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Search'}
                </Button>
              </div>

              <div className="grid grid-cols-3 gap-4">
                {unsplashResults.map((result, index) => (
                  <div
                    key={index}
                    className="relative aspect-square rounded-lg overflow-hidden cursor-pointer group hover:ring-2 hover:ring-[#3210FC]"
                    onClick={() => {
                      onChange(result.url);
                      setShowDialog(false);
                    }}
                  >
                    <img src={result.url} alt={result.description} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <p className="text-white text-sm text-center px-2">{result.description}</p>
                    </div>
                  </div>
                ))}
              </div>
              {unsplashResults.length === 0 && searchQuery && !searching && (
                <p className="text-center text-[#727CFF] py-8">No results found</p>
              )}
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>
    </div>
  );
}
