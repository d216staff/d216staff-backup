import React, { useState } from "react";
import { supabase } from "@/api/supabaseClient";
import { useAuth } from "@/lib/AuthContext";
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
  CheckCircle, Loader2, User, Shield, Plus, Edit, Trash2,
  UserPlus, QrCode, Ticket
} from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { format } from "date-fns";
import { useTonightEvent } from "@/hooks/useTonightEvent";
import { GUEST_LIMITS } from "@/lib/membership";

export default function StaffMembers() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [filterTier, setFilterTier] = useState("all");
  const [syncingWP, setSyncingWP] = useState(false);
  const [syncingCircle, setSyncingCircle] = useState(false);
  const [showMemberDialog, setShowMemberDialog] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [showGuestDialog, setShowGuestDialog] = useState(false);
  const [showCompDialog, setShowCompDialog] = useState(false);
  const [selectedMember, setSelectedMember] = useState(null);
  const [guestForm, setGuestForm] = useState({ guest_name: "", notes: "" });
  const [compForm, setCompForm] = useState({ name: "", role: "VIP", notes: "" });
  const [memberForm, setMemberForm] = useState({
    membership_tier: "online",
    bio: "",
    interests: "",
    joined_date: new Date().toISOString().split("T")[0],
  });

  const { user } = useAuth();

  const { data: members = [], isLoading } = useQuery({
    queryKey: ['all-members'],
    queryFn: async () => {
      const { data } = await supabase.from('members').select('*').order('created_date', { ascending: false }).limit(500);
      return data || [];
    },
    enabled: !!user,
  });

  const { data: allUsers = [] } = useQuery({
    queryKey: ['all-users'],
    queryFn: async () => {
      const { data } = await supabase.from('users').select('*');
      return data || [];
    },
    enabled: !!user,
  });

  const { data: tonightEvent } = useTonightEvent();

  const { data: eventCheckIns = [] } = useQuery({
    queryKey: ['event-check-ins', tonightEvent?.id],
    queryFn: async () => {
      const { data } = await supabase.from('event_check_ins').select('*').eq('event_id', tonightEvent.id);
      return data || [];
    },
    enabled: !!tonightEvent,
  });

  const addGuestMutation = useMutation({
    mutationFn: async ({ member, guestData }) => {
      // Atomic increment + limit check (race-safe). RPC throws if over limit.
      const { error: rpcErr } = await supabase.rpc('increment_guests_used', { p_member_id: member.id });
      if (rpcErr) throw new Error(rpcErr.message);

      const { error: insertErr } = await supabase.from('guest_entries').insert({
        event_id: tonightEvent.id,
        member_email: member.email,
        member_name: member.full_name || member.name || member.email,
        guest_name: guestData.guest_name,
        notes: guestData.notes,
      });
      if (insertErr) {
        await supabase.rpc('decrement_guests_used', { p_member_id: member.id });
        throw insertErr;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-members'] });
      queryClient.invalidateQueries({ queryKey: ['tonight-guests'] });
      setShowGuestDialog(false);
      setGuestForm({ guest_name: "", notes: "" });
      toast.success('Guest added successfully');
    },
    onError: (error) => toast.error(error.message),
  });

  const addCompMutation = useMutation({
    mutationFn: async (data) => {
      const { data: result, error } = await supabase.from('comps').insert({
        ...data,
        event_id: tonightEvent.id,
        status: 'pending',
      }).select().single();
      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tonight-comps'] });
      setShowCompDialog(false);
      setCompForm({ name: "", role: "VIP", notes: "" });
      toast.success('Comp added successfully');
    },
    onError: (error) => toast.error(`Failed to add comp: ${error.message}`),
  });

  const checkInMemberMutation = useMutation({
    mutationFn: async (member) => {
      const { data, error } = await supabase.from('event_check_ins').insert({
        event_id: tonightEvent.id,
        user_email: member.email,
        user_name: member.full_name,
        check_in_time: new Date().toISOString(),
        check_in_method: 'manual',
      }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['event-check-ins'] });
      toast.success('Member checked in');
    },
    onError: (error) => toast.error(`Check-in failed: ${error.message}`),
  });

  const syncWooCommerceMutation = useMutation({
    mutationFn: async () => {
      const { data: response, error } = await supabase.functions.invoke('sync-wordpress', { body: {} });
      if (error) throw error;
      if (response?.error) throw new Error(response.error);
      return response;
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
      const { data: response, error } = await supabase.functions.invoke('sync-circle', { body: {} });
      if (error) throw error;
      if (response?.error) throw new Error(response.error);
      return response;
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
    mutationFn: async ({ memberId, role }) => {
      const { error } = await supabase.from('members').update({ role }).eq('id', memberId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-members'] });
      queryClient.invalidateQueries({ queryKey: ['all-users'] });
      toast.success('Role updated successfully');
    },
    onError: (error) => {
      toast.error(`Failed to update role: ${error.message}`);
    }
  });

  const handleRoleChange = (member, newRole) => {
    updateRoleMutation.mutate({ memberId: member.id, role: newRole });
  };

  const createMemberMutation = useMutation({
    mutationFn: async (data) => {
      const { data: result, error } = await supabase.from('members').insert({
        ...data,
        interests: data.interests ? data.interests.split(",").map(s => s.trim()).filter(Boolean) : [],
      }).select().single();
      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-members'] });
      setShowMemberDialog(false);
      resetMemberForm();
      toast.success('Member created successfully');
    },
    onError: (error) => toast.error(`Failed to create member: ${error.message}`),
  });

  const updateMemberMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      const { data: result, error } = await supabase.from('members').update({
        ...data,
        interests: data.interests ? data.interests.split(",").map(s => s.trim()).filter(Boolean) : [],
      }).eq('id', id).select().single();
      if (error) throw error;
      return result;
    },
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
    mutationFn: async (id) => {
      const { error } = await supabase.from('members').delete().eq('id', id);
      if (error) throw error;
    },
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
      full_name: member.name || user?.full_name || member.created_by,
      email: member.created_by,
      user_role: member.role || user?.role || 'member',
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
        <div className="mb-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4">
            <div>
              <h1 className="d216-heading text-3xl font-bold text-white mb-1">Members</h1>
              <p className="text-white/40 text-sm">{enrichedMembers.length} total members</p>
            </div>
            <div className="flex gap-2">
              <Button
                onClick={() => { resetMemberForm(); setEditingMember(null); setShowMemberDialog(true); }}
                className="bg-[#3210FC] hover:bg-[#3210FC]/90 text-white"
                size="sm"
              >
                <Plus className="w-4 h-4 mr-1" />
                Add Member
              </Button>
              <Button
                onClick={handleSyncWooCommerce}
                disabled={syncingWP}
                variant="outline"
                size="sm"
                className="border-white/[0.08] text-[#727CFF]"
              >
                {syncingWP ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
              </Button>
            </div>
          </div>

          {/* Tier Stats */}
          <div className="flex gap-2 flex-wrap mb-4">
            {Object.entries(tierCounts).map(([tier, count]) => (
              <button
                key={tier}
                onClick={() => setFilterTier(filterTier === tier ? "all" : tier)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  filterTier === tier
                    ? `${tierColors[tier]} text-white`
                    : 'bg-white/[0.04] text-white/50 hover:text-white hover:bg-white/[0.08]'
                }`}
              >
                {tierLabels[tier]} ({count})
              </button>
            ))}
            {filterTier !== "all" && (
              <button
                onClick={() => setFilterTier("all")}
                className="px-3 py-1.5 rounded-lg text-xs font-medium text-[#727CFF] hover:text-white transition-all"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Search */}
        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-[#727CFF]" />
          <Input
            placeholder="Search by name or email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 bg-white/[0.05] border-white/[0.08] text-white"
          />
        </div>

        {/* Member Cards Grid */}
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {filteredMembers.length === 0 ? (
            <Card className="md:col-span-2 xl:col-span-3 bg-gradient-to-br from-[#3210FC]/20 to-transparent border-white/[0.08] p-12 text-center">
              <User className="w-16 h-16 text-[#727CFF] mx-auto mb-4 opacity-50" />
              <p className="text-white/80 mb-2">No members found</p>
            </Card>
          ) : (
            filteredMembers.map((member, index) => {
              const isCheckedIn = tonightEvent && eventCheckIns.some(c => c.user_email === member.email);
              const guestLimit = GUEST_LIMITS[member.membership_tier] || 0;
              const guestsUsed = member.guests_used_this_year || 0;
              const initials = (member.full_name || '?').split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
              
              return (
                <motion.div
                  key={member.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.015 }}
                >
                  <Card
                    className="bg-gradient-to-br from-white/[0.04] to-transparent border-white/[0.08] hover:border-[#3210FC]/50 transition-all p-4 cursor-pointer"
                    onClick={() => navigate(createPageUrl('MemberProfile') + '?id=' + member.id)}
                  >
                    {/* Header: Avatar + Name + Tier */}
                    <div className="flex items-start gap-3 mb-3">
                      <div className={`w-11 h-11 rounded-xl ${tierColors[member.membership_tier] || 'bg-gray-600'} flex items-center justify-center text-white font-bold text-sm shrink-0`}>
                        {member.avatar_url ? (
                          <img src={member.avatar_url} alt="" className="w-full h-full rounded-xl object-cover" />
                        ) : initials}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="text-white font-semibold text-sm truncate">{member.full_name}</h3>
                          {isCheckedIn && (
                            <CheckCircle className="w-4 h-4 text-green-400 shrink-0" />
                          )}
                        </div>
                        <p className="text-[#727CFF] text-xs truncate">{member.email}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge className={`${tierColors[member.membership_tier]} text-white text-[10px] px-1.5 py-0`}>
                            {tierLabels[member.membership_tier] || 'Unknown'}
                          </Badge>
                          <Select
                              value={member.user_role || 'member'}
                              onValueChange={(value) => handleRoleChange(member, value)}
                            >
                              <SelectTrigger className={`h-5 text-[10px] border-0 bg-gradient-to-r ${getRoleBadgeColor(member.user_role || 'member')} text-white font-medium px-1.5 w-auto min-w-[70px]`}>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent className="bg-[#1a1145] border-white/10">
                                {ASSIGNABLE_ROLES.map((role) => (
                                  <SelectItem key={role} value={role} className="text-white hover:bg-white/10 focus:bg-white/10 focus:text-white text-xs">
                                    {getRoleLabel(role)}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                        </div>
                      </div>
                    </div>

                    {/* Guest Tracker */}
                    {guestLimit > 0 && (
                      <div className="mb-3 px-1">
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="text-[#727CFF] flex items-center gap-1">
                            <Gift className="w-3 h-3" /> Guests
                          </span>
                          <span className="text-white/60">{guestsUsed} / {guestLimit} used</span>
                        </div>
                        <div className="h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${guestsUsed >= guestLimit ? 'bg-red-500' : 'bg-[#3210FC]'}`}
                            style={{ width: `${Math.min((guestsUsed / guestLimit) * 100, 100)}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="flex gap-1.5 flex-wrap">
                      <Button
                        onClick={(e) => { e.stopPropagation(); openEditMember(member); }}
                        size="sm"
                        variant="outline"
                        className="border-white/[0.08] text-[#727CFF] hover:text-white text-xs h-7 px-2"
                      >
                        <Edit className="w-3 h-3 mr-1" />
                        Edit
                      </Button>

                      {tonightEvent && !isCheckedIn && (
                        <Button
                          onClick={(e) => { e.stopPropagation(); checkInMemberMutation.mutate(member); }}
                          size="sm"
                          variant="outline"
                          className="border-green-500/30 text-green-400 hover:text-green-300 text-xs h-7 px-2"
                        >
                          <QrCode className="w-3 h-3 mr-1" />
                          Check In
                        </Button>
                      )}

                      {tonightEvent && guestLimit > 0 && guestsUsed < guestLimit && (
                        <Button
                          onClick={(e) => { e.stopPropagation(); setSelectedMember(member); setShowGuestDialog(true); }}
                          size="sm"
                          variant="outline"
                          className="border-[#727CFF]/30 text-[#727CFF] hover:text-white text-xs h-7 px-2"
                        >
                          <UserPlus className="w-3 h-3 mr-1" />
                          Guest
                        </Button>
                      )}

                      {tonightEvent && (
                        <Button
                          onClick={(e) => { e.stopPropagation(); setSelectedMember(member); setCompForm({ name: "", role: "VIP", notes: "" }); setShowCompDialog(true); }}
                          size="sm"
                          variant="outline"
                          className="border-amber-500/30 text-amber-400 hover:text-amber-300 text-xs h-7 px-2"
                        >
                          <Ticket className="w-3 h-3 mr-1" />
                          Comp
                        </Button>
                      )}

                      <Button
                        onClick={(e) => { e.stopPropagation(); if (window.confirm(`Delete "${member.full_name}"?`)) deleteMemberMutation.mutate(member.id); }}
                        size="sm"
                        variant="ghost"
                        className="text-red-400/50 hover:text-red-400 text-xs h-7 px-2 ml-auto"
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  </Card>
                </motion.div>
              );
            })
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

      {/* Add Guest Dialog */}
      <Dialog open={showGuestDialog} onOpenChange={(open) => { if (!open) setShowGuestDialog(false); }}>
        <DialogContent className="bg-[#0f0a2e] border-white/[0.08] max-w-md">
          <DialogHeader>
            <DialogTitle className="text-white text-xl">Add Guest for {selectedMember?.full_name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <p className="text-sm text-[#727CFF]">
              {selectedMember && `${selectedMember.guests_used_this_year || 0} / ${GUEST_LIMITS[selectedMember.membership_tier] || 0} guests used this year`}
            </p>
            <div>
              <label className="block text-sm text-[#727CFF] mb-2">Guest Name *</label>
              <Input
                value={guestForm.guest_name}
                onChange={(e) => setGuestForm({...guestForm, guest_name: e.target.value})}
                className="bg-white/[0.05] border-white/[0.08] text-white"
                placeholder="Guest's full name"
              />
            </div>
            <div>
              <label className="block text-sm text-[#727CFF] mb-2">Notes</label>
              <Input
                value={guestForm.notes}
                onChange={(e) => setGuestForm({...guestForm, notes: e.target.value})}
                className="bg-white/[0.05] border-white/[0.08] text-white"
                placeholder="Optional notes"
              />
            </div>
            <div className="flex gap-3 pt-2">
              <Button variant="outline" onClick={() => setShowGuestDialog(false)} className="flex-1 border-white/[0.08] text-[#727CFF]">
                Cancel
              </Button>
              <Button
                onClick={() => addGuestMutation.mutate({ member: selectedMember, guestData: guestForm })}
                disabled={!guestForm.guest_name || addGuestMutation.isPending}
                className="flex-1 bg-[#3210FC] hover:bg-[#3210FC]/90 text-white"
              >
                {addGuestMutation.isPending ? 'Adding...' : 'Add Guest'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Add Comp Dialog */}
      <Dialog open={showCompDialog} onOpenChange={(open) => { if (!open) setShowCompDialog(false); }}>
        <DialogContent className="bg-[#0f0a2e] border-white/[0.08] max-w-md">
          <DialogHeader>
            <DialogTitle className="text-white text-xl">Add Comp for {selectedMember?.full_name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div>
              <label className="block text-sm text-[#727CFF] mb-2">Name on Comp *</label>
              <Input
                value={compForm.name}
                onChange={(e) => setCompForm({...compForm, name: e.target.value})}
                className="bg-white/[0.05] border-white/[0.08] text-white"
                placeholder="Name"
              />
            </div>
            <div>
              <label className="block text-sm text-[#727CFF] mb-2">Reason / Role</label>
              <select
                value={compForm.role}
                onChange={(e) => setCompForm({...compForm, role: e.target.value})}
                className="w-full rounded-md bg-white/[0.05] border border-white/[0.08] text-white px-3 py-2 text-sm"
              >
                <option value="VIP">VIP</option>
                <option value="Press">Press</option>
                <option value="Partner">Partner</option>
                <option value="Speaker">Speaker</option>
                <option value="Sponsor">Sponsor</option>
                <option value="Staff">Staff</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-sm text-[#727CFF] mb-2">Notes</label>
              <Input
                value={compForm.notes}
                onChange={(e) => setCompForm({...compForm, notes: e.target.value})}
                className="bg-white/[0.05] border-white/[0.08] text-white"
              />
            </div>
            <div className="flex gap-3 pt-2">
              <Button variant="outline" onClick={() => setShowCompDialog(false)} className="flex-1 border-white/[0.08] text-[#727CFF]">
                Cancel
              </Button>
              <Button
                onClick={() => addCompMutation.mutate({ ...compForm, email: selectedMember?.email })}
                disabled={!compForm.name || addCompMutation.isPending}
                className="flex-1 bg-[#3210FC] hover:bg-[#3210FC]/90 text-white"
              >
                {addCompMutation.isPending ? 'Adding...' : 'Add Comp'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}