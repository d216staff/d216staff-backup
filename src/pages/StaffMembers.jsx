import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import {
  ArrowLeft, Search, Users, RefreshCw, Download,
  Mail, Calendar, Award, Gift, ShoppingCart,
  CheckCircle, AlertCircle, Loader2, User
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

  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: async () => {
      const user = await base44.auth.me();
      if (!user || user.role !== 'admin') {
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
    queryFn: () => base44.asServiceRole.entities.User.list(),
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
      toast.success(`✅ ${data.message || 'WooCommerce sync completed!'}`);
    },
    onError: (error) => {
      setSyncingWP(false);
      toast.error(`❌ WooCommerce sync failed: ${error.message}`);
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
      toast.success(`✅ ${data.message || 'Circle.so sync completed!'}`);
    },
    onError: (error) => {
      setSyncingCircle(false);
      toast.error(`❌ Circle.so sync failed: ${error.message}`);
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
      user_role: user?.role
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
          <h1 className="text-3xl font-bold text-white mb-2">Member Management</h1>
          <p className="text-[#727CFF]">View and sync member data from WooCommerce and Circle.so</p>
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
          <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent border-[#3210FC]/50 p-4 text-center">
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
              className="pl-10 bg-[#3210FC]/20 border-[#3210FC]/50 text-white"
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
                    : 'border-[#3210FC]/50 text-[#727CFF]'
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
            <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent border-[#3210FC]/50 p-12 text-center">
              <User className="w-16 h-16 text-[#727CFF] mx-auto mb-4 opacity-50" />
              <p className="text-[#FEFEFE] mb-2">No members found</p>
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
                <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent border-[#3210FC]/50 p-5 hover:border-[#3210FC] transition-all">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-bold text-white">{member.full_name}</h3>
                        {member.membership_tier && (
                          <Badge className={`${tierColors[member.membership_tier]} text-white`}>
                            {tierLabels[member.membership_tier]}
                          </Badge>
                        )}
                        {member.user_role === 'admin' && (
                          <Badge variant="outline" className="border-yellow-500 text-yellow-400">
                            Admin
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
                  </div>
                </Card>
              </motion.div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}