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
import { hasRole, isAdmin, ASSIGNABLE_ROLES, getRoleLabel, getRoleBadgeColor } from "@/lib/roles";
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
  UserPlus, QrCode, Ticket, Undo2, Send, X, ArrowDownAZ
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
  const [filterRole, setFilterRole] = useState("all"); // all | member | volunteer | manager | admin
  const [filterActivity, setFilterActivity] = useState("all"); // all | recent | dormant | never
  const [syncingWP, setSyncingWP] = useState(false);
  const [syncingCircle, setSyncingCircle] = useState(false);
  const [showMemberDialog, setShowMemberDialog] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [showGuestDialog, setShowGuestDialog] = useState(false);
  const [showCompDialog, setShowCompDialog] = useState(false);
  const [selectedMember, setSelectedMember] = useState(null);
  const [guestForm, setGuestForm] = useState({ guest_name: "", notes: "" });
  const [compForm, setCompForm] = useState({ name: "", role: "VIP", notes: "" });
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [bulkMessageOpen, setBulkMessageOpen] = useState(false);
  const [bulkSubject, setBulkSubject] = useState("");
  const [bulkBody, setBulkBody] = useState("");
  const [sortBy, setSortBy] = useState("last_check_in"); // 'last_check_in' | 'name' | 'joined'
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

  // Per-member last_check_in (from analytics view; gracefully empty if not deployed yet).
  const { data: engagementRows = [] } = useQuery({
    queryKey: ['member-engagement-all'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('member_engagement')
        .select('member_id, last_check_in, lifetime_check_ins');
      if (error) return [];
      return data || [];
    },
    enabled: !!user,
  });
  const engagementMap = React.useMemo(() => {
    const m = {};
    engagementRows.forEach((r) => { m[r.member_id] = r; });
    return m;
  }, [engagementRows]);

  const { data: eventCheckIns = [] } = useQuery({
    queryKey: ['event-check-ins', tonightEvent?.id],
    queryFn: async () => {
      const { data } = await supabase.from('event_check_ins').select('*').eq('event_id', tonightEvent.id);
      return data || [];
    },
    enabled: !!tonightEvent,
  });

  // Active subscriptions — used to render SUB/YEARLY pill next to tier badge
  // (parity with mobile StaffMembersScreen).
  const { data: activeSubs = [] } = useQuery({
    queryKey: ['member-subscriptions'],
    queryFn: async () => {
      const { data } = await supabase
        .from('subscriptions')
        .select('user_email, billing_cycle, status')
        .eq('status', 'active');
      return data || [];
    },
    staleTime: 60_000,
  });
  const subByEmail = React.useMemo(() => {
    const m = new Map();
    activeSubs.forEach((s) => { if (s.user_email) m.set(s.user_email.toLowerCase(), s); });
    return m;
  }, [activeSubs]);

  const addGuestMutation = useMutation({
    mutationFn: async ({ member, guestData }) => {
      // Atomic increment + limit check (race-safe). RPC throws if over limit.
      // Admins bypass the tier cap via p_force.
      const { error: rpcErr } = await supabase.rpc('increment_guests_used', {
        p_member_id: member.id,
        p_force: isAdmin(user),
      });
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

  const bulkMessageMutation = useMutation({
    mutationFn: async ({ recipients, subject, message }) => {
      const real = recipients.filter((e) => e && !e.endsWith('@d216.local') && !e.startsWith('guest+') && !e.startsWith('comp+'));
      if (real.length === 0) throw new Error('No valid recipients (synthetic guest+/comp+ emails skipped).');
      await supabase.from('notifications').insert(real.map((email) => ({
        user_email: email,
        title: subject,
        message,
        type: 'message',
        channel: 'email',
      })));
      for (const email of real) {
        try {
          await supabase.functions.invoke('send-email', {
            body: {
              type: 'direct_message',
              data: {
                recipient_email: email,
                user_name: email,
                subject,
                message,
                from_name: user?.full_name || 'District 216',
              },
            },
          });
        } catch (e) {
          console.warn('bulk email failed for', email, e);
        }
      }
      return real.length;
    },
    onSuccess: (count) => {
      toast.success(`Sent to ${count} member${count === 1 ? '' : 's'}`);
      setBulkMessageOpen(false);
      setBulkSubject("");
      setBulkBody("");
      setSelectedIds(new Set());
    },
    onError: (e) => toast.error(`Bulk send failed: ${e.message}`),
  });

  const bulkSetTierMutation = useMutation({
    mutationFn: async ({ ids, tier }) => {
      const { error } = await supabase.from('members').update({ membership_tier: tier }).in('id', ids);
      if (error) throw error;
      return ids.length;
    },
    onSuccess: (count) => {
      queryClient.invalidateQueries({ queryKey: ['all-members'] });
      toast.success(`Updated ${count} member${count === 1 ? '' : 's'}`);
      setSelectedIds(new Set());
    },
    onError: (e) => toast.error(`Bulk tier update failed: ${e.message}`),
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
      // Members table can have null `email` (only `created_by`) and/or null `full_name` (only `name`).
      // Always pull a canonical address + display name so the row is queryable later.
      const email = (member.email || member.created_by || '').toLowerCase();
      const name = member.full_name || member.name || email;
      if (!email) throw new Error('Member has no email on file');
      if (!tonightEvent?.id) throw new Error("No event flagged for tonight");
      // Idempotent: don't double-insert if a check-in already exists for this email + event.
      const { data: existing } = await supabase.from('event_check_ins')
        .select('id').eq('event_id', tonightEvent.id).eq('user_email', email)
        .is('checked_out_at', null).limit(1);
      if (existing && existing.length > 0) return existing[0];
      const { data, error } = await supabase.from('event_check_ins').insert({
        event_id: tonightEvent.id,
        user_email: email,
        user_name: name,
        check_in_time: new Date().toISOString(),
        check_in_method: 'manual',
      }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: (_data, member) => {
      queryClient.invalidateQueries({ queryKey: ['event-check-ins'] });
      queryClient.invalidateQueries({ queryKey: ['event-check-ins-detail'] });
      queryClient.invalidateQueries({ queryKey: ['tonight-check-ins'] });
      toast.success('Member checked in');
      // Send check-in confirmation email (non-blocking, fire-and-forget).
      const email = (member.email || member.created_by || '').toLowerCase();
      const name = member.full_name || member.name || email;
      if (email && tonightEvent?.id) {
        supabase.functions.invoke('send-email', {
          body: {
            type: 'check_in_confirmation',
            data: {
              recipient_email: email,
              user_name: name,
              event_title: tonightEvent.title,
              check_in_time: new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }),
              app_url: typeof window !== 'undefined' ? window.location.origin : '',
            },
          },
        }).catch((err) => console.error('Check-in email failed:', err));
      }
    },
    onError: (error) => toast.error(`Check-in failed: ${error.message}`),
  });

  // Undo a member check-in for tonight's event.
  const undoCheckInMutation = useMutation({
    mutationFn: async (member) => {
      const email = (member.email || member.created_by || '').toLowerCase();
      if (!email || !tonightEvent?.id) throw new Error('Cannot undo — missing event or email');
      const { error } = await supabase.from('event_check_ins')
        .delete()
        .eq('event_id', tonightEvent.id)
        .eq('user_email', email);
      if (error) throw error;
      return member.full_name || member.name || email;
    },
    onSuccess: (name) => {
      queryClient.invalidateQueries({ queryKey: ['event-check-ins'] });
      queryClient.invalidateQueries({ queryKey: ['event-check-ins-detail'] });
      queryClient.invalidateQueries({ queryKey: ['tonight-check-ins'] });
      toast.success(`${name} marked not in`);
    },
    onError: (error) => toast.error(`Undo failed: ${error.message}`),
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
    mutationFn: async ({ email, role }) => {
      if (!email) throw new Error('Member has no email');
      // Use SECURITY DEFINER RPC so both public.users and public.members are
      // updated in the same call. Direct UPDATE on public.users is blocked by
      // RLS for any caller that isn't already an admin per `is_admin()` —
      // which is exactly the user we're trying to promote.
      const { error } = await supabase.rpc('admin_set_user_role', {
        p_email: email,
        p_role: role,
      });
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
    updateRoleMutation.mutate({
      email: member.email || member.created_by,
      role: newRole,
    });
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
    const eng = engagementMap[member.id];
    return {
      ...member,
      full_name: member.name || user?.full_name || member.created_by,
      email: member.created_by,
      user_role: member.role || user?.role || 'member',
      last_check_in: eng?.last_check_in || null,
      lifetime_check_ins: eng?.lifetime_check_ins || 0,
    };
  });

  const filteredMembers = enrichedMembers.filter(member => {
    const matchesSearch = !searchQuery ||
      member.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      member.email?.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesTier = filterTier === "all" || member.membership_tier === filterTier;

    const matchesRole =
      filterRole === "all" || (member.role || "member") === filterRole;

    let matchesActivity = true;
    if (filterActivity !== "all") {
      const lastTs = member.last_check_in ? new Date(member.last_check_in).getTime() : 0;
      const now = Date.now();
      const days30 = 30 * 24 * 60 * 60 * 1000;
      const days90 = 90 * 24 * 60 * 60 * 1000;
      if (filterActivity === "recent") matchesActivity = lastTs > 0 && now - lastTs <= days30;
      else if (filterActivity === "dormant") matchesActivity = lastTs > 0 && now - lastTs > days90;
      else if (filterActivity === "never") matchesActivity = lastTs === 0;
    }

    return matchesSearch && matchesTier && matchesRole && matchesActivity;
  }).sort((a, b) => {
    if (sortBy === "name") return (a.full_name || "").localeCompare(b.full_name || "");
    if (sortBy === "joined") return new Date(b.joined_date || 0) - new Date(a.joined_date || 0);
    // default: last_check_in desc, never-checked-in last
    const ad = a.last_check_in ? new Date(a.last_check_in).getTime() : 0;
    const bd = b.last_check_in ? new Date(b.last_check_in).getTime() : 0;
    return bd - ad;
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

          {/* Role + activity filters */}
          <div className="flex gap-2 flex-wrap mb-4 items-center">
            <span className="text-[10px] uppercase tracking-wider text-white/30 mr-1">Role</span>
            {[
              { key: "all", label: "All" },
              { key: "admin", label: "Admin" },
              { key: "manager", label: "Manager" },
              { key: "volunteer", label: "Volunteer" },
              { key: "member", label: "Member" },
            ].map((r) => (
              <button
                key={r.key}
                onClick={() => setFilterRole(r.key)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all ${
                  filterRole === r.key
                    ? "bg-[#3210FC] text-white"
                    : "bg-white/[0.04] text-white/50 hover:text-white hover:bg-white/[0.08]"
                }`}
              >
                {r.label}
              </button>
            ))}
            <span className="text-[10px] uppercase tracking-wider text-white/30 ml-3 mr-1">Activity</span>
            {[
              { key: "all", label: "Anytime" },
              { key: "recent", label: "Active (30d)" },
              { key: "dormant", label: "Dormant (>90d)" },
              { key: "never", label: "Never checked in" },
            ].map((a) => (
              <button
                key={a.key}
                onClick={() => setFilterActivity(a.key)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all ${
                  filterActivity === a.key
                    ? "bg-emerald-600 text-white"
                    : "bg-white/[0.04] text-white/50 hover:text-white hover:bg-white/[0.08]"
                }`}
              >
                {a.label}
              </button>
            ))}
            {(filterRole !== "all" || filterActivity !== "all" || filterTier !== "all") && (
              <button
                onClick={() => {
                  setFilterRole("all");
                  setFilterActivity("all");
                  setFilterTier("all");
                }}
                className="ml-auto px-2.5 py-1 rounded-lg text-[11px] font-medium text-[#727CFF] hover:text-white transition-all"
              >
                Reset all filters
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

        {/* Sort + bulk-select toolbar */}
        <div className="flex items-center justify-between gap-2 mb-4 flex-wrap">
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              className="border-white/[0.08] text-white/70 hover:text-white h-8"
              onClick={() => {
                if (selectedIds.size === filteredMembers.length) setSelectedIds(new Set());
                else setSelectedIds(new Set(filteredMembers.map((m) => m.id)));
              }}
            >
              {selectedIds.size === filteredMembers.length && filteredMembers.length > 0
                ? "Clear selection"
                : `Select all (${filteredMembers.length})`}
            </Button>
            {selectedIds.size > 0 && hasRole(user, "manager") && (
              <>
                <Badge className="bg-[#3210FC]/20 text-[#727CFF] border-0">{selectedIds.size} selected</Badge>
                <Button
                  size="sm"
                  className="bg-[#3210FC] hover:bg-[#3210FC]/90 h-8"
                  onClick={() => setBulkMessageOpen(true)}
                >
                  <Send className="w-3 h-3 mr-1" /> Message
                </Button>
                <Select onValueChange={(tier) => bulkSetTierMutation.mutate({ ids: Array.from(selectedIds), tier })}>
                  <SelectTrigger className="bg-white/[0.04] border-white/10 text-white h-8 w-[140px]">
                    <SelectValue placeholder="Bulk tier..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="online">Online</SelectItem>
                    <SelectItem value="tdh">The District House</SelectItem>
                    <SelectItem value="marquee">Marquee</SelectItem>
                    <SelectItem value="business">Business</SelectItem>
                  </SelectContent>
                </Select>
              </>
            )}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-white/40 text-xs flex items-center gap-1"><ArrowDownAZ className="w-3 h-3" /> Sort</span>
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="bg-white/[0.04] border-white/10 text-white h-8 w-[170px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="last_check_in">Last check-in</SelectItem>
                <SelectItem value="name">Name (A-Z)</SelectItem>
                <SelectItem value="joined">Recently joined</SelectItem>
              </SelectContent>
            </Select>
          </div>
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
              const memberEmail = (member.email || member.created_by || '').toLowerCase();
              const isCheckedIn = !!tonightEvent && !!memberEmail && eventCheckIns.some(c => (c.user_email || '').toLowerCase() === memberEmail);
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
                    className={`relative bg-gradient-to-br from-white/[0.04] to-transparent border transition-all p-4 cursor-pointer ${
                      isCheckedIn
                        ? 'border-green-500/60 ring-1 ring-green-500/30 shadow-[0_0_20px_-8px_rgba(34,197,94,0.5)]'
                        : 'border-white/[0.08] hover:border-[#3210FC]/50'
                    }`}
                    onClick={() => navigate(createPageUrl('MemberProfile') + '?id=' + member.id)}
                  >
                    {/* Bulk-select checkbox */}
                    {hasRole(user, "manager") && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedIds((prev) => {
                            const next = new Set(prev);
                            if (next.has(member.id)) next.delete(member.id);
                            else next.add(member.id);
                            return next;
                          });
                        }}
                        className={`absolute top-2 right-2 w-5 h-5 rounded border flex items-center justify-center transition-all ${
                          selectedIds.has(member.id)
                            ? 'bg-[#3210FC] border-[#3210FC]'
                            : 'bg-white/[0.04] border-white/20 hover:border-white/40'
                        }`}
                      >
                        {selectedIds.has(member.id) && <CheckCircle className="w-3 h-3 text-white" />}
                      </button>
                    )}
                    {/* Header: Avatar + Name + Tier */}
                    <div className="flex items-start gap-3 mb-3">
                      <div className={`w-11 h-11 rounded-xl ${tierColors[member.membership_tier] || 'bg-gray-600'} flex items-center justify-center text-white font-bold text-sm shrink-0`}>
                        {member.avatar_url ? (
                          <img src={member.avatar_url} alt="" className="w-full h-full rounded-xl object-cover" />
                        ) : initials}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-white font-semibold text-sm truncate">{member.full_name}</h3>
                          {isCheckedIn && (
                            <Badge className="bg-green-500/20 text-green-300 border-0 text-[10px] gap-1">
                              <CheckCircle className="w-3 h-3" /> Signed in
                            </Badge>
                          )}
                        </div>
                        <p className="text-[#727CFF] text-xs truncate">{member.email}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge className={`${tierColors[member.membership_tier]} text-white text-[10px] px-1.5 py-0`}>
                            {tierLabels[member.membership_tier] || 'Unknown'}
                          </Badge>
                          {member.circle_so_id && (
                            <Badge
                              className="bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 text-[10px] px-1.5 py-0 gap-1"
                              title={member.last_sync_date ? `Circle synced ${new Date(member.last_sync_date).toLocaleString()}` : 'Synced from Circle.so'}
                            >
                              <span className="w-1 h-1 rounded-full bg-cyan-400" />
                              Circle
                            </Badge>
                          )}
                          {(() => {
                            const sub = member.email ? subByEmail.get(String(member.email).toLowerCase()) : null;
                            if (!sub) return null;
                            const yearly = String(sub.billing_cycle || '').toLowerCase() === 'yearly';
                            return (
                              <Badge className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] px-1.5 py-0">
                                {yearly ? 'YEARLY' : 'SUB'}
                              </Badge>
                            );
                          })()}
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
                        {member.last_check_in && (
                          <p className="text-white/40 text-[10px] mt-1 flex items-center gap-1">
                            <CheckCircle className="w-2.5 h-2.5" /> Last check-in {format(new Date(member.last_check_in), "MMM d, yyyy")}
                          </p>
                        )}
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

                      {tonightEvent && isCheckedIn && (
                        <Button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (window.confirm(`Undo check-in for ${member.full_name || member.name}?`)) {
                              undoCheckInMutation.mutate(member);
                            }
                          }}
                          size="sm"
                          variant="outline"
                          className="border-amber-500/30 text-amber-400 hover:text-amber-300 text-xs h-7 px-2"
                          disabled={undoCheckInMutation.isPending}
                        >
                          <Undo2 className="w-3 h-3 mr-1" />
                          Undo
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

      {/* Bulk-message Dialog */}
      <Dialog open={bulkMessageOpen} onOpenChange={setBulkMessageOpen}>
        <DialogContent className="bg-[#1a1145] border-white/10 text-white max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-white">
              Message {selectedIds.size} member{selectedIds.size === 1 ? "" : "s"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 mt-2">
            <Input
              placeholder="Subject"
              value={bulkSubject}
              onChange={(e) => setBulkSubject(e.target.value)}
              className="bg-white/[0.04] border-white/10 text-white"
            />
            <Textarea
              placeholder="Message"
              value={bulkBody}
              onChange={(e) => setBulkBody(e.target.value)}
              rows={6}
              className="bg-white/[0.04] border-white/10 text-white"
            />
            <p className="text-white/40 text-[11px]">
              Sends an in-app notification + email via hello@district216.com. Synthetic guest+/comp+ addresses are skipped automatically.
            </p>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setBulkMessageOpen(false)} className="flex-1 border-white/[0.08] text-[#727CFF]">
                Cancel
              </Button>
              <Button
                onClick={() => {
                  const recipients = enrichedMembers
                    .filter((m) => selectedIds.has(m.id))
                    .map((m) => (m.email || "").toLowerCase())
                    .filter(Boolean);
                  bulkMessageMutation.mutate({ recipients, subject: bulkSubject.trim(), message: bulkBody.trim() });
                }}
                disabled={!bulkSubject.trim() || !bulkBody.trim() || bulkMessageMutation.isPending}
                className="flex-1 bg-[#3210FC] hover:bg-[#3210FC]/90 text-white"
              >
                {bulkMessageMutation.isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : <><Send className="w-3 h-3 mr-1" />Send</>}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}