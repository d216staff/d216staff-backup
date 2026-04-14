import React, { useState } from "react";
import { supabase } from "@/api/supabaseClient";
import { useAuth } from "@/lib/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  ArrowLeft, Calendar, CheckCircle, Clock, CreditCard,
  Gift, Loader2, Mail, MapPin, Phone, ShoppingCart,
  Star, Ticket, User, UserPlus, Users, Shield
} from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";
import { motion } from "framer-motion";
import { hasRole, getRoleLabel, getRoleBadgeColor } from "@/lib/roles";

const TIER_COLORS = {
  online: "bg-green-500",
  tdh: "bg-blue-500",
  marquee: "bg-purple-500",
  business: "bg-orange-500",
};

const TIER_LABELS = {
  online: "Online",
  tdh: "The District House",
  marquee: "Marquee",
  business: "Business",
};

const GUEST_LIMITS = { online: 0, tdh: 6, marquee: 8, business: 12 };

export default function MemberProfile() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const memberId = searchParams.get("id");
  const [activeTab, setActiveTab] = useState("activity");

  // ── Core member data ──
  const { data: member, isLoading } = useQuery({
    queryKey: ["member-profile", memberId],
    queryFn: async () => {
      const { data, error } = await supabase.from("members").select("*").eq("id", memberId).single();
      if (error) throw error;
      return data;
    },
    enabled: !!memberId && !!user,
  });

  const email = member?.created_by || member?.email;

  // ── All activity queries (parallel, keyed to email) ──
  const { data: checkIns = [] } = useQuery({
    queryKey: ["member-checkins", email],
    queryFn: async () => {
      const { data } = await supabase
        .from("event_check_ins")
        .select("*")
        .eq("user_email", email)
        .order("check_in_time", { ascending: false })
        .limit(100);
      return data || [];
    },
    enabled: !!email,
  });

  const { data: rsvps = [] } = useQuery({
    queryKey: ["member-rsvps", email],
    queryFn: async () => {
      const { data } = await supabase
        .from("rsvps")
        .select("*")
        .eq("user_email", email)
        .order("created_date", { ascending: false })
        .limit(100);
      return data || [];
    },
    enabled: !!email,
  });

  const { data: orders = [] } = useQuery({
    queryKey: ["member-orders", email],
    queryFn: async () => {
      const { data } = await supabase
        .from("orders")
        .select("*")
        .eq("user_email", email)
        .order("created_date", { ascending: false })
        .limit(50);
      return data || [];
    },
    enabled: !!email,
  });

  const { data: guestEntries = [] } = useQuery({
    queryKey: ["member-guests", email],
    queryFn: async () => {
      const { data } = await supabase
        .from("guest_entries")
        .select("*")
        .eq("member_email", email)
        .order("check_in_time", { ascending: false })
        .limit(100);
      return data || [];
    },
    enabled: !!email,
  });

  const { data: comps = [] } = useQuery({
    queryKey: ["member-comps", email],
    queryFn: async () => {
      const { data } = await supabase
        .from("comps")
        .select("*")
        .eq("email", email)
        .order("created_date", { ascending: false })
        .limit(50);
      return data || [];
    },
    enabled: !!email,
  });

  const { data: subscriptions = [] } = useQuery({
    queryKey: ["member-subscriptions", email],
    queryFn: async () => {
      const { data } = await supabase
        .from("subscriptions")
        .select("*")
        .eq("user_email", email)
        .order("created_date", { ascending: false })
        .limit(20);
      return data || [];
    },
    enabled: !!email,
  });

  const { data: volunteerHistory = [] } = useQuery({
    queryKey: ["member-volunteer", email],
    queryFn: async () => {
      const { data } = await supabase
        .from("volunteers")
        .select("*")
        .eq("email", email)
        .order("created_date", { ascending: false })
        .limit(50);
      return data || [];
    },
    enabled: !!email,
  });

  // ── Lookup event titles for IDs we have ──
  const allEventIds = [...new Set([
    ...checkIns.map(c => c.event_id),
    ...rsvps.map(r => r.event_id),
    ...guestEntries.map(g => g.event_id),
    ...comps.map(c => c.event_id),
    ...volunteerHistory.map(v => v.event_id),
  ].filter(Boolean))];

  const { data: events = [] } = useQuery({
    queryKey: ["member-events", allEventIds.sort().join(",")],
    queryFn: async () => {
      if (!allEventIds.length) return [];
      const { data } = await supabase
        .from("events")
        .select("id, title, date, location")
        .in("id", allEventIds);
      return data || [];
    },
    enabled: allEventIds.length > 0,
  });

  const eventMap = Object.fromEntries(events.map(e => [e.id, e]));
  const getEventName = (id) => eventMap[id]?.title || id?.substring(0, 8) || "Unknown";
  const getEventDate = (id) => eventMap[id]?.date;

  // ── Build unified activity timeline ──
  const timeline = [
    ...checkIns.map(c => ({
      type: "checkin", date: c.check_in_time, icon: CheckCircle, color: "text-green-400",
      title: "Checked in", detail: getEventName(c.event_id),
      meta: c.check_in_method ? `via ${c.check_in_method}` : null,
    })),
    ...rsvps.map(r => ({
      type: "rsvp", date: r.rsvp_date || r.created_date, icon: Calendar, color: "text-blue-400",
      title: `RSVP'd ${r.status || "going"}`, detail: getEventName(r.event_id),
      meta: r.guest_count ? `+${r.guest_count} guests` : null,
    })),
    ...orders.map(o => ({
      type: "order", date: o.created_date, icon: ShoppingCart, color: "text-amber-400",
      title: `Order #${o.order_number || "—"}`, detail: `$${(o.total || 0).toFixed(2)}`,
      meta: o.status,
    })),
    ...guestEntries.map(g => ({
      type: "guest", date: g.check_in_time || g.created_date, icon: UserPlus, color: "text-purple-400",
      title: "Guest check-in", detail: g.guest_name,
      meta: getEventName(g.event_id),
    })),
    ...comps.map(c => ({
      type: "comp", date: c.check_in_time || c.created_date, icon: Ticket, color: "text-pink-400",
      title: `Comp (${c.role || "VIP"})`, detail: getEventName(c.event_id),
      meta: c.status,
    })),
    ...subscriptions.map(s => ({
      type: "subscription", date: s.start_date || s.created_date, icon: CreditCard, color: "text-cyan-400",
      title: `Subscription: ${s.membership_tier}`, detail: `$${(s.amount || 0).toFixed(2)}/${s.billing_cycle || "month"}`,
      meta: s.status,
    })),
    ...volunteerHistory.map(v => ({
      type: "volunteer", date: v.created_date, icon: Star, color: "text-yellow-400",
      title: "Volunteered", detail: v.role || "General",
      meta: getEventName(v.event_id),
    })),
  ].sort((a, b) => new Date(b.date) - new Date(a.date));

  // ── Stats ──
  const totalEventsAttended = checkIns.length;
  const totalRSVPs = rsvps.length;
  const totalSpent = orders.reduce((s, o) => s + (o.total || 0), 0);
  const totalGuestsBrought = guestEntries.length;
  const guestLimit = GUEST_LIMITS[member?.membership_tier] || 0;
  const guestsUsed = member?.guests_used_this_year || 0;

  if (!memberId) {
    return (
      <div className="min-h-screen pt-20 p-6 flex items-center justify-center">
        <p className="text-white/60">No member selected</p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-[#727CFF] animate-spin" />
      </div>
    );
  }

  if (!member) {
    return (
      <div className="min-h-screen pt-20 p-6 flex items-center justify-center">
        <p className="text-white/60">Member not found</p>
      </div>
    );
  }

  const initials = (member.full_name || member.name || "?")
    .split(" ").map(n => n[0]).join("").substring(0, 2).toUpperCase();
  const activeSub = subscriptions.find(s => s.status === "active");

  return (
    <div className="min-h-screen pt-20 p-4 md:p-6">
      <div className="max-w-5xl mx-auto">
        {/* Back */}
        <Button
          variant="ghost"
          onClick={() => navigate(-1)}
          className="text-[#727CFF] hover:text-white mb-4 -ml-2"
        >
          <ArrowLeft className="w-4 h-4 mr-2" /> Back
        </Button>

        {/* Profile Header Card */}
        <Card className="bg-gradient-to-br from-white/[0.06] to-transparent border-white/[0.08] p-6 mb-6">
          <div className="flex flex-col sm:flex-row items-start gap-5">
            {/* Avatar */}
            <div className={`w-20 h-20 rounded-2xl ${TIER_COLORS[member.membership_tier] || "bg-gray-600"} flex items-center justify-center text-white font-bold text-2xl shrink-0`}>
              {member.avatar_url || member.profile_photo_url ? (
                <img src={member.avatar_url || member.profile_photo_url} alt="" className="w-full h-full rounded-2xl object-cover" />
              ) : initials}
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 flex-wrap mb-1">
                <h1 className="d216-heading text-2xl font-bold text-white">
                  {member.full_name || member.name || email}
                </h1>
                <Badge className={`${TIER_COLORS[member.membership_tier]} text-white text-xs`}>
                  {TIER_LABELS[member.membership_tier] || "Unknown"}
                </Badge>
                {member.role && member.role !== "member" && (
                  <Badge className={`bg-gradient-to-r ${getRoleBadgeColor(member.role)} text-white text-xs`}>
                    <Shield className="w-3 h-3 mr-1" />
                    {getRoleLabel(member.role)}
                  </Badge>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-white/50">
                {email && (
                  <span className="flex items-center gap-1">
                    <Mail className="w-3.5 h-3.5 text-[#727CFF]" /> {email}
                  </span>
                )}
                {member.phone && (
                  <span className="flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-[#727CFF]" /> {member.phone}
                  </span>
                )}
                {member.joined_date && (
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-[#727CFF]" /> Joined {format(new Date(member.joined_date), "MMM yyyy")}
                  </span>
                )}
              </div>

              {member.bio && (
                <p className="text-white/40 text-sm mt-2 line-clamp-2">{member.bio}</p>
              )}

              {member.interests?.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {member.interests.map((tag, i) => (
                    <span key={i} className="px-2 py-0.5 rounded-full bg-[#3210FC]/20 text-[#727CFF] text-xs">
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </Card>

        {/* Stats Row */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
          {[
            { label: "Events Attended", value: totalEventsAttended, icon: CheckCircle, color: "text-green-400" },
            { label: "RSVPs", value: totalRSVPs, icon: Calendar, color: "text-blue-400" },
            { label: "Total Spent", value: `$${totalSpent.toFixed(0)}`, icon: ShoppingCart, color: "text-amber-400" },
            { label: "Guests Brought", value: totalGuestsBrought, icon: UserPlus, color: "text-purple-400" },
            { label: "Guest Passes", value: `${guestsUsed}/${guestLimit}`, icon: Gift, color: "text-pink-400" },
          ].map((stat, i) => (
            <Card key={i} className="bg-white/[0.04] border-white/[0.08] p-3 text-center">
              <stat.icon className={`w-5 h-5 ${stat.color} mx-auto mb-1`} />
              <div className="text-white font-bold text-lg">{stat.value}</div>
              <div className="text-white/40 text-xs">{stat.label}</div>
            </Card>
          ))}
        </div>

        {/* Subscription Card */}
        {activeSub && (
          <Card className="bg-gradient-to-r from-[#3210FC]/20 to-purple-500/10 border-[#3210FC]/30 p-4 mb-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <CreditCard className="w-5 h-5 text-[#727CFF]" />
                <div>
                  <p className="text-white font-semibold text-sm">
                    Active Subscription: {TIER_LABELS[activeSub.membership_tier] || activeSub.membership_tier}
                  </p>
                  <p className="text-white/40 text-xs">
                    ${(activeSub.amount || 0).toFixed(2)}/{activeSub.billing_cycle || "month"}
                    {activeSub.start_date && ` · Since ${format(new Date(activeSub.start_date), "MMM d, yyyy")}`}
                    {activeSub.end_date && ` · Renews ${format(new Date(activeSub.end_date), "MMM d, yyyy")}`}
                  </p>
                </div>
              </div>
              <Badge className="bg-green-500/20 text-green-400 border-0">Active</Badge>
            </div>
          </Card>
        )}

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="bg-white/[0.04] border border-white/[0.08] mb-4">
            <TabsTrigger value="activity" className="data-[state=active]:bg-[#3210FC] data-[state=active]:text-white text-white/50">
              All Activity ({timeline.length})
            </TabsTrigger>
            <TabsTrigger value="events" className="data-[state=active]:bg-[#3210FC] data-[state=active]:text-white text-white/50">
              Events ({checkIns.length})
            </TabsTrigger>
            <TabsTrigger value="orders" className="data-[state=active]:bg-[#3210FC] data-[state=active]:text-white text-white/50">
              Orders ({orders.length})
            </TabsTrigger>
            <TabsTrigger value="subscriptions" className="data-[state=active]:bg-[#3210FC] data-[state=active]:text-white text-white/50">
              Subscriptions ({subscriptions.length})
            </TabsTrigger>
          </TabsList>

          {/* All Activity Timeline */}
          <TabsContent value="activity">
            {timeline.length === 0 ? (
              <Card className="bg-white/[0.04] border-white/[0.08] p-12 text-center">
                <Clock className="w-12 h-12 text-[#727CFF]/30 mx-auto mb-3" />
                <p className="text-white/50">No activity recorded yet</p>
              </Card>
            ) : (
              <div className="space-y-1">
                {timeline.map((item, i) => {
                  const Icon = item.icon;
                  return (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.02 }}
                    >
                      <Card className="bg-white/[0.03] border-white/[0.06] hover:border-white/[0.12] transition-all p-3 flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-lg bg-white/[0.06] flex items-center justify-center shrink-0`}>
                          <Icon className={`w-4 h-4 ${item.color}`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-white text-sm font-medium">{item.title}</span>
                            {item.meta && (
                              <span className="text-white/30 text-xs">{item.meta}</span>
                            )}
                          </div>
                          <p className="text-white/50 text-xs truncate">{item.detail}</p>
                        </div>
                        <div className="text-white/30 text-xs shrink-0 text-right">
                          {item.date ? (
                            <>
                              <div>{format(new Date(item.date), "MMM d, yyyy")}</div>
                              <div>{formatDistanceToNow(new Date(item.date), { addSuffix: true })}</div>
                            </>
                          ) : "—"}
                        </div>
                      </Card>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </TabsContent>

          {/* Events Tab */}
          <TabsContent value="events">
            {checkIns.length === 0 ? (
              <Card className="bg-white/[0.04] border-white/[0.08] p-12 text-center">
                <Calendar className="w-12 h-12 text-[#727CFF]/30 mx-auto mb-3" />
                <p className="text-white/50">No event attendance yet</p>
              </Card>
            ) : (
              <div className="space-y-2">
                {checkIns.map((ci, i) => {
                  const ev = eventMap[ci.event_id];
                  const hadRSVP = rsvps.some(r => r.event_id === ci.event_id);
                  const guests = guestEntries.filter(g => g.event_id === ci.event_id);
                  return (
                    <Card key={i} className="bg-white/[0.04] border-white/[0.08] p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h4 className="text-white font-semibold text-sm">{getEventName(ci.event_id)}</h4>
                          <div className="flex items-center gap-3 mt-1 text-xs text-white/40">
                            {ci.check_in_time && (
                              <span className="flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {format(new Date(ci.check_in_time), "MMM d, yyyy h:mm a")}
                              </span>
                            )}
                            {ci.check_in_method && (
                              <span className="text-[#727CFF]">{ci.check_in_method}</span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {hadRSVP && <Badge className="bg-blue-500/20 text-blue-400 border-0 text-xs">RSVP'd</Badge>}
                          <Badge className="bg-green-500/20 text-green-400 border-0 text-xs">Attended</Badge>
                        </div>
                      </div>
                      {guests.length > 0 && (
                        <div className="mt-2 pt-2 border-t border-white/[0.06]">
                          <p className="text-white/40 text-xs mb-1">Guests ({guests.length}):</p>
                          <div className="flex flex-wrap gap-1">
                            {guests.map((g, gi) => (
                              <Badge key={gi} className="bg-purple-500/20 text-purple-300 border-0 text-xs">
                                {g.guest_name}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>

          {/* Orders Tab */}
          <TabsContent value="orders">
            {orders.length === 0 ? (
              <Card className="bg-white/[0.04] border-white/[0.08] p-12 text-center">
                <ShoppingCart className="w-12 h-12 text-[#727CFF]/30 mx-auto mb-3" />
                <p className="text-white/50">No orders yet</p>
              </Card>
            ) : (
              <div className="space-y-2">
                {orders.map((order, i) => (
                  <Card key={i} className="bg-white/[0.04] border-white/[0.08] p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-white font-semibold text-sm">
                          Order #{order.order_number || "—"}
                        </h4>
                        <p className="text-white/40 text-xs mt-0.5">
                          {order.created_date && format(new Date(order.created_date), "MMM d, yyyy h:mm a")}
                          {order.payment_method && ` · ${order.payment_method}`}
                        </p>
                        {order.items && Array.isArray(order.items) && (
                          <div className="flex flex-wrap gap-1 mt-1.5">
                            {order.items.map((item, ii) => (
                              <span key={ii} className="text-white/50 text-xs">
                                {item.name || item.title}{item.quantity > 1 ? ` ×${item.quantity}` : ""}
                                {ii < order.items.length - 1 ? "," : ""}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-white font-bold">${(order.total || 0).toFixed(2)}</div>
                        <Badge className={`text-xs border-0 ${
                          order.status === "completed" ? "bg-green-500/20 text-green-400" :
                          order.status === "refunded" ? "bg-red-500/20 text-red-400" :
                          "bg-yellow-500/20 text-yellow-400"
                        }`}>
                          {order.status || "pending"}
                        </Badge>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Subscriptions Tab */}
          <TabsContent value="subscriptions">
            {subscriptions.length === 0 ? (
              <Card className="bg-white/[0.04] border-white/[0.08] p-12 text-center">
                <CreditCard className="w-12 h-12 text-[#727CFF]/30 mx-auto mb-3" />
                <p className="text-white/50">No subscription history</p>
              </Card>
            ) : (
              <div className="space-y-2">
                {subscriptions.map((sub, i) => (
                  <Card key={i} className="bg-white/[0.04] border-white/[0.08] p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-white font-semibold text-sm">
                          {TIER_LABELS[sub.membership_tier] || sub.membership_tier} Membership
                        </h4>
                        <p className="text-white/40 text-xs mt-0.5">
                          ${(sub.amount || 0).toFixed(2)}/{sub.billing_cycle || "month"}
                          {sub.start_date && ` · Started ${format(new Date(sub.start_date), "MMM d, yyyy")}`}
                        </p>
                        {sub.end_date && (
                          <p className="text-white/30 text-xs">
                            {sub.status === "active" ? "Renews" : "Ended"}: {format(new Date(sub.end_date), "MMM d, yyyy")}
                          </p>
                        )}
                      </div>
                      <Badge className={`text-xs border-0 ${
                        sub.status === "active" ? "bg-green-500/20 text-green-400" :
                        sub.status === "cancelled" ? "bg-red-500/20 text-red-400" :
                        sub.status === "expired" ? "bg-gray-500/20 text-gray-400" :
                        "bg-yellow-500/20 text-yellow-400"
                      }`}>
                        {sub.status || "pending"}
                      </Badge>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>

        {/* Notes */}
        {member.notes && (
          <Card className="bg-white/[0.04] border-white/[0.08] p-4 mt-6">
            <h3 className="text-[#727CFF] text-xs font-semibold uppercase tracking-wider mb-2">Staff Notes</h3>
            <p className="text-white/60 text-sm whitespace-pre-wrap">{member.notes}</p>
          </Card>
        )}
      </div>
    </div>
  );
}
