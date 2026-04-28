import React, { useMemo, useState, useEffect } from "react";
import { supabase } from "@/api/supabaseClient";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/AuthContext";
import { useCheckInSuccess } from "@/components/shared/CheckInSuccessBanner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Search, CheckCircle2, UserPlus, Ticket, Crown, Mail, Phone,
  Star, Users, Undo2, ShieldCheck, ExternalLink
} from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { hasRole } from "@/lib/roles";
import { GUEST_LIMITS } from "@/lib/membership";

/**
 * EventStaffPanel
 * Single unified staff console embedded in EventDetail. Provides:
 *  • Name/email search across members + RSVPs + Eventbrite/Humanitix orders
 *  • One-click check-in (writes to event_check_ins for this event → analytics)
 *  • Per-result detail card (membership tier, RSVP status, ticket type)
 *  • Recent check-ins for this event
 * Renders nothing for non-staff users.
 */
export default function EventStaffPanel({ event }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { showCheckInSuccess } = useCheckInSuccess();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [guestPromptOpen, setGuestPromptOpen] = useState(false);
  const [guestPromptMember, setGuestPromptMember] = useState(null);
  const [guestNameDraft, setGuestNameDraft] = useState("");

  // Only staff (volunteer+) can use this panel
  const canUse = user && hasRole(user, "volunteer");

  // Fire-and-forget confirmation email; never blocks the UI
  const sendCheckInEmail = (subject) => {
    if (!subject?.email) return;
    supabase.functions
      .invoke("send-email", {
        body: {
          to: subject.email,
          subject: `You're checked in: ${event.title}`,
          html: `
            <div style="font-family:system-ui,sans-serif;background:#0f0a2e;color:#fff;padding:24px;border-radius:12px;max-width:520px">
              <h2 style="margin:0 0 12px;color:#727CFF">You're in! 🎉</h2>
              <p>Hi ${subject.name || "there"},</p>
              <p>You've just been checked in at <b>${event.title}</b>.</p>
              <p style="color:#aaa;font-size:13px">
                ${event.location || ""}<br/>
                ${event.date ? new Date(event.date).toLocaleString() : ""}
              </p>
              <p style="color:#aaa;font-size:12px;margin-top:24px">— District 216</p>
            </div>
          `,
        },
      })
      .catch(() => { /* swallow — email is best-effort */ });
  };

  // Pull members, RSVPs, and ticket records once; filter client-side for speed
  const { data: members = [] } = useQuery({
    queryKey: ["event-staff-panel-members"],
    queryFn: async () => {
      const { data } = await supabase.from("members").select(
        "id, name, full_name, email, created_by, membership_tier, role, guests_used"
      );
      return data || [];
    },
    enabled: canUse,
    staleTime: 1000 * 30,
  });

  const { data: rsvps = [] } = useQuery({
    queryKey: ["event-staff-panel-rsvps", event.id],
    queryFn: async () => {
      const { data } = await supabase.from("rsvps")
        .select("id, user_email, user_name, status, source, guest_count, check_in_code")
        .eq("event_id", event.id);
      return data || [];
    },
    enabled: canUse,
  });

  // Eventbrite/Humanitix attendees are stored in `rsvps` with source set
  // by the sync functions — surface those as "ticket holders"
  const ticketOrders = useMemo(
    () => rsvps.filter((r) => r.source === "eventbrite" || r.source === "humanitix"),
    [rsvps]
  );

  const { data: checkIns = [] } = useQuery({
    queryKey: ["event-staff-panel-checkins", event.id],
    queryFn: async () => {
      const { data } = await supabase.from("event_check_ins")
        .select("*")
        .eq("event_id", event.id)
        .order("check_in_time", { ascending: false })
        .limit(100);
      return data || [];
    },
    enabled: canUse,
    refetchInterval: 5000,
  });

  // Realtime: instantly reflect webhook-driven RSVP and check-in changes
  // so staff never need to manually press "sync".
  useEffect(() => {
    if (!canUse || !event?.id) return;
    const channel = supabase
      .channel(`event-staff-${event.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "rsvps", filter: `event_id=eq.${event.id}` },
        () => queryClient.invalidateQueries({ queryKey: ["event-staff-panel-rsvps", event.id] })
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "event_check_ins", filter: `event_id=eq.${event.id}` },
        () => queryClient.invalidateQueries({ queryKey: ["event-staff-panel-checkins", event.id] })
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [canUse, event?.id, queryClient]);

  // Build a unified searchable index of subjects
  const subjects = useMemo(() => {
    const map = new Map();
    const put = (key, subject) => {
      if (!key) return;
      const k = key.toLowerCase();
      const existing = map.get(k) || {};
      map.set(k, { ...existing, ...subject });
    };

    members.forEach((m) => {
      const email = (m.email || m.created_by || "").toLowerCase();
      put(email, {
        kind: "member",
        email,
        name: m.name || m.full_name || email,
        membership_tier: m.membership_tier,
        role: m.role,
        member_id: m.id,
        guests_used: m.guests_used || 0,
      });
    });

    rsvps.forEach((r) => {
      const email = (r.user_email || "").toLowerCase();
      put(email, {
        email,
        name: r.user_name || email,
        rsvp_status: r.status,
        rsvp_source: r.source,
        // If RSVP came from Eventbrite/Humanitix, surface as ticket holder
        ...(r.source === "eventbrite" || r.source === "humanitix"
          ? {
              kind: "ticket_holder",
              ticket_source: r.source,
              ticket_order_id: r.check_in_code,
              guest_count: r.guest_count,
            }
          : {}),
      });
    });

    return Array.from(map.values());
  }, [members, rsvps]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return subjects.filter((s) =>
      s.name?.toLowerCase().includes(q) ||
      s.email?.toLowerCase().includes(q)
    ).slice(0, 30);
  }, [subjects, searchQuery]);

  const isCheckedIn = (email) =>
    checkIns.some((c) => (c.user_email || "").toLowerCase() === email && !c.checked_out_at);

  // ---- Mutations ----------------------------------------------------------
  const checkInMutation = useMutation({
    mutationFn: async (subject) => {
      const { error } = await supabase.from("event_check_ins").insert({
        event_id: event.id,
        user_email: subject.email,
        user_name: subject.name,
        member_id: subject.member_id || null,
        check_in_time: new Date().toISOString(),
        check_in_method: "staff_search",
      });
      if (error) throw error;
      return subject;
    },
    onSuccess: (subject) => {
      queryClient.invalidateQueries({ queryKey: ["event-staff-panel-checkins", event.id] });
      const sub = [
        subject.membership_tier ? `${subject.membership_tier} member` : null,
        subject.ticket_type ? `${subject.ticket_type} ticket` : null,
      ].filter(Boolean).join(" · ") || event.title;
      showCheckInSuccess({ name: subject.name, sublabel: sub });
      sendCheckInEmail(subject);
    },
    onError: (e) => toast.error(`Check-in failed: ${e.message}`),
  });

  const undoCheckInMutation = useMutation({
    mutationFn: async (email) => {
      const target = checkIns.find((c) => (c.user_email || "").toLowerCase() === email && !c.checked_out_at);
      if (!target) throw new Error("Not checked in");
      const { error } = await supabase.from("event_check_ins").delete().eq("id", target.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["event-staff-panel-checkins", event.id] });
      toast.success("Check-in removed");
    },
    onError: (e) => toast.error(e.message),
  });

  const addGuestMutation = useMutation({
    mutationFn: async ({ member, guestName }) => {
      if (!member?.member_id) throw new Error("Member required");
      const { error: rpcErr } = await supabase.rpc("increment_guests_used", { p_member_id: member.member_id });
      if (rpcErr) throw new Error(rpcErr.message);
      const { error } = await supabase.from("guest_entries").insert({
        event_id: event.id,
        member_email: member.email,
        member_name: member.name,
        guest_name: guestName,
        check_in_time: new Date().toISOString(),
        status: "checked_in",
      });
      if (error) {
        await supabase.rpc("decrement_guests_used", { p_member_id: member.member_id });
        throw error;
      }
      return { member, guestName };
    },
    onSuccess: ({ member, guestName }) => {
      queryClient.invalidateQueries({ queryKey: ["event-staff-panel-members"] });
      queryClient.invalidateQueries({ queryKey: ["event-staff-panel-checkins", event.id] });
      setGuestPromptOpen(false);
      setGuestNameDraft("");
      setGuestPromptMember(null);
      showCheckInSuccess({
        title: "Guest checked in!",
        name: guestName,
        sublabel: `Guest of ${member.name}`,
      });
      sendCheckInEmail({
        email: member.email,
        name: member.name,
      });
    },
    onError: (e) => toast.error(e.message),
  });

  if (!canUse) return null;

  // ---- Render -------------------------------------------------------------
  const checkedInCount = checkIns.filter((c) => !c.checked_out_at).length;
  const guestsRemaining = (m) => {
    const limit = GUEST_LIMITS[m?.membership_tier] || 0;
    return Math.max(0, limit - (m?.guests_used || 0));
  };

  const ticketBuyUrl = event.eventbrite_url || event.humanitix_url || event.ticket_url;

  return (
    <Card className="d216-glass rounded-xl p-4 mt-6 border border-[#3210FC]/30">
      <div className="flex items-center gap-2 mb-3 flex-wrap">
        <ShieldCheck className="w-4 h-4 text-[#727CFF]" />
        <h3 className="text-white font-semibold text-sm">Staff Console</h3>
        <Badge className="ml-auto bg-emerald-500/15 text-emerald-300 border-0 text-xs">
          {checkedInCount} checked in
        </Badge>
      </div>

      {ticketBuyUrl && (
        <div className="flex flex-wrap gap-2 mb-3">
          <a
            href={ticketBuyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#3210FC] hover:bg-[#3210FC]/80 text-white text-xs font-medium"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Buy tickets on {event.eventbrite_id ? "Eventbrite" : event.humanitix_id ? "Humanitix" : "the web"}
          </a>
          <Badge className="bg-white/5 text-white/60 border-0 text-[10px] self-center">
            Auto-syncing
          </Badge>
        </div>
      )}

      <Tabs defaultValue="search" className="w-full">
        <TabsList className="grid grid-cols-3 bg-white/5 mb-3">
          <TabsTrigger value="search">Check In</TabsTrigger>
          <TabsTrigger value="recent">Recent ({checkedInCount})</TabsTrigger>
          <TabsTrigger value="tickets">Tickets ({ticketOrders.length})</TabsTrigger>
        </TabsList>

        {/* SEARCH + CHECK-IN */}
        <TabsContent value="search" className="space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
            <Input
              placeholder="Search by name or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 bg-white/5 border-white/10 text-white"
              autoFocus
            />
          </div>

          {!searchQuery && (
            <p className="text-white/40 text-xs px-1">
              Type a name or email — searches members, RSVPs, and ticket orders for this event.
            </p>
          )}

          {searchQuery && filtered.length === 0 && (
            <p className="text-white/50 text-sm px-1">No matches found.</p>
          )}

          <div className="space-y-2 max-h-72 overflow-y-auto">
            {filtered.map((s) => {
              const checkedIn = isCheckedIn(s.email);
              return (
                <div
                  key={s.email}
                  className="flex items-center gap-3 p-3 rounded-lg bg-white/5 border border-white/5"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-white text-sm font-medium truncate">{s.name}</span>
                      {s.membership_tier && (
                        <Badge className="bg-[#3210FC]/20 text-[#727CFF] border-0 text-[10px]">
                          <Crown className="w-3 h-3 mr-1" />
                          {s.membership_tier}
                        </Badge>
                      )}
                      {s.role && s.role !== "member" && (
                        <Badge className="bg-amber-500/20 text-amber-300 border-0 text-[10px]">
                          <Star className="w-3 h-3 mr-1" />
                          {s.role}
                        </Badge>
                      )}
                      {s.rsvp_status === "going" && s.rsvp_source !== "eventbrite" && s.rsvp_source !== "humanitix" && (
                        <Badge className="bg-emerald-500/20 text-emerald-300 border-0 text-[10px]">RSVP</Badge>
                      )}
                      {s.kind === "ticket_holder" && (
                        <Badge className="bg-orange-500/20 text-orange-300 border-0 text-[10px]">
                          <Ticket className="w-3 h-3 mr-1" />
                          {s.ticket_source === "humanitix" ? "Humanitix" : "Eventbrite"}
                          {s.guest_count > 0 ? ` +${s.guest_count}` : ""}
                        </Badge>
                      )}
                    </div>
                    <p className="text-white/50 text-xs truncate flex items-center gap-1 mt-0.5">
                      <Mail className="w-3 h-3" /> {s.email}
                    </p>
                    {s.member_id && (
                      <p className="text-white/40 text-[10px] mt-0.5">
                        Guest passes left: {guestsRemaining(s)}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col gap-1">
                    {checkedIn ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-amber-400 hover:bg-amber-500/10 h-8"
                        onClick={() => undoCheckInMutation.mutate(s.email)}
                      >
                        <Undo2 className="w-3 h-3 mr-1" /> Undo
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        className="bg-emerald-600 hover:bg-emerald-700 text-white h-8"
                        onClick={() => checkInMutation.mutate(s)}
                        disabled={checkInMutation.isPending}
                      >
                        <CheckCircle2 className="w-3 h-3 mr-1" /> Check in
                      </Button>
                    )}
                    {s.member_id && guestsRemaining(s) > 0 && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-[#727CFF] hover:bg-[#3210FC]/10 h-8"
                        onClick={() => {
                          setGuestPromptMember(s);
                          setGuestPromptOpen(true);
                        }}
                      >
                        <UserPlus className="w-3 h-3 mr-1" /> +Guest
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </TabsContent>

        {/* RECENT CHECK-INS */}
        <TabsContent value="recent" className="space-y-2 max-h-80 overflow-y-auto">
          {checkIns.length === 0 && (
            <p className="text-white/50 text-sm">No check-ins yet for this event.</p>
          )}
          {checkIns.filter((c) => !c.checked_out_at).map((c) => (
            <div key={c.id} className="flex items-center gap-3 p-2 rounded-lg bg-white/5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <div className="flex-1 min-w-0">
                <p className="text-white text-sm truncate">{c.user_name || c.user_email}</p>
                <p className="text-white/40 text-xs">
                  {c.check_in_time && format(new Date(c.check_in_time), "h:mm a")} · {c.check_in_method}
                </p>
              </div>
              <Button
                size="sm"
                variant="ghost"
                className="text-amber-400 h-7"
                onClick={() => undoCheckInMutation.mutate((c.user_email || "").toLowerCase())}
              >
                <Undo2 className="w-3 h-3" />
              </Button>
            </div>
          ))}
        </TabsContent>

        {/* TICKET ORDERS */}
        <TabsContent value="tickets" className="space-y-2 max-h-80 overflow-y-auto">
          {!event.eventbrite_id && !event.humanitix_id && (
            <p className="text-white/50 text-sm">No external ticket integration linked to this event.</p>
          )}
          {(event.eventbrite_id || event.humanitix_id) && ticketOrders.length === 0 && (
            <p className="text-white/50 text-sm">
              No ticket orders synced yet. Run a sync from Staff → Sync.
            </p>
          )}
          {ticketOrders.map((o) => {
            const email = (o.user_email || "").toLowerCase();
            const checkedIn = isCheckedIn(email);
            return (
              <div key={o.id} className="flex items-center gap-3 p-2 rounded-lg bg-white/5">
                <Ticket className={`w-4 h-4 ${o.source === "humanitix" ? "text-green-400" : "text-orange-400"}`} />
                <div className="flex-1 min-w-0">
                  <p className="text-white text-sm truncate">{o.user_name || o.user_email}</p>
                  <p className="text-white/40 text-xs">
                    {o.source} · {o.check_in_code}
                    {o.guest_count > 0 ? ` · +${o.guest_count} guests` : ""}
                  </p>
                </div>
                {checkedIn ? (
                  <Badge className="bg-emerald-500/20 text-emerald-300 border-0 text-xs">In</Badge>
                ) : (
                  <Button
                    size="sm"
                    className="bg-emerald-600 hover:bg-emerald-700 text-white h-7"
                    onClick={() => checkInMutation.mutate({
                      email,
                      name: o.user_name || email,
                      ticket_source: o.source,
                    })}
                  >
                    Check in
                  </Button>
                )}
              </div>
            );
          })}
        </TabsContent>
      </Tabs>

      {/* Guest prompt */}
      <Dialog open={guestPromptOpen} onOpenChange={setGuestPromptOpen}>
        <DialogContent className="bg-[#0f0a2e] border-white/10">
          <DialogHeader>
            <DialogTitle className="text-white">
              Add guest for {guestPromptMember?.name}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <Input
              placeholder="Guest name"
              value={guestNameDraft}
              onChange={(e) => setGuestNameDraft(e.target.value)}
              className="bg-white/5 border-white/10 text-white"
              autoFocus
            />
            <div className="flex gap-2 justify-end">
              <Button variant="ghost" onClick={() => setGuestPromptOpen(false)}>Cancel</Button>
              <Button
                onClick={() => addGuestMutation.mutate({
                  member: guestPromptMember,
                  guestName: guestNameDraft.trim(),
                })}
                disabled={!guestNameDraft.trim() || addGuestMutation.isPending}
                className="bg-[#3210FC] text-white"
              >
                Check in guest
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
