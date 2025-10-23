import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { 
  User, Calendar, Video, MessageCircle, LogOut, Sparkles, Crown, 
  Edit, Mail, Shield, ShoppingBag, CreditCard, MapPin, FileText, Download, Settings 
} from "lucide-react";
import { format } from "date-fns";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function Profile() {
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileData, setProfileData] = useState(null);
  const [activeTab, setActiveTab] = useState("dashboard");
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
        return base44.entities.Member.create(data);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['member-data'] });
      setEditingProfile(false);
      toast.success('Profile updated successfully');
    },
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
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-purple-300">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return null;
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
    { id: "subscriptions", label: "Subscription", icon: Crown },
    { id: "orders", label: "Orders", icon: ShoppingBag },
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
          <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-gradient-to-br from-[#3210FC] to-[#727CFF] flex items-center justify-center">
            <span className="text-white text-3xl font-bold">
              {user?.full_name?.charAt(0).toUpperCase()}
            </span>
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
                <div className="text-xl font-bold text-white">{rsvps.length}</div>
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

        {/* Settings Tab */}
        {activeTab === "settings" && (
          <div className="space-y-4">
            {/* Addresses */}
            <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/50 p-4">
              <div className="flex justify-between items-center mb-3">
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <MapPin className="w-5 h-5" />
                  Addresses
                </h3>
                <Button size="sm" variant="outline" className="border-[#3210FC]/50 text-[#727CFF]">Add</Button>
              </div>
              {addresses.length > 0 ? (
                <div className="space-y-2">
                  {addresses.map((addr) => (
                    <div key={addr.id} className="text-sm p-2 bg-[#3210FC]/10 rounded">
                      <p className="text-white font-medium capitalize">{addr.type} Address</p>
                      <p className="text-[#727CFF]">{addr.street_address}</p>
                      <p className="text-[#727CFF]">{addr.city}, {addr.state} {addr.zip_code}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[#727CFF] text-sm">No addresses saved</p>
              )}
            </Card>

            {/* Payment Methods */}
            <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/50 p-4">
              <div className="flex justify-between items-center mb-3">
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <CreditCard className="w-5 h-5" />
                  Payment Methods
                </h3>
                <Button size="sm" variant="outline" className="border-[#3210FC]/50 text-[#727CFF]">Add</Button>
              </div>
              {paymentMethods.length > 0 ? (
                <div className="space-y-2">
                  {paymentMethods.map((pm) => (
                    <div key={pm.id} className="text-sm p-2 bg-[#3210FC]/10 rounded flex justify-between items-center">
                      <div>
                        <p className="text-white font-medium capitalize">{pm.brand} {pm.type}</p>
                        <p className="text-[#727CFF]">•••• {pm.last_four}</p>
                      </div>
                      {pm.is_default && <Badge className="bg-[#3210FC]">Default</Badge>}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[#727CFF] text-sm">No payment methods saved</p>
              )}
            </Card>

            {/* Downloads */}
            <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/50 p-4">
              <div className="flex items-center gap-2 mb-3">
                <Download className="w-5 h-5 text-white" />
                <h3 className="text-lg font-bold text-white">Downloads</h3>
              </div>
              <p className="text-[#727CFF] text-sm">No downloads available</p>
            </Card>

            {/* Logout */}
            <Button 
              variant="outline" 
              className="w-full border-red-700 text-red-400 hover:bg-red-900/30"
              onClick={handleLogout}
            >
              <LogOut className="w-4 h-4 mr-2" />
              Sign Out
            </Button>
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
                  onChange={(e) => setProfileData({...profileData, interests: e.target.value.split(',').map(i => i.trim())})}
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
    </div>
  );
}