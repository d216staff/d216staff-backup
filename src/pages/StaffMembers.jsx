import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { hasRole, ASSIGNABLE_ROLES, getRoleLabel, getRoleBadgeColor } from "@/lib/roles";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ArrowLeft, Search, Users, RefreshCw,
  Mail, Calendar, Gift, ShoppingCart,
  CheckCircle, Loader2, User, Shield, Plus, Edit, Trash2
} from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { format } from "date-fns";

export default function StaffMembers() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [filterTier, setFilterTier] = useState("all");
  const [syncingWP, setSyncingWP] = useState(false);
  const [syncingCircle, setSyncingCircle] = useState(false);
  const [showMemberDialog, setShowMemberDialog] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [memberForm, setMemberForm] = useState({
    membership_tier: "online",
    bio: "",
    interests: "",
    joined_date: new Date().toISOString().split("T")[0],
  });

  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: async () => {
      const user = await base44.auth.me();
      if (!user || !hasRole(user, 'admin')) {
        navigate(createPageUrl("Home"));
        return null;
      }
      return user;
    },
  });

  const { data: members = [], isLoading } = useQuery({
    queryKey: ['all-members'],
    queryFn: () => base44.entities.Member.list('-created_date', 500),
    enabled: !!user,
  });

  const { data: allUsers = [] } = useQuery({
    queryKey: ['all-users'],
    queryFn: () => base44.entities.User.list(),
    enabled: !!user,
  });

  const syncWooCommerceMutation = useMutation({
    mutationFn: async () => {
      const response = await base44.functions.invoke('syncWordPress', {});
      if (response.data?.error) {
        throw new Error(response.data.error);
      }
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['all-members'] });
      queryClient.invalidateQueries({ queryKey: ['all-users'] });
      setSyncingWP(false);
      toast.success(data.message || 'WooCommerce sync completed!');
    },
    onError: (error) => {
      setSyncingWP(false);
      toast.error(`WooCommerce sync failed: ${error.message}`);
    }
  });

  const syncCircleMutation = useMutation({
    mutationFn: async () => {
      const response = await base44.functions.invoke('syncCircleSo', {});
      if (response.data?.error) {
        throw new Error(response.data.error);
      }
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['all-members'] });
      setSyncingCircle(false);
      toast.success(data.message || 'Circle.so sync completed!');
    },
    onError: (error) => {
      setSyncingCircle(false);
      toast.error(`Circle.so sync failed: ${error.message}`);
    }
  });

  const handleSyncWooCommerce = () => {
    setSyncingWP(true);
    syncWooCommerceMutation.mutate();
  };

  const handleSyncCircle = () => {
    setSyncingCircle(true);
    syncCircleMutation.mutate();
  };

  const updateRoleMutation = useMutation({
    mutationFn: async ({ userId, role }) => {
      await base44.entities.User.update(userId, { role });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-users'] });
      toast.success('Role updated successfully');
    },
    onError: (error) => {
      toast.error(`Failed to update role: ${error.message}`);
    }
  });

  const handleRoleChange = (member, newRole) => {
    if (!member.user_id) {
      toast.error('No linked user account found for this member');
      return;
    }
    updateRoleMutation.mutate({ userId: member.user_id, role: newRole });
  };

  const createMemberMutation = useMutation({
    mutationFn: (data) => base44.entities.Member.create({
      ...data,
      interests: data.interests ? data.interests.split(",").map(s => s.trim()).filter(Boolean) : [],
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-members'] });
      setShowMemberDialog(false);
      resetMemberForm();
      toast.success('Member created successfully');
    },
    onError: (error) => toast.error(`Failed to create member: ${error.message}`),
  });

  const updateMemberMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Member.update(id, {
      ...data,
      interests: data.interests ? data.interests.split(",").map(s => s.trim()).filter(Boolean) : [],
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-members'] });
      setEditingMember(null);
      setShowMemberDialog(false);
      resetMemberForm();
      toast.success('Member updated successfully');
    },
    onError: (error) => toast.error(`Failed to update member: ${error.message}`),
  });

  const deleteMemberMutation = useMutation({
    mutationFn: (id) => base44.entities.Member.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-members'] });
      toast.success('Member deleted');
    },
    onError: (error) => toast.error(`Failed to delete member: ${error.message}`),
  });

  const resetMemberForm = () => {
    setMemberForm({ membership_tier: "online", bio: "", interests: "", joined_date: new Date().toISOString().split("T")[0] });
  };

  const openEditMember = (member) => {
    setEditingMember(member);
    setMemberForm({
      membership_tier: member.membership_tier || "online",
      bio: member.bio || "",
      interests: member.interests?.join(", ") || "",
      joined_date: member.joined_date || "",
    });
    setShowMemberDialog(true);
  };

  const handleSaveMember = () => {
    if (editingMember) {
      updateMemberMutation.mutate({ id: editingMember.id, data: memberForm });
    } else {
      createMemberMutation.mutate(memberForm);
    }
  };

  if (!user || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-[#727CFF] animate-spin" />
      </div>
    );
  }

  const getMemberUser = (memberEmail) => {
    return allUsers.find(u => u.email === memberEmail);
  };

  const enrichedMembers = members.map(member => {
    const user = getMemberUser(member.created_by);
    return {
      ...member,
      full_name: user?.full_name || member.created_by,
      email: member.created_by,
      user_role: user?.role,
      user_id: user?.id
    };
  });

  const filteredMembers = enrichedMembers.filter(member => {
    const matchesSearch = !searchQuery || 
      member.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      member.email?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesTier = filterTier === "all" || member.membership_tier === filterTier;
    
    return matchesSearch && matchesTier;
  });

  const tierColors = {
    online: "bg-green-500",
    tdh: "bg-blue-500",
    marquee: "bg-purple-500",
    business: "bg-orange-500"
  };

  const tierLabels = {
    online: "Online",
    tdh: "The District House",
    marquee: "Marquee",
    business: "Business"
  };

  const tierCounts = {
    online: enrichedMembers.filter(m => m.membership_tier === 'online').length,
    tdh: enrichedMembers.filter(m => m.membership_tier === 'tdh').length,
    marquee: enrichedMembers.filter(m => m.membership_tier === 'marquee').length,
    business: enrichedMembers.filter(m => m.membership_tier === 'business').length
  };

  const totalGuests = enrichedMembers.reduce((sum, m) => sum + (m.guests_remaining || 0), 0);

  return (
    <div className="min-h-screen pt-20 p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <Button
            variant="ghost"
            onClick={() => navigate(createPageUrl("StaffDashboard"))}
            className="text-[#727CFF] hover:text-white mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Button>
          <div className="flex items-center gap-4 mb-2">
            <div className="w-14 h-14 rounded-2xl bg-[#3210FC]/15 flex items-center justify-center">
              <Users className="w-7 h-7 text-[#727CFF]" />
            </div>
            <div>
              <p className="text-[#727CFF]/60 text-sm font-medium tracking-[0.15em] uppercase mb-2">STAFF PORTAL</p>
              <h1 className="d216-heading text-3xl font-bold text-white mb-2">Member Management</h1>
              <p className="text-white/40 text-[15px]">View and sync member data from WooCommerce and Circle.so</p>
            </div>
          </div>
          <Button
            onClick={() => { resetMemberForm(); setEditingMember(null); setShowMemberDialog(true); }}
            className="bg-[#3210FC] hover:bg-[#3210FC]/90 text-white mt-4"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Member
          </Button>
        </div>

        {/* Sync Cards */}
        <div className="grid md:grid-cols-2 gap-4 mb-6">
          <Card className="bg-gradient-to-br from-blue-900/20 to-transparent border-blue-500/50 p-6">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-lg font-bold text-white mb-1 flex items-center gap-2">
                  <ShoppingCart className="w-5 h-5 text-blue-400" />
                  WooCommerce Sync
                </h3>
                <p className="text-sm text-[#727CFF]">Pull member data from WordPress/WooCommerce</p>
              </div>
            </div>
            <Button
              onClick={handleSyncWooCommerce}
              disabled={syncingWP}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white"
            >
              {syncingWP ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Syncing...
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Sync from WooCommerce
                </>
              )}
            </Button>
          </Card>

          <Card className="bg-gradient-to-br from-purple-900/20 to-transparent border-purple-500/50 p-6">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-lg font-bold text-white mb-1 flex items-center gap-2">
                  <Users className="w-5 h-5 text-purple-400" />
                  Circle.so Sync
                </h3>
                <p className="text-sm text-[#727CFF]">Sync community engagement data</p>
              </div>
            </div>
            <Button
              onClick={handleSyncCircle}
              disabled={syncingCircle}
              className="w-full bg-purple-600 hover:bg-purple-700 text-white"
            >
              {syncingCircle ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Syncing...
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Sync from Circle.so
                </>
              )}
            </Button>
          </Card>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 md:gap-4 mb-6">
          <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent border-white/[0.08] p-4 text-center">
            <Users className="w-6 h-6 text-[#3210FC] mx-auto mb-2" />
            <div className="text-2xl font-bold text-white">{enrichedMembers.length}</div>
            <div className="text-xs text-[#727CFF]">Total Members</div>
          </Card>

          <Card className="bg-gradient-to-br from-green-900/20 to-transparent border-green-500/50 p-4 text-center">
            <div className="w-6 h-6 bg-green-500 rounded-full mx-auto mb-2" />
            <div className="text-2xl font-bold text-white">{tierCounts.online}</div>
            <div className="text-xs text-green-400">Online</div>
          </Card>

          <Card className="bg-gradient-to-br from-blue-900/20 to-transparent border-blue-500/50 p-4 text-center">
            <div className="w-6 h-6 bg-blue-500 rounded-full mx-auto mb-2" />
            <div className="text-2xl font-bold text-white">{tierCounts.tdh}</div>
            <div className="text-xs text-blue-400">TDH</div>
          </Card>

          <Card className="bg-gradient-to-br from-purple-900/20 to-transparent border-purple-500/50 p-4 text-center">
            <div className="w-6 h-6 bg-purple-500 rounded-full mx-auto mb-2" />
            <div className="text-2xl font-bold text-white">{tierCounts.marquee}</div>
            <div className="text-xs text-purple-400">Marquee</div>
          </Card>

          <Card className="bg-gradient-to-br from-orange-900/20 to-transparent border-orange-500/50 p-4 text-center">
            <div className="w-6 h-6 bg-orange-500 rounded-full mx-auto mb-2" />
            <div className="text-2xl font-bold text-white">{tierCounts.business}</div>
            <div className="text-xs text-orange-400">Business</div>
          </Card>
        </div>

        {/* Search and Filters */}
        <div className="flex flex-col md:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-[#727CFF]" />
            <Input
              placeholder="Search by name or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-white/[0.05] border-white/[0.08] text-white"
            />
          </div>
          
          <div className="flex gap-2 flex-wrap">
            {['all', 'online', 'tdh', 'marquee', 'business'].map((tier) => (
              <Button
                key={tier}
                onClick={() => setFilterTier(tier)}
                variant={filterTier === tier ? "default" : "outline"}
                size="sm"
                className={`capitalize ${
                  filterTier === tier
                    ? 'bg-[#3210FC] text-white'
                    : 'border-white/[0.08] text-[#727CFF]'
                }`}
              >
                {tier === 'all' ? 'All' : tierLabels[tier]}
              </Button>
            ))}
          </div>
        </div>

        {/* Members List */}
        <div className="space-y-3">
          {filteredMembers.length === 0 ? (
            <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent border-white/[0.08] p-12 text-center">
              <User className="w-16 h-16 text-[#727CFF] mx-auto mb-4 opacity-50" />
              <p className="text-white/80 mb-2">No members found</p>
              <p className="text-[#727CFF] text-sm">Try syncing from WooCommerce or adjust filters</p>
            </Card>
          ) : (
            filteredMembers.map((member, index) => (
              <motion.div
                key={member.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.02 }}
              >
                <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent border-white/[0.08] p-5 hover:border-[#3210FC] transition-all">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-bold text-white">{member.full_name}</h3>
                        {member.membership_tier && (
                          <Badge className={`${tierColors[member.membership_tier]} text-white`}>
                            {tierLabels[member.membership_tier]}
                          </Badge>
                        )}
                        {member.user_id && (
                          <Select
                            value={member.user_role || 'member'}
                            onValueChange={(value) => handleRoleChange(member, value)}
                          >
                            <SelectTrigger className={`w-[130px] h-7 text-xs border-0 bg-gradient-to-r ${getRoleBadgeColor(member.user_role || 'member')} text-white font-medium`}>
                              <Shield className="w-3 h-3 mr-1" />
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="bg-[#1a1145] border-white/10">
                              {ASSIGNABLE_ROLES.map((role) => (
                                <SelectItem key={role} value={role} className="text-white hover:bg-white/10 focus:bg-white/10 focus:text-white">
                                  {getRoleLabel(role)}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                        {!member.user_id && member.user_role && member.user_role !== 'member' && (
                          <Badge className={`bg-gradient-to-r ${getRoleBadgeColor(member.user_role)} text-white text-xs`}>
                            {getRoleLabel(member.user_role)}
                          </Badge>
                        )}
                      </div>

                      <div className="space-y-1 mb-3">
                        <div className="flex items-center gap-2 text-sm text-[#727CFF]">
                          <Mail className="w-3 h-3" />
                          {member.email}
                        </div>
                        
                        {member.joined_date && (
                          <div className="flex items-center gap-2 text-sm text-[#727CFF]">
                            <Calendar className="w-3 h-3" />
                            Joined {format(new Date(member.joined_date), "MMM d, yyyy")}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-3 text-sm">
                        {member.annual_guest_allowance > 0 && (
                          <div className="flex items-center gap-1.5 text-[#727CFF]">
                            <Gift className="w-4 h-4" />
                            <span className="text-white font-semibold">{member.guests_remaining || 0}</span>
                            <span>/ {member.annual_guest_allowance} guests</span>
                          </div>
                        )}

                        {member.wordpress_id && (
                          <div className="flex items-center gap-1.5 text-green-400">
                            <CheckCircle className="w-4 h-4" />
                            <span className="text-xs">WooCommerce</span>
                          </div>
                        )}

                        {member.circle_so_id && (
                          <div className="flex items-center gap-1.5 text-purple-400">
                            <CheckCircle className="w-4 h-4" />
                            <span className="text-xs">Circle.so</span>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col gap-2 shrink-0">
                      <Button
                        onClick={() => openEditMember(member)}
                        size="sm"
                        variant="outline"
                        className="border-white/[0.08] text-[#727CFF] hover:text-white"
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        onClick={() => {
                          if (window.confirm(`Delete member "${member.full_name}"?`)) {
                            deleteMemberMutation.mutate(member.id);
                          }
                        }}
                        size="sm"
                        variant="outline"
                        className="border-red-500/30 text-red-400 hover:text-red-300"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </Card>
              </motion.div>
            ))
          )}
        </div>
      </div>

      {/* Member Create/Edit Dialog */}
      <Dialog open={showMemberDialog} onOpenChange={(open) => { if (!open) { setShowMemberDialog(false); setEditingMember(null); } }}>
        <DialogContent className="bg-[#0f0a2e] border-white/[0.08] max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-white text-2xl">{editingMember ? 'Edit Member' : 'Add Member'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div>
              <label className="block text-sm text-[#727CFF] mb-2">Membership Tier</label>
              <Select value={memberForm.membership_tier} onValueChange={(val) => setMemberForm({...memberForm, membership_tier: val})}>
                <SelectTrigger className="bg-white/[0.05] border-white/[0.08] text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-[#1a1145] border-white/10">
                  <SelectItem value="online" className="text-white">Online</SelectItem>
                  <SelectItem value="tdh" className="text-white">The District House</SelectItem>
                  <SelectItem value="marquee" className="text-white">Marquee</SelectItem>
                  <SelectItem value="business" className="text-white">Business</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="block text-sm text-[#727CFF] mb-2">Bio</label>
              <Textarea
                value={memberForm.bio}
                onChange={(e) => setMemberForm({...memberForm, bio: e.target.value})}
                className="bg-white/[0.05] border-white/[0.08] text-white h-24"
                placeholder="Member biography..."
              />
            </div>
            <div>
              <label className="block text-sm text-[#727CFF] mb-2">Interests (comma separated)</label>
              <Input
                value={memberForm.interests}
                onChange={(e) => setMemberForm({...memberForm, interests: e.target.value})}
                className="bg-white/[0.05] border-white/[0.08] text-white"
                placeholder="psychedelics, wellness, community"
              />
            </div>
            <div>
              <label className="block text-sm text-[#727CFF] mb-2">Joined Date</label>
              <Input
                type="date"
                value={memberForm.joined_date}
                onChange={(e) => setMemberForm({...memberForm, joined_date: e.target.value})}
                className="bg-white/[0.05] border-white/[0.08] text-white"
              />
            </div>
            <div className="flex gap-3 pt-4">
              <Button
                variant="outline"
                onClick={() => { setShowMemberDialog(false); setEditingMember(null); }}
                className="flex-1 border-white/[0.08] text-[#727CFF]"
              >
                Cancel
              </Button>
              <Button
                onClick={handleSaveMember}
                disabled={createMemberMutation.isPending || updateMemberMutation.isPending}
                className="flex-1 bg-[#3210FC] hover:bg-[#3210FC]/90 text-white"
              >
                {(createMemberMutation.isPending || updateMemberMutation.isPending) ? 'Saving...' : editingMember ? 'Save Changes' : 'Create Member'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}