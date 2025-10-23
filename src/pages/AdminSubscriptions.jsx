import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Crown, Plus, Edit, Trash2, Shield, Search } from "lucide-react";
import { format } from "date-fns";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function AdminSubscriptions() {
  const [showForm, setShowForm] = useState(false);
  const [editingSubscription, setEditingSubscription] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: () => base44.auth.me(),
  });

  const { data: subscriptions, isLoading } = useQuery({
    queryKey: ['all-subscriptions'],
    queryFn: () => base44.entities.Subscription.list('-created_date'),
    initialData: [],
  });

  const createSubscriptionMutation = useMutation({
    mutationFn: (data) => base44.entities.Subscription.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-subscriptions'] });
      setShowForm(false);
      setEditingSubscription(null);
      toast.success('Subscription created!');
    },
  });

  const updateSubscriptionMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Subscription.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-subscriptions'] });
      setShowForm(false);
      setEditingSubscription(null);
      toast.success('Subscription updated!');
    },
  });

  const deleteSubscriptionMutation = useMutation({
    mutationFn: (id) => base44.entities.Subscription.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-subscriptions'] });
      toast.success('Subscription deleted!');
    },
  });

  if (user?.role !== 'admin') {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/50 p-8 text-center">
          <Shield className="w-16 h-16 text-[#727CFF] mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-white mb-2">Access Denied</h1>
          <p className="text-[#727CFF] mb-6">Only admins can manage subscriptions.</p>
          <Button onClick={() => navigate(createPageUrl("Home"))} className="bg-[#3210FC] hover:bg-[#3210FC]/90 text-white">
            Go Home
          </Button>
        </Card>
      </div>
    );
  }

  const filteredSubscriptions = subscriptions.filter(sub =>
    sub.user_email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const SubscriptionFormDialog = () => {
    const [formData, setFormData] = useState({
      user_email: editingSubscription?.user_email || '',
      membership_tier: editingSubscription?.membership_tier || 'online',
      status: editingSubscription?.status || 'active',
      billing_cycle: editingSubscription?.billing_cycle || 'monthly',
      amount: editingSubscription?.amount || 19.99,
      start_date: editingSubscription?.start_date || new Date().toISOString().split('T')[0],
      end_date: editingSubscription?.end_date || new Date(Date.now() + 30*24*60*60*1000).toISOString().split('T')[0],
      auto_renew: editingSubscription?.auto_renew ?? true
    });

    const handleSubmit = (e) => {
      e.preventDefault();
      const subData = {
        ...formData,
        amount: parseFloat(formData.amount)
      };

      if (editingSubscription) {
        updateSubscriptionMutation.mutate({ id: editingSubscription.id, data: subData });
      } else {
        createSubscriptionMutation.mutate(subData);
      }
    };

    return (
      <Dialog open={showForm} onOpenChange={(open) => {
        setShowForm(open);
        if (!open) setEditingSubscription(null);
      }}>
        <DialogContent className="bg-[#20124D] border-[#3210FC]/50 max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-white text-2xl">
              {editingSubscription ? 'Edit Subscription' : 'Create Subscription'}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm text-[#727CFF] mb-2">User Email *</label>
              <Input
                type="email"
                value={formData.user_email}
                onChange={(e) => setFormData({...formData, user_email: e.target.value})}
                className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white"
                required
                disabled={!!editingSubscription}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-[#727CFF] mb-2">Membership Tier *</label>
                <Select value={formData.membership_tier} onValueChange={(val) => setFormData({...formData, membership_tier: val})}>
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
              </div>

              <div>
                <label className="block text-sm text-[#727CFF] mb-2">Status *</label>
                <Select value={formData.status} onValueChange={(val) => setFormData({...formData, status: val})}>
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
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-[#727CFF] mb-2">Billing Cycle *</label>
                <Select value={formData.billing_cycle} onValueChange={(val) => setFormData({...formData, billing_cycle: val})}>
                  <SelectTrigger className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="yearly">Yearly</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="block text-sm text-[#727CFF] mb-2">Amount ($) *</label>
                <Input
                  type="number"
                  step="0.01"
                  value={formData.amount}
                  onChange={(e) => setFormData({...formData, amount: e.target.value})}
                  className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-[#727CFF] mb-2">Start Date *</label>
                <Input
                  type="date"
                  value={formData.start_date}
                  onChange={(e) => setFormData({...formData, start_date: e.target.value})}
                  className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white"
                  required
                />
              </div>

              <div>
                <label className="block text-sm text-[#727CFF] mb-2">End Date</label>
                <Input
                  type="date"
                  value={formData.end_date}
                  onChange={(e) => setFormData({...formData, end_date: e.target.value})}
                  className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="auto_renew"
                checked={formData.auto_renew}
                onChange={(e) => setFormData({...formData, auto_renew: e.target.checked})}
                className="w-4 h-4"
              />
              <label htmlFor="auto_renew" className="text-sm text-[#FEFEFE]">Auto-renew subscription</label>
            </div>

            <div className="flex gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setShowForm(false);
                  setEditingSubscription(null);
                }}
                className="flex-1 border-[#3210FC]/50 text-[#727CFF]"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createSubscriptionMutation.isPending || updateSubscriptionMutation.isPending}
                className="flex-1 bg-[#3210FC] hover:bg-[#3210FC]/90 text-white"
              >
                {editingSubscription ? 'Update' : 'Create'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    );
  };

  return (
    <div className="py-6 px-4 pb-24">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-start mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2 flex items-center gap-3">
              <Crown className="w-8 h-8 text-[#3210FC]" />
              Manage Subscriptions
            </h1>
            <p className="text-[#727CFF]">Manage all member subscriptions</p>
          </div>
          <Button
            onClick={() => {
              setEditingSubscription(null);
              setShowForm(true);
            }}
            className="bg-[#3210FC] hover:bg-[#3210FC]/90 text-white"
          >
            <Plus className="w-4 h-4 mr-2" />
            Create Subscription
          </Button>
        </div>

        {/* Search */}
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-[#727CFF]" />
            <Input
              placeholder="Search by email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-[#3210FC]/20 border-[#3210FC]/50 text-white placeholder:text-[#727CFF]"
            />
          </div>
        </div>

        {/* Subscriptions Grid */}
        <div className="grid gap-4">
          {filteredSubscriptions.map((subscription, index) => (
            <motion.div
              key={subscription.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
            >
              <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/50 p-4">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h3 className="text-white font-semibold text-lg mb-1">{subscription.user_email}</h3>
                    <p className="text-[#727CFF] text-sm capitalize">{subscription.membership_tier} • {subscription.billing_cycle}</p>
                  </div>
                  <div className="flex gap-2">
                    <Badge className={subscription.status === 'active' ? 'bg-green-600' : 'bg-gray-600'}>
                      {subscription.status}
                    </Badge>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4 text-sm">
                  <div>
                    <span className="text-[#727CFF]">Amount:</span>
                    <span className="text-white font-medium ml-2">${subscription.amount}/{subscription.billing_cycle === 'monthly' ? 'mo' : 'yr'}</span>
                  </div>
                  <div>
                    <span className="text-[#727CFF]">Started:</span>
                    <span className="text-white ml-2">{format(new Date(subscription.start_date), "MMM d, yyyy")}</span>
                  </div>
                  {subscription.end_date && (
                    <div>
                      <span className="text-[#727CFF]">Expires:</span>
                      <span className="text-white ml-2">{format(new Date(subscription.end_date), "MMM d, yyyy")}</span>
                    </div>
                  )}
                  <div>
                    <span className="text-[#727CFF]">Auto-renew:</span>
                    <span className="text-white ml-2">{subscription.auto_renew ? 'Yes' : 'No'}</span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setEditingSubscription(subscription);
                      setShowForm(true);
                    }}
                    className="border-[#3210FC]/50 text-[#727CFF] hover:bg-[#3210FC]/10"
                  >
                    <Edit className="w-4 h-4 mr-1" />
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      if (confirm('Delete this subscription?')) {
                        deleteSubscriptionMutation.mutate(subscription.id);
                      }
                    }}
                    className="border-red-700 text-red-400 hover:bg-red-900/30"
                  >
                    <Trash2 className="w-4 h-4 mr-1" />
                    Delete
                  </Button>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>

        {filteredSubscriptions.length === 0 && !isLoading && (
          <div className="text-center py-20">
            <Crown className="w-16 h-16 text-[#727CFF] mx-auto mb-4" />
            <p className="text-[#FEFEFE] text-xl">No subscriptions found</p>
          </div>
        )}

        {showForm && <SubscriptionFormDialog />}
      </div>
    </div>
  );
}