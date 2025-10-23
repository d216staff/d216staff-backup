import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Crown, Search, Plus, Edit, Trash2, Shield } from "lucide-react";
import { format } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function AdminSubscriptions() {
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [editingSubscription, setEditingSubscription] = useState(null);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: () => base44.auth.me(),
  });

  const { data: subscriptions, isLoading } = useQuery({
    queryKey: ['all-subscriptions'],
    queryFn: () => base44.entities.Subscription.list("-created_date"),
    initialData: [],
  });

  const createSubscriptionMutation = useMutation({
    mutationFn: (data) => base44.entities.Subscription.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-subscriptions'] });
      setShowCreateDialog(false);
      toast.success('Subscription created successfully');
    },
  });

  const updateSubscriptionMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Subscription.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-subscriptions'] });
      setEditingSubscription(null);
      toast.success('Subscription updated successfully');
    },
  });

  const deleteSubscriptionMutation = useMutation({
    mutationFn: (id) => base44.entities.Subscription.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-subscriptions'] });
      toast.success('Subscription deleted successfully');
    },
  });

  if (user?.role !== 'admin') {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/50 p-8 text-center">
          <Shield className="w-16 h-16 text-[#727CFF] mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-white mb-2">Access Denied</h1>
          <p className="text-[#727CFF]">Only admins can access subscription management.</p>
        </Card>
      </div>
    );
  }

  const filteredSubscriptions = subscriptions.filter(sub => {
    const matchesSearch = sub.user_email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = filterStatus === "all" || sub.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const membershipPrices = {
    online: { monthly: 19.99, yearly: 199 },
    tdh: { monthly: 64.99, yearly: 649 },
    marquee: { monthly: 140, yearly: 1499 },
    business: { monthly: 299, yearly: 2999 },
  };

  return (
    <div className="py-6 px-4 pb-24">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2 flex items-center gap-3">
            <Crown className="w-8 h-8 text-[#3210FC]" />
            Subscription Management
          </h1>
          <p className="text-[#727CFF]">Manage all member subscriptions</p>
        </div>

        {/* Actions Bar */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-[#727CFF]" />
            <Input
              placeholder="Search by email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-[#3210FC]/20 border-[#3210FC]/50 text-white placeholder:text-[#727CFF]"
            />
          </div>
          
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-full sm:w-40 bg-[#3210FC]/20 border-[#3210FC]/50 text-white">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
              <SelectItem value="expired">Expired</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
            </SelectContent>
          </Select>

          <Button
            onClick={() => setShowCreateDialog(true)}
            className="bg-[#3210FC] hover:bg-[#3210FC]/90 text-white"
          >
            <Plus className="w-4 h-4 mr-2" />
            New Subscription
          </Button>
        </div>

        {/* Subscriptions List */}
        <div className="space-y-3">
          <AnimatePresence>
            {filteredSubscriptions.map((subscription, index) => (
              <motion.div
                key={subscription.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ delay: index * 0.05 }}
              >
                <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/50 p-4">
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex-1">
                      <h3 className="text-white font-semibold">{subscription.user_email}</h3>
                      <p className="text-[#727CFF] text-sm capitalize">{subscription.membership_tier} • {subscription.billing_cycle}</p>
                    </div>
                    <Badge className={
                      subscription.status === 'active' ? 'bg-green-600' :
                      subscription.status === 'cancelled' ? 'bg-red-600' :
                      subscription.status === 'expired' ? 'bg-gray-600' :
                      'bg-yellow-600'
                    }>
                      {subscription.status}
                    </Badge>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-2 text-sm mb-3">
                    <div>
                      <span className="text-[#727CFF]">Amount:</span>
                      <span className="text-white ml-2">${subscription.amount}</span>
                    </div>
                    <div>
                      <span className="text-[#727CFF]">Started:</span>
                      <span className="text-white ml-2">{format(new Date(subscription.start_date || subscription.created_date), "MMM d, yyyy")}</span>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1 border-[#3210FC]/50 text-[#727CFF] hover:bg-[#3210FC]/10"
                      onClick={() => setEditingSubscription(subscription)}
                    >
                      <Edit className="w-3 h-3 mr-1" />
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="border-red-700 text-red-400 hover:bg-red-900/30"
                      onClick={() => {
                        if (confirm('Delete this subscription?')) {
                          deleteSubscriptionMutation.mutate(subscription.id);
                        }
                      }}
                    >
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {filteredSubscriptions.length === 0 && !isLoading && (
          <div className="text-center py-20">
            <Crown className="w-16 h-16 text-[#727CFF] mx-auto mb-4" />
            <p className="text-[#FEFEFE]">No subscriptions found</p>
          </div>
        )}

        {/* Create/Edit Dialog */}
        {(showCreateDialog || editingSubscription) && (
          <Dialog open={true} onOpenChange={() => {
            setShowCreateDialog(false);
            setEditingSubscription(null);
          }}>
            <DialogContent className="bg-[#20124D] border-[#3210FC]/50">
              <DialogHeader>
                <DialogTitle className="text-white">
                  {editingSubscription ? 'Edit Subscription' : 'Create Subscription'}
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm text-[#727CFF] mb-2">User Email</label>
                  <Input
                    defaultValue={editingSubscription?.user_email || ''}
                    className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white"
                    id="user_email"
                  />
                </div>
                <div>
                  <label className="block text-sm text-[#727CFF] mb-2">Membership Tier</label>
                  <Select defaultValue={editingSubscription?.membership_tier || 'online'} onValueChange={(val) => {
                    document.getElementById('membership_tier_hidden').value = val;
                  }}>
                    <SelectTrigger className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="online">Online</SelectItem>
                      <SelectItem value="tdh">TDH</SelectItem>
                      <SelectItem value="marquee">Marquee</SelectItem>
                      <SelectItem value="business">Business</SelectItem>
                    </SelectContent>
                  </Select>
                  <input type="hidden" id="membership_tier_hidden" defaultValue={editingSubscription?.membership_tier || 'online'} />
                </div>
                <div>
                  <label className="block text-sm text-[#727CFF] mb-2">Billing Cycle</label>
                  <Select defaultValue={editingSubscription?.billing_cycle || 'monthly'} onValueChange={(val) => {
                    document.getElementById('billing_cycle_hidden').value = val;
                  }}>
                    <SelectTrigger className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="monthly">Monthly</SelectItem>
                      <SelectItem value="yearly">Yearly</SelectItem>
                    </SelectContent>
                  </Select>
                  <input type="hidden" id="billing_cycle_hidden" defaultValue={editingSubscription?.billing_cycle || 'monthly'} />
                </div>
                <div>
                  <label className="block text-sm text-[#727CFF] mb-2">Status</label>
                  <Select defaultValue={editingSubscription?.status || 'active'} onValueChange={(val) => {
                    document.getElementById('status_hidden').value = val;
                  }}>
                    <SelectTrigger className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="cancelled">Cancelled</SelectItem>
                      <SelectItem value="expired">Expired</SelectItem>
                      <SelectItem value="pending">Pending</SelectItem>
                    </SelectContent>
                  </Select>
                  <input type="hidden" id="status_hidden" defaultValue={editingSubscription?.status || 'active'} />
                </div>
                <Button
                  onClick={() => {
                    const email = document.getElementById('user_email').value;
                    const tier = document.getElementById('membership_tier_hidden').value;
                    const cycle = document.getElementById('billing_cycle_hidden').value;
                    const status = document.getElementById('status_hidden').value;
                    const amount = membershipPrices[tier][cycle === 'monthly' ? 'monthly' : 'yearly'];

                    const data = {
                      user_email: email,
                      membership_tier: tier,
                      billing_cycle: cycle,
                      amount,
                      status,
                      start_date: new Date().toISOString().split('T')[0],
                      auto_renew: true
                    };

                    if (editingSubscription) {
                      updateSubscriptionMutation.mutate({ id: editingSubscription.id, data });
                    } else {
                      createSubscriptionMutation.mutate(data);
                    }
                  }}
                  className="w-full bg-[#3210FC] hover:bg-[#3210FC]/90 text-white"
                >
                  {editingSubscription ? 'Update' : 'Create'} Subscription
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>
    </div>
  );
}