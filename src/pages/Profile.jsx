
import React, { useState, useEffect } from "react"; // Added useEffect for ImageUpload component
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  User, Calendar, Video, MessageCircle, LogOut, Sparkles, Crown, 
  Edit, Mail, Shield, ShoppingBag, CreditCard, MapPin, FileText, Download, Settings, Plus, Trash2, Camera, Image as ImageIcon, Heart
} from "lucide-react";
import { format } from "date-fns";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";

// Minimal ImageUpload component for demonstration purposes
// In a real application, this would likely integrate with a file upload service (e.g., base44.storage.uploadFile)
const ImageUpload = ({ value, onChange, label }) => {
  const [imageUrl, setImageUrl] = useState(value);

  useEffect(() => {
    setImageUrl(value);
  }, [value]);

  const handleUrlChange = (e) => {
    setImageUrl(e.target.value);
  };

  const handleApply = () => {
    onChange(imageUrl);
    toast.success("Image URL applied. Remember to save parent form if applicable.");
  };

  return (
    <div>
      <label className="block text-sm text-[#727CFF] mb-2">{label}</label>
      {imageUrl && (
        <div className="mb-2">
          <img src={imageUrl} alt="Preview" className="max-w-full h-auto max-h-40 object-contain rounded-lg" />
        </div>
      )}
      <div className="flex space-x-2">
        <Input
          type="text"
          value={imageUrl}
          onChange={handleUrlChange}
          placeholder="Enter image URL"
          className="flex-1 bg-[#3210FC]/20 border-[#3210FC]/50 text-white"
        />
        <Button type="button" onClick={handleApply} className="bg-[#3210FC] hover:bg-[#3210FC]/90 text-white">
          Apply
        </Button>
      </div>
      <p className="text-xs text-[#727CFF] mt-1">
        For demonstration, paste an image URL. In a real app, this would handle file uploads.
      </p>
    </div>
  );
};


export default function Profile() {
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileData, setProfileData] = useState(null);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [addingAddress, setAddingAddress] = useState(false);
  const [addingPayment, setAddingPayment] = useState(false);
  const [addingGalleryPhoto, setAddingGalleryPhoto] = useState(false);
  const [addingUpdate, setAddingUpdate] = useState(false);
  const [editingProfilePhoto, setEditingProfilePhoto] = useState(false);
  
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: user, isLoading } = useQuery({
    queryKey: ['user'],
    queryFn: async () => {
      const user = await base44.auth.me();
      if (!user) {
        navigate(createPageUrl("Home"));
        return null;
      }
      return user;
    },
  });

  const { data: memberData } = useQuery({
    queryKey: ['member-data'],
    queryFn: async () => {
      if (!user) return null;
      const members = await base44.entities.Member.filter({ created_by: user.email });
      return members[0];
    },
    enabled: !!user,
  });

  const { data: subscription } = useQuery({
    queryKey: ['subscription'],
    queryFn: async () => {
      if (!user) return null;
      const subs = await base44.entities.Subscription.filter({ user_email: user.email, status: 'active' });
      return subs[0];
    },
    enabled: !!user,
    initialData: null,
  });

  const { data: orders } = useQuery({
    queryKey: ['orders'],
    queryFn: async () => {
      if (!user) return [];
      return base44.entities.Order.filter({ user_email: user.email }, '-created_date', 10);
    },
    enabled: !!user,
    initialData: [],
  });

  const { data: addresses } = useQuery({
    queryKey: ['addresses'],
    queryFn: async () => {
      if (!user) return [];
      return base44.entities.Address.filter({ user_email: user.email });
    },
    enabled: !!user,
    initialData: [],
  });

  const { data: paymentMethods } = useQuery({
    queryKey: ['payment-methods'],
    queryFn: async () => {
      if (!user) return [];
      return base44.entities.PaymentMethod.filter({ user_email: user.email });
    },
    enabled: !!user,
    initialData: [],
  });

  const { data: rsvps } = useQuery({
    queryKey: ['my-rsvps'],
    queryFn: async () => {
      if (!user) return [];
      return base44.entities.RSVP.filter({ user_email: user.email, status: 'going' });
    },
    initialData: [],
    enabled: !!user,
  });

  const { data: events } = useQuery({
    queryKey: ['events-for-rsvps'],
    queryFn: () => base44.entities.Event.list(),
    initialData: [],
    enabled: rsvps.length > 0,
  });

  const { data: galleryPhotos } = useQuery({
    queryKey: ['gallery-photos', user?.email],
    queryFn: async () => {
      if (!user) return [];
      return base44.entities.GalleryPhoto.filter({ user_email: user.email }, '-created_date');
    },
    enabled: !!user,
    initialData: [],
  });

  const { data: profileUpdates } = useQuery({
    queryKey: ['profile-updates', user?.email],
    queryFn: async () => {
      if (!user) return [];
      return base44.entities.ProfileUpdate.filter({ user_email: user.email }, '-created_date', 20);
    },
    enabled: !!user,
    initialData: [],
  });

  const myEvents = events.filter(e => rsvps.some(r => r.event_id === e.id));

  const updateProfileMutation = useMutation({
    mutationFn: (data) => base44.auth.updateMe(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user'] });
      setEditingProfile(false);
      toast.success('Profile updated successfully');
    },
  });

  const updateMemberMutation = useMutation({
    mutationFn: (data) => {
      if (memberData) {
        return base44.entities.Member.update(memberData.id, data);
      } else {
        // If memberData doesn't exist, create it. Need user's email for this.
        return base44.entities.Member.create({ ...data, created_by: user.email });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['member-data'] });
      setEditingProfile(false);
      toast.success('Profile updated successfully');
    },
  });

  const createAddressMutation = useMutation({
    mutationFn: (data) => base44.entities.Address.create({ ...data, user_email: user.email }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['addresses'] });
      setAddingAddress(false);
      toast.success('Address added');
    },
  });

  const deleteAddressMutation = useMutation({
    mutationFn: (id) => base44.entities.Address.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['addresses'] });
      toast.success('Address deleted');
    },
  });

  const createPaymentMutation = useMutation({
    mutationFn: (data) => base44.entities.PaymentMethod.create({ ...data, user_email: user.email }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payment-methods'] });
      setAddingPayment(false);
      toast.success('Payment method added');
    },
  });

  const deletePaymentMutation = useMutation({
    mutationFn: (id) => base44.entities.PaymentMethod.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payment-methods'] });
      toast.success('Payment method deleted');
    },
  });

  const createGalleryPhotoMutation = useMutation({
    mutationFn: (data) => base44.entities.GalleryPhoto.create({ ...data, user_email: user.email }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['gallery-photos'] });
      setAddingGalleryPhoto(false);
      toast.success('Photo added to gallery!');
    },
  });

  const deleteGalleryPhotoMutation = useMutation({
    mutationFn: (id) => base44.entities.GalleryPhoto.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['gallery-photos'] });
      toast.success('Photo deleted');
    },
  });

  const createProfileUpdateMutation = useMutation({
    mutationFn: (data) => base44.entities.ProfileUpdate.create({
      ...data,
      user_email: user.email,
      user_name: user.full_name,
      likes: 0, // Initialize likes
      created_date: new Date().toISOString(), // Add created_date
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profile-updates'] });
      setAddingUpdate(false);
      toast.success('Update posted!');
    },
  });

  const deleteProfileUpdateMutation = useMutation({
    mutationFn: (id) => base44.entities.ProfileUpdate.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profile-updates'] });
      toast.success('Update deleted');
    },
  });

  const likeUpdateMutation = useMutation({
    mutationFn: ({ id, currentLikes }) => 
      base44.entities.ProfileUpdate.update(id, { likes: currentLikes + 1 }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profile-updates'] });
    },
    onError: (error) => {
      console.error("Failed to like update:", error);
      toast.error("Failed to like update. Please try again.");
    }
  });

  const updateProfilePhotoMutation = useMutation({
    mutationFn: (photoUrl) => {
      if (memberData) {
        return base44.entities.Member.update(memberData.id, { profile_photo_url: photoUrl });
      } else {
        // If memberData doesn't exist, create it with the photo URL
        return base44.entities.Member.create({ created_by: user.email, profile_photo_url: photoUrl });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['member-data'] });
      setEditingProfilePhoto(false);
      toast.success('Profile photo updated!');
    },
    onError: (error) => {
      console.error("Failed to update profile photo:", error);
      toast.error("Failed to update profile photo. Please try again.");
    }
  });

  const handleEditProfile = () => {
    setProfileData({
      full_name: user?.full_name || '',
      bio: memberData?.bio || '',
      interests: memberData?.interests || [],
    });
    setEditingProfile(true);
  };

  const handleSaveProfile = () => {
    if (profileData.full_name) {
      updateProfileMutation.mutate({ full_name: profileData.full_name });
    }
    
    updateMemberMutation.mutate({
      bio: profileData.bio,
      interests: profileData.interests,
    });
  };

  const handleLogout = () => {
    base44.auth.logout();
    navigate(createPageUrl("Home"));
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-purple-300">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return null; // Should redirect by now due to queryFn
  }

  const membershipTiers = {
    online: { name: "Online", color: "from-pink-500 to-purple-600", icon: Sparkles },
    tdh: { name: "TDH", color: "from-blue-500 to-cyan-600", icon: Calendar },
    marquee: { name: "Marquee", color: "from-purple-500 to-pink-600", icon: Crown },
    business: { name: "Business", color: "from-indigo-600 to-purple-700", icon: Crown },
  };

  const tier = subscription?.membership_tier ? membershipTiers[subscription.membership_tier] : null;

  const tabs = [
    { id: "dashboard", label: "Dashboard", icon: User },
    { id: "updates", label: "Updates", icon: MessageCircle },
    { id: "gallery", label: "Gallery", icon: ImageIcon },
    { id: "subscriptions", label: "Subscription", icon: Crown },
    { id: "orders", label: "Orders", icon: ShoppingBag },
    { id: "downloads", label: "Downloads", icon: Download },
    { id: "addresses", label: "Addresses", icon: MapPin },
    { id: "payments", label: "Payments", icon: CreditCard },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  return (
    <div className="pb-6">
      {/* Profile Header */}
      <div className="px-4 pt-6 pb-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center"
        >
          <div className="relative inline-block mb-4">
            {memberData?.profile_photo_url ? (
              <img 
                src={memberData.profile_photo_url} 
                alt={user?.full_name || 'User'}
                className="w-20 h-20 rounded-full object-cover border-4 border-[#3210FC]"
              />
            ) : (
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[#3210FC] to-[#727CFF] flex items-center justify-center">
                <span className="text-white text-3xl font-bold">
                  {user?.full_name?.charAt(0).toUpperCase()}
                </span>
              </div>
            )}
            <button
              onClick={() => setEditingProfilePhoto(true)}
              className="absolute bottom-0 right-0 w-7 h-7 bg-[#3210FC] rounded-full flex items-center justify-center hover:bg-[#3210FC]/90 transition-all border-2 border-[#20124D]"
              aria-label="Edit profile photo"
            >
              <Camera className="w-4 h-4 text-white" />
            </button>
          </div>
          <h1 className="text-2xl font-bold text-white mb-1">{user?.full_name}</h1>
          <div className="flex items-center justify-center gap-2 text-[#FEFEFE] text-sm mb-4">
            <Mail className="w-4 h-4" />
            {user?.email}
          </div>
          
          {user?.role === 'admin' && (
            <Badge className="bg-gradient-to-r from-yellow-500 to-orange-500 text-white border-0 mb-4">
              <Shield className="w-3 h-3 mr-1" />
              Admin
            </Badge>
          )}
          
          {tier && (
            <Badge className={`bg-gradient-to-r ${tier.color} text-white border-0`}>
              <tier.icon className="w-3 h-3 mr-1" />
              {tier.name} Member
            </Badge>
          )}
        </motion.div>
      </div>

      {/* Tab Navigation */}
      <div className="px-4 mb-6">
        <div className="flex overflow-x-auto gap-2 pb-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg whitespace-nowrap transition-all ${
                activeTab === tab.id
                  ? 'bg-[#3210FC] text-white'
                  : 'bg-[#3210FC]/20 text-[#727CFF] hover:bg-[#3210FC]/30'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              <span className="text-sm font-medium">{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <div className="px-4">
        {/* Dashboard Tab */}
        {activeTab === "dashboard" && (
          <div className="space-y-6">
            {/* Stats */}
            <div className="grid grid-cols-3 gap-3">
              <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/50 p-4 text-center">
                <Calendar className="w-5 h-5 text-[#3210FC] mx-auto mb-2" />
                <div className="text-xl font-bold text-white">{myEvents.length}</div>
                <div className="text-xs text-[#727CFF]">Events</div>
              </Card>
              <Card className="bg-gradient-to-br from-blue-900/40 to-transparent backdrop-blur-sm border-blue-700/50 p-4 text-center">
                <Video className="w-5 h-5 text-blue-400 mx-auto mb-2" />
                <div className="text-xl font-bold text-white">24</div>
                <div className="text-xs text-blue-300">Watched</div>
              </Card>
              <Card className="bg-gradient-to-br from-pink-900/40 to-transparent backdrop-blur-sm border-pink-700/50 p-4 text-center">
                <MessageCircle className="w-5 h-5 text-pink-400 mx-auto mb-2" />
                <div className="text-xl font-bold text-white">12</div>
                <div className="text-xs text-pink-300">Messages</div>
              </Card>
            </div>

            {/* My Events */}
            {myEvents.length > 0 && (
              <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/50 p-4">
                <h2 className="text-lg font-bold text-white mb-3">My Upcoming Events</h2>
                <div className="space-y-2">
                  {myEvents.slice(0, 3).map((event) => (
                    <div key={event.id} className="text-sm p-2 bg-[#3210FC]/10 rounded">
                      <p className="text-white font-medium">{event.title}</p>
                      <p className="text-[#727CFF]">{format(new Date(event.date), "MMM d, yyyy • h:mm a")}</p>
                    </div>
                  ))}
                </div>
              </Card>
            )}

            {/* Account Details */}
            <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/50 p-4">
              <h2 className="text-lg font-bold text-white mb-3">Account Details</h2>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#727CFF]">Email:</span>
                  <span className="text-white font-medium">{user.email}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#727CFF]">Member Since:</span>
                  <span className="text-white">{format(new Date(user.created_date), "MMM yyyy")}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#727CFF]">Account Type:</span>
                  <span className="text-white capitalize">{user.role}</span>
                </div>
                {tier && (
                  <div className="flex justify-between">
                    <span className="text-[#727CFF]">Membership Tier:</span>
                    <span className="text-white font-medium">{tier.name} Member</span>
                  </div>
                )}
              </div>
              <Button 
                variant="outline" 
                className="w-full mt-4 border-[#3210FC]/50 text-[#727CFF] hover:bg-[#3210FC]/10"
                onClick={handleEditProfile}
              >
                <Edit className="w-4 h-4 mr-2" />
                Edit Profile
              </Button>
            </Card>

            {/* Bio */}
            {memberData?.bio && (
              <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/50 p-4">
                <h2 className="text-lg font-bold text-white mb-2">About</h2>
                <p className="text-sm text-[#FEFEFE]">{memberData.bio}</p>
              </Card>
            )}

            {/* Interests */}
            {memberData?.interests && memberData.interests.length > 0 && (
              <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/50 p-4">
                <h2 className="text-lg font-bold text-white mb-3">Interests</h2>
                <div className="flex flex-wrap gap-2">
                  {memberData.interests.map((interest) => (
                    <Badge key={interest} variant="outline" className="border-[#3210FC] text-[#727CFF]">
                      {interest}
                    </Badge>
                  ))}
                </div>
              </Card>
            )}
          </div>
        )}

        {/* Updates Tab */}
        {activeTab === "updates" && (
          <div className="space-y-4">
            <Button 
              onClick={() => setAddingUpdate(true)}
              className="w-full bg-[#3210FC] hover:bg-[#3210FC]/90 text-white"
            >
              <Plus className="w-4 h-4 mr-2" />
              Share an Update
            </Button>
            
            {profileUpdates.length > 0 ? (
              profileUpdates.map((update) => (
                <Card key={update.id} className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/50 p-4">
                  <div className="flex gap-3">
                    {memberData?.profile_photo_url ? (
                      <img 
                        src={memberData.profile_photo_url} 
                        alt={user?.full_name || 'User'}
                        className="w-10 h-10 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#3210FC] to-[#727CFF] flex items-center justify-center flex-shrink-0">
                        <span className="text-white text-sm font-bold">
                          {user?.full_name?.charAt(0).toUpperCase()}
                        </span>
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-2">
                        <div>
                          <p className="text-white font-medium text-sm">{update.user_name}</p>
                          <p className="text-[#727CFF] text-xs">
                            {format(new Date(update.created_date), "MMM d 'at' h:mm a")}
                          </p>
                        </div>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => deleteProfileUpdateMutation.mutate(update.id)}
                          className="text-red-400 hover:text-red-300 h-8 w-8 p-0"
                          aria-label="Delete update"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                      <p className="text-[#FEFEFE] text-sm mb-3">{update.content}</p>
                      {update.image_url && (
                        <img 
                          src={update.image_url} 
                          alt="Update"
                          className="w-full rounded-lg mb-3"
                        />
                      )}
                      <div className="flex items-center gap-4">
                        <button
                          onClick={() => likeUpdateMutation.mutate({ id: update.id, currentLikes: update.likes })}
                          className="flex items-center gap-1 text-[#727CFF] hover:text-red-400 transition-colors"
                          aria-label={`Like this update. Current likes: ${update.likes}`}
                        >
                          <Heart className="w-4 h-4" />
                          <span className="text-xs">{update.likes || 0}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </Card>
              ))
            ) : (
              <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/50 p-6 text-center">
                <MessageCircle className="w-12 h-12 text-[#727CFF] mx-auto mb-3" />
                <p className="text-[#FEFEFE]">No updates yet</p>
                <p className="text-[#727CFF] text-sm">Share what's on your mind!</p>
              </Card>
            )}
          </div>
        )}

        {/* Gallery Tab */}
        {activeTab === "gallery" && (
          <div className="space-y-4">
            <Button 
              onClick={() => setAddingGalleryPhoto(true)}
              className="w-full bg-[#3210FC] hover:bg-[#3210FC]/90 text-white"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Photo
            </Button>
            
            {galleryPhotos.length > 0 ? (
              <div className="grid grid-cols-2 gap-3">
                {galleryPhotos.map((photo) => (
                  <Card key={photo.id} className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/50 overflow-hidden group relative">
                    <img 
                      src={photo.photo_url} 
                      alt={photo.caption || 'Gallery photo'}
                      className="w-full aspect-square object-cover"
                    />
                    <div className="p-3">
                      {photo.caption && (
                        <p className="text-[#FEFEFE] text-sm mb-2">{photo.caption}</p>
                      )}
                      <div className="flex items-center justify-between">
                        <p className="text-[#727CFF] text-xs">
                          {format(new Date(photo.created_date), "MMM d, yyyy")}
                        </p>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => deleteGalleryPhotoMutation.mutate(photo.id)}
                          className="text-red-400 hover:text-red-300 h-6 w-6 p-0"
                          aria-label="Delete photo"
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            ) : (
              <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/50 p-6 text-center">
                <ImageIcon className="w-12 h-12 text-[#727CFF] mx-auto mb-3" />
                <p className="text-[#FEFEFE]">No photos yet</p>
                <p className="text-[#727CFF] text-sm">Start building your gallery!</p>
              </Card>
            )}
          </div>
        )}

        {/* Subscriptions Tab */}
        {activeTab === "subscriptions" && (
          <div className="space-y-4">
            {subscription ? (
              <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/50 p-4">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-xl font-bold text-white capitalize">{subscription.membership_tier} Membership</h3>
                    <p className="text-[#727CFF] text-sm capitalize">{subscription.billing_cycle} billing</p>
                  </div>
                  <Badge className={subscription.status === 'active' ? 'bg-green-600' : 'bg-gray-600'}>
                    {subscription.status}
                  </Badge>
                </div>
                <div className="space-y-2 text-sm mb-4">
                  <div className="flex justify-between">
                    <span className="text-[#727CFF]">Amount:</span>
                    <span className="text-white font-medium">${subscription.amount}/{subscription.billing_cycle === 'monthly' ? 'mo' : 'yr'}</span>
                  </div>
                  {subscription.start_date && (
                    <div className="flex justify-between">
                      <span className="text-[#727CFF]">Started:</span>
                      <span className="text-white">{format(new Date(subscription.start_date), "MMM d, yyyy")}</span>
                    </div>
                  )}
                  {subscription.end_date && (
                    <div className="flex justify-between">
                      <span className="text-[#727CFF]">Renews:</span>
                      <span className="text-white">{format(new Date(subscription.end_date), "MMM d, yyyy")}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-[#727CFF]">Auto-Renew:</span>
                    <span className="text-white">{subscription.auto_renew ? 'Enabled' : 'Disabled'}</span>
                  </div>
                </div>
                <Button variant="outline" className="w-full border-[#3210FC]/50 text-[#727CFF] hover:bg-[#3210FC]/10">
                  Manage Subscription
                </Button>
              </Card>
            ) : (
              <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/50 p-6 text-center">
                <Crown className="w-12 h-12 text-[#727CFF] mx-auto mb-3" />
                <h3 className="text-lg font-bold text-white mb-2">No Active Subscription</h3>
                <p className="text-[#727CFF] mb-4">Join District 216 to access exclusive content and events</p>
                <Button 
                  className="bg-[#3210FC] hover:bg-[#3210FC]/90 text-white"
                  onClick={() => navigate(createPageUrl("Memberships"))}
                >
                  View Memberships
                </Button>
              </Card>
            )}
          </div>
        )}

        {/* Orders Tab */}
        {activeTab === "orders" && (
          <div className="space-y-3">
            {orders.length > 0 ? (
              orders.map((order) => (
                <Card key={order.id} className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/50 p-4">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h3 className="text-white font-medium">Order #{order.order_number}</h3>
                      <p className="text-[#727CFF] text-xs">{format(new Date(order.created_date), "MMM d, yyyy")}</p>
                    </div>
                    <Badge className={order.status === 'completed' ? 'bg-green-600' : 'bg-yellow-600'}>
                      {order.status}
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[#727CFF] text-sm">Total:</span>
                    <span className="text-white font-bold">${order.total}</span>
                  </div>
                </Card>
              ))
            ) : (
              <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/50 p-6 text-center">
                <ShoppingBag className="w-12 h-12 text-[#727CFF] mx-auto mb-3" />
                <p className="text-[#FEFEFE]">No orders yet</p>
              </Card>
            )}
          </div>
        )}

        {/* Downloads Tab */}
        {activeTab === "downloads" && (
          <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/50 p-6 text-center">
            <Download className="w-12 h-12 text-[#727CFF] mx-auto mb-3" />
            <p className="text-[#FEFEFE]">No downloads available</p>
          </Card>
        )}

        {/* Addresses Tab */}
        {activeTab === "addresses" && (
          <div className="space-y-4">
            <Button 
              onClick={() => setAddingAddress(true)}
              className="w-full bg-[#3210FC] hover:bg-[#3210FC]/90 text-white"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Address
            </Button>
            
            {addresses.length > 0 ? (
              addresses.map((addr) => (
                <Card key={addr.id} className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/50 p-4">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <p className="text-white font-medium capitalize">{addr.type} Address</p>
                      <p className="text-[#727CFF] text-sm">{addr.street_address}</p>
                      <p className="text-[#727CFF] text-sm">{addr.city}, {addr.state} {addr.zip_code}</p>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => deleteAddressMutation.mutate(addr.id)}
                      className="text-red-400 hover:text-red-300"
                      aria-label="Delete address"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                  {addr.is_default && <Badge className="bg-[#3210FC]">Default</Badge>}
                </Card>
              ))
            ) : (
              <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/50 p-6 text-center">
                <MapPin className="w-12 h-12 text-[#727CFF] mx-auto mb-3" />
                <p className="text-[#FEFEFE]">No addresses saved</p>
              </Card>
            )}
          </div>
        )}

        {/* Payments Tab */}
        {activeTab === "payments" && (
          <div className="space-y-4">
            <Button 
              onClick={() => setAddingPayment(true)}
              className="w-full bg-[#3210FC] hover:bg-[#3210FC]/90 text-white"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Payment Method
            </Button>
            
            {paymentMethods.length > 0 ? (
              paymentMethods.map((pm) => (
                <Card key={pm.id} className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/50 p-4">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <p className="text-white font-medium capitalize">{pm.brand} {pm.type}</p>
                      <p className="text-[#727CFF] text-sm">•••• {pm.last_four}</p>
                      {pm.expiry_month && pm.expiry_year && (
                        <p className="text-[#727CFF] text-xs">Expires {pm.expiry_month}/{pm.expiry_year}</p>
                      )}
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => deletePaymentMutation.mutate(pm.id)}
                      className="text-red-400 hover:text-red-300"
                      aria-label="Delete payment method"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                  {pm.is_default && <Badge className="bg-[#3210FC]">Default</Badge>}
                </Card>
              ))
            ) : (
              <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/50 p-6 text-center">
                <CreditCard className="w-12 h-12 text-[#727CFF] mx-auto mb-3" />
                <p className="text-[#FEFEFE]">No payment methods saved</p>
              </Card>
            )}
          </div>
        )}

        {/* Settings Tab */}
        {activeTab === "settings" && (
          <div className="space-y-4">
            <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/50 p-4">
              <h3 className="text-lg font-bold text-white mb-4">Account Settings</h3>
              <Button 
                variant="outline" 
                className="w-full border-[#3210FC]/50 text-[#727CFF] hover:bg-[#3210FC]/10 mb-3"
                onClick={handleEditProfile}
              >
                <Edit className="w-4 h-4 mr-2" />
                Edit Profile
              </Button>
              <Button 
                variant="outline" 
                className="w-full border-red-700 text-red-400 hover:bg-red-900/30"
                onClick={handleLogout}
              >
                <LogOut className="w-4 h-4 mr-2" />
                Sign Out
              </Button>
            </Card>
          </div>
        )}
      </div>

      {/* Edit Profile Dialog */}
      {editingProfile && profileData && (
        <Dialog open={editingProfile} onOpenChange={setEditingProfile}>
          <DialogContent className="bg-[#20124D] border-[#3210FC]/50">
            <DialogHeader>
              <DialogTitle className="text-white">Edit Profile</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-[#727CFF] mb-2">Full Name</label>
                <Input
                  value={profileData.full_name}
                  onChange={(e) => setProfileData({...profileData, full_name: e.target.value})}
                  className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white"
                />
              </div>
              <div>
                <label className="block text-sm text-[#727CFF] mb-2">Bio</label>
                <Textarea
                  value={profileData.bio}
                  onChange={(e) => setProfileData({...profileData, bio: e.target.value})}
                  className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white"
                  rows={4}
                />
              </div>
              <div>
                <label className="block text-sm text-[#727CFF] mb-2">Interests (comma separated)</label>
                <Input
                  value={profileData.interests.join(', ')}
                  onChange={(e) => setProfileData({...profileData, interests: e.target.value.split(',').map(i => i.trim()).filter(i => i)})}
                  className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white"
                  placeholder="psychedelics, meditation, art"
                />
              </div>
              <Button
                onClick={handleSaveProfile}
                className="w-full bg-[#3210FC] hover:bg-[#3210FC]/90 text-white"
                disabled={updateProfileMutation.isPending || updateMemberMutation.isPending}
              >
                Save Changes
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Edit Profile Photo Dialog */}
      {editingProfilePhoto && (
        <Dialog open={editingProfilePhoto} onOpenChange={setEditingProfilePhoto}>
          <DialogContent className="bg-[#20124D] border-[#3210FC]/50">
            <DialogHeader>
              <DialogTitle className="text-white">Update Profile Photo</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <ImageUpload
                value={memberData?.profile_photo_url || ''}
                onChange={(url) => updateProfilePhotoMutation.mutate(url)}
                label="Profile Photo URL"
              />
              <Button
                onClick={() => setEditingProfilePhoto(false)}
                variant="outline"
                className="w-full border-[#3210FC]/50 text-[#727CFF]"
              >
                Done
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Add Gallery Photo Dialog */}
      {addingGalleryPhoto && (
        <Dialog open={addingGalleryPhoto} onOpenChange={setAddingGalleryPhoto}>
          <DialogContent className="bg-[#20124D] border-[#3210FC]/50">
            <DialogHeader>
              <DialogTitle className="text-white">Add Photo to Gallery</DialogTitle>
            </DialogHeader>
            <form onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.target);
              createGalleryPhotoMutation.mutate({
                photo_url: formData.get('photo_url'),
                caption: formData.get('caption') || null // Allow null caption
              });
            }} className="space-y-4">
              <ImageUpload
                value=""
                onChange={(url) => {
                  document.getElementById('photo_url_input').value = url;
                }}
                label="Photo URL"
              />
              <input type="hidden" id="photo_url_input" name="photo_url" required />
              <div>
                <label className="block text-sm text-[#727CFF] mb-2">Caption (Optional)</label>
                <Textarea
                  name="caption"
                  placeholder="Add a caption..."
                  className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white"
                />
              </div>
              <Button type="submit" className="w-full bg-[#3210FC] hover:bg-[#3210FC]/90 text-white" disabled={createGalleryPhotoMutation.isPending}>
                Add to Gallery
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      )}

      {/* Add Update Dialog */}
      {addingUpdate && (
        <Dialog open={addingUpdate} onOpenChange={setAddingUpdate}>
          <DialogContent className="bg-[#20124D] border-[#3210FC]/50">
            <DialogHeader>
              <DialogTitle className="text-white">Share an Update</DialogTitle>
            </DialogHeader>
            <form onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.target);
              createProfileUpdateMutation.mutate({
                content: formData.get('content'),
                image_url: formData.get('image_url') || null
              });
            }} className="space-y-4">
              <div>
                <label className="block text-sm text-[#727CFF] mb-2">What's on your mind?</label>
                <Textarea
                  name="content"
                  placeholder="Share your thoughts..."
                  className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white h-24"
                  required
                />
              </div>
              <ImageUpload
                value=""
                onChange={(url) => {
                  document.getElementById('update_image_url').value = url;
                }}
                label="Add Photo (Optional)"
              />
              <input type="hidden" id="update_image_url" name="image_url" />
              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setAddingUpdate(false)}
                  className="flex-1 border-[#3210FC]/50 text-[#727CFF]"
                >
                  Cancel
                </Button>
                <Button type="submit" className="flex-1 bg-[#3210FC] hover:bg-[#3210FC]/90 text-white" disabled={createProfileUpdateMutation.isPending}>
                  Post Update
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      )}

      {/* Add Address Dialog */}
      {addingAddress && (
        <Dialog open={addingAddress} onOpenChange={setAddingAddress}>
          <DialogContent className="bg-[#20124D] border-[#3210FC]/50">
            <DialogHeader>
              <DialogTitle className="text-white">Add Address</DialogTitle>
            </DialogHeader>
            <form onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.target);
              createAddressMutation.mutate({
                type: formData.get('type'),
                street_address: formData.get('street_address'),
                city: formData.get('city'),
                state: formData.get('state'),
                zip_code: formData.get('zip_code'),
                country: formData.get('country') || 'USA',
                is_default: false
              });
            }} className="space-y-4">
              <Select name="type" required>
                <SelectTrigger className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white">
                  <SelectValue placeholder="Address Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="billing">Billing</SelectItem>
                  <SelectItem value="shipping">Shipping</SelectItem>
                </SelectContent>
              </Select>
              <Input name="street_address" placeholder="Street Address" className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white" required />
              <Input name="city" placeholder="City" className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white" required />
              <div className="grid grid-cols-2 gap-4">
                <Input name="state" placeholder="State" className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white" required />
                <Input name="zip_code" placeholder="ZIP" className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white" required />
              </div>
              <Button type="submit" className="w-full bg-[#3210FC] hover:bg-[#3210FC]/90 text-white" disabled={createAddressMutation.isPending}>
                Add Address
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      )}

      {/* Add Payment Dialog */}
      {addingPayment && (
        <Dialog open={addingPayment} onOpenChange={setAddingPayment}>
          <DialogContent className="bg-[#20124D] border-[#3210FC]/50">
            <DialogHeader>
              <DialogTitle className="text-white">Add Payment Method</DialogTitle>
            </DialogHeader>
            <form onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.target);
              createPaymentMutation.mutate({
                type: formData.get('type'),
                brand: formData.get('brand'),
                last_four: formData.get('last_four'),
                expiry_month: formData.get('expiry_month'),
                expiry_year: formData.get('expiry_year'),
                is_default: false
              });
            }} className="space-y-4">
              <Select name="type" required>
                <SelectTrigger className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white">
                  <SelectValue placeholder="Payment Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="card">Credit/Debit Card</SelectItem>
                  <SelectItem value="bank_account">Bank Account</SelectItem>
                  <SelectItem value="paypal">PayPal</SelectItem>
                </SelectContent>
              </Select>
              <Input name="brand" placeholder="Brand (e.g., Visa, Mastercard)" className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white" required />
              <Input name="last_four" placeholder="Last 4 Digits" maxLength={4} className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white" required />
              <div className="grid grid-cols-2 gap-4">
                <Input name="expiry_month" placeholder="MM" maxLength={2} className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white" />
                <Input name="expiry_year" placeholder="YYYY" maxLength={4} className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white" />
              </div>
              <Button type="submit" className="w-full bg-[#3210FC] hover:bg-[#3210FC]/90 text-white" disabled={createPaymentMutation.isPending}>
                Add Payment Method
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
