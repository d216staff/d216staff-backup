import React, { useState, useMemo } from 'react';
import { View, Text, ScrollView, RefreshControl, TouchableOpacity } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../api/supabase';
import { useAuth } from '../lib/AuthContext';
import { COLORS, SPACING, RADIUS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Icon } from '../components/ui/Icon';
import { HeaderBack, LoadingScreen } from '../components/ui/Common';
import { GUEST_LIMITS } from '../lib/membership';
import { format, formatDistanceToNow } from 'date-fns';

const TIER_INFO: Record<string, { label: string; color: string }> = {
  online: { label: 'Online', color: COLORS.tierOnline },
  tdh: { label: 'The District House', color: COLORS.tierTDH },
  marquee: { label: 'Marquee', color: COLORS.tierMarquee },
  business: { label: 'Business', color: COLORS.tierBusiness },
};

const ACTIVITY_ICONS: Record<string, { icon: string; color: string }> = {
  checkin: { icon: 'checkmark-circle', color: COLORS.success },
  rsvp: { icon: 'calendar', color: COLORS.blue },
  order: { icon: 'cart', color: COLORS.warning },
  guest: { icon: 'person-add', color: COLORS.tierMarquee },
  comp: { icon: 'ticket', color: COLORS.pink || '#ec4899' },
  subscription: { icon: 'card', color: COLORS.cyan },
  volunteer: { icon: 'star', color: COLORS.warning },
};

const TABS = ['Activity', 'Events', 'Orders', 'Billing'] as const;

export default function MemberProfileScreen({ navigation, route }: any) {
  const { user } = useAuth();
  const member = route?.params?.member;
  const [activeTab, setActiveTab] = useState<typeof TABS[number]>('Activity');

  const email = (member?.email || member?.created_by || '').toLowerCase();

  // ── Activity queries ──
  const { data: checkIns = [], refetch: rCi } = useQuery({
    queryKey: ['mp-checkins', email],
    queryFn: async () => { const { data } = await supabase.from('event_check_ins').select('*').eq('user_email', email).order('check_in_time', { ascending: false }).limit(100); return data || []; },
    enabled: !!email,
  });

  const { data: rsvps = [], refetch: rRs } = useQuery({
    queryKey: ['mp-rsvps', email],
    queryFn: async () => { const { data } = await supabase.from('rsvps').select('*').eq('user_email', email).order('created_date', { ascending: false }).limit(100); return data || []; },
    enabled: !!email,
  });

  const { data: orders = [], refetch: rOr } = useQuery({
    queryKey: ['mp-orders', email],
    queryFn: async () => { const { data } = await supabase.from('orders').select('*').eq('user_email', email).order('created_date', { ascending: false }).limit(50); return data || []; },
    enabled: !!email,
  });

  const { data: guestEntries = [], refetch: rGe } = useQuery({
    queryKey: ['mp-guests', email],
    queryFn: async () => { const { data } = await supabase.from('guest_entries').select('*').eq('member_email', email).order('check_in_time', { ascending: false }).limit(100); return data || []; },
    enabled: !!email,
  });

  const { data: comps = [], refetch: rCo } = useQuery({
    queryKey: ['mp-comps', email],
    queryFn: async () => { const { data } = await supabase.from('comps').select('*').eq('email', email).order('created_date', { ascending: false }).limit(50); return data || []; },
    enabled: !!email,
  });

  const { data: subscriptions = [], refetch: rSu } = useQuery({
    queryKey: ['mp-subscriptions', email],
    queryFn: async () => { const { data } = await supabase.from('subscriptions').select('*').eq('user_email', email).order('created_date', { ascending: false }).limit(20); return data || []; },
    enabled: !!email,
  });

  const { data: volunteerHistory = [], refetch: rVo } = useQuery({
    queryKey: ['mp-volunteer', email],
    queryFn: async () => { const { data } = await supabase.from('volunteers').select('*').eq('email', email).order('created_date', { ascending: false }).limit(50); return data || []; },
    enabled: !!email,
  });

  // ── Event name lookup ──
  const allEventIds = useMemo(() => [...new Set([
    ...checkIns.map((c: any) => c.event_id),
    ...rsvps.map((r: any) => r.event_id),
    ...guestEntries.map((g: any) => g.event_id),
    ...comps.map((c: any) => c.event_id),
    ...volunteerHistory.map((v: any) => v.event_id),
  ].filter(Boolean))], [checkIns, rsvps, guestEntries, comps, volunteerHistory]);

  const { data: events = [] } = useQuery({
    queryKey: ['mp-events', allEventIds.sort().join(',')],
    queryFn: async () => {
      if (!allEventIds.length) return [];
      const { data } = await supabase.from('events').select('id, title, date, location').in('id', allEventIds);
      return data || [];
    },
    enabled: allEventIds.length > 0,
  });

  const eventMap = useMemo(() => Object.fromEntries(events.map((e: any) => [e.id, e])), [events]);
  const getEventName = (id: string) => (eventMap as any)[id]?.title || id?.substring(0, 8) || 'Unknown';

  const refetchAll = () => { rCi(); rRs(); rOr(); rGe(); rCo(); rSu(); rVo(); };

  // ── Stats ──
  const totalSpent = orders.reduce((s: number, o: any) => s + (o.total || 0), 0);
  const guestLimit = GUEST_LIMITS[member?.membership_tier] || 0;
  const guestsUsed = member?.guests_used_this_year || 0;

  // ── Unified timeline ──
  const timeline = useMemo(() => [
    ...checkIns.map((c: any) => ({
      type: 'checkin', date: c.check_in_time,
      title: 'Checked in', detail: getEventName(c.event_id),
      meta: c.check_in_method ? `via ${c.check_in_method}` : null,
    })),
    ...rsvps.map((r: any) => ({
      type: 'rsvp', date: r.rsvp_date || r.created_date,
      title: `RSVP'd ${r.status || 'going'}`, detail: getEventName(r.event_id),
      meta: r.guest_count ? `+${r.guest_count} guests` : null,
    })),
    ...orders.map((o: any) => ({
      type: 'order', date: o.created_date,
      title: `Order #${o.order_number || '—'}`, detail: `$${(o.total || 0).toFixed(2)}`,
      meta: o.status,
    })),
    ...guestEntries.map((g: any) => ({
      type: 'guest', date: g.check_in_time || g.created_date,
      title: 'Guest check-in', detail: g.guest_name,
      meta: getEventName(g.event_id),
    })),
    ...comps.map((c: any) => ({
      type: 'comp', date: c.check_in_time || c.created_date,
      title: `Comp (${c.role || 'VIP'})`, detail: getEventName(c.event_id),
      meta: c.status,
    })),
    ...subscriptions.map((s: any) => ({
      type: 'subscription', date: s.start_date || s.created_date,
      title: `Subscription: ${s.membership_tier}`, detail: `$${(s.amount || 0).toFixed(2)}/${s.billing_cycle || 'month'}`,
      meta: s.status,
    })),
    ...volunteerHistory.map((v: any) => ({
      type: 'volunteer', date: v.created_date,
      title: 'Volunteered', detail: v.role || 'General',
      meta: getEventName(v.event_id),
    })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()), [checkIns, rsvps, orders, guestEntries, comps, subscriptions, volunteerHistory, eventMap]);

  if (!member) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.background, justifyContent: 'center', alignItems: 'center' }}>
        <Text style={{ color: COLORS.textMuted }}>No member selected</Text>
      </View>
    );
  }

  const tier = TIER_INFO[member.membership_tier];
  const activeSub = subscriptions.find((s: any) => s.status === 'active');
  const initials = (member.full_name || member.name || '?').split(' ').map((n: string) => n[0]).join('').substring(0, 2).toUpperCase();

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      <ScrollView
        contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 100 }}
        refreshControl={<RefreshControl refreshing={false} onRefresh={refetchAll} tintColor={COLORS.primary} />}
      >
        <HeaderBack title="Member Profile" onBack={() => navigation.goBack()} />

        {/* Profile Header */}
        <Card style={{ padding: SPACING.lg, marginBottom: SPACING.lg }}>
          <View style={{ flexDirection: 'row', gap: SPACING.md }}>
            <View style={{
              width: 64, height: 64, borderRadius: RADIUS.xl,
              backgroundColor: tier?.color ? tier.color + '30' : COLORS.primary + '30',
              borderWidth: 2, borderColor: tier?.color || COLORS.primary,
              alignItems: 'center', justifyContent: 'center',
            }}>
              <Text style={{ color: tier?.color || COLORS.primary, fontWeight: '800', fontSize: 22 }}>
                {initials}
              </Text>
            </View>

            <View style={{ flex: 1 }}>
              <Text style={{ color: COLORS.white, fontWeight: '700', fontSize: 20 }}>
                {member.full_name || member.name || email}
              </Text>

              <View style={{ flexDirection: 'row', gap: SPACING.xs, marginTop: 4, flexWrap: 'wrap' }}>
                {tier && <Badge color={tier.color}>{tier.label}</Badge>}
                {member.role && member.role !== 'member' && (
                  <Badge color={COLORS.warning}>{member.role}</Badge>
                )}
              </View>

              <View style={{ marginTop: SPACING.sm, gap: 2 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Icon name="mail" size={13} color={COLORS.textSecondary} />
                  <Text style={{ color: COLORS.textMuted, fontSize: 12 }}>{email}</Text>
                </View>
                {member.phone && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Icon name="call" size={13} color={COLORS.textSecondary} />
                    <Text style={{ color: COLORS.textMuted, fontSize: 12 }}>{member.phone}</Text>
                  </View>
                )}
                {member.joined_date && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Icon name="calendar" size={13} color={COLORS.textSecondary} />
                    <Text style={{ color: COLORS.textMuted, fontSize: 12 }}>
                      Joined {format(new Date(member.joined_date), 'MMM yyyy')}
                    </Text>
                  </View>
                )}
              </View>
            </View>
          </View>

          {member.bio ? (
            <Text style={{ color: COLORS.textMuted, fontSize: 13, marginTop: SPACING.md, lineHeight: 18 }}>
              {member.bio}
            </Text>
          ) : null}

          {member.interests?.length > 0 && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: SPACING.sm }}>
              {member.interests.map((tag: string, i: number) => (
                <View key={i} style={{ backgroundColor: COLORS.primary + '20', borderRadius: RADIUS.pill, paddingHorizontal: 10, paddingVertical: 3 }}>
                  <Text style={{ color: COLORS.textSecondary, fontSize: 11 }}>{tag}</Text>
                </View>
              ))}
            </View>
          )}
        </Card>

        {/* Stats Row */}
        <View style={{ flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.lg }}>
          {[
            { label: 'Events', value: checkIns.length, icon: 'checkmark-circle', color: COLORS.success },
            { label: 'RSVPs', value: rsvps.length, icon: 'calendar', color: COLORS.blue },
            { label: 'Spent', value: `$${totalSpent.toFixed(0)}`, icon: 'cart', color: COLORS.warning },
            { label: 'Guests', value: `${guestsUsed}/${guestLimit}`, icon: 'people', color: COLORS.tierMarquee },
          ].map((s, i) => (
            <Card key={i} style={{ flex: 1, padding: SPACING.sm, alignItems: 'center' }}>
              <Icon name={s.icon} size={18} color={s.color} />
              <Text style={{ color: COLORS.white, fontWeight: '700', fontSize: 16, marginTop: 2 }}>{s.value}</Text>
              <Text style={{ color: COLORS.textMuted, fontSize: 10 }}>{s.label}</Text>
            </Card>
          ))}
        </View>

        {/* Active Subscription Banner */}
        {activeSub && (
          <Card style={{
            padding: SPACING.md, marginBottom: SPACING.lg,
            borderColor: COLORS.success + '40', borderWidth: 1,
          }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, flex: 1 }}>
                <Icon name="card" size={18} color={COLORS.textSecondary} />
                <View>
                  <Text style={{ color: COLORS.white, fontWeight: '600', fontSize: 13 }}>
                    Active: {TIER_INFO[activeSub.membership_tier]?.label || activeSub.membership_tier}
                  </Text>
                  <Text style={{ color: COLORS.textMuted, fontSize: 11 }}>
                    ${(activeSub.amount || 0).toFixed(2)}/{activeSub.billing_cycle || 'month'}
                    {activeSub.start_date ? ` · Since ${format(new Date(activeSub.start_date), 'MMM yyyy')}` : ''}
                  </Text>
                </View>
              </View>
              <Badge color={COLORS.success}>Active</Badge>
            </View>
          </Card>
        )}

        {/* Tabs */}
        <View style={{ flexDirection: 'row', gap: 6, marginBottom: SPACING.lg }}>
          {TABS.map(tab => (
            <TouchableOpacity
              key={tab}
              onPress={() => setActiveTab(tab)}
              activeOpacity={0.7}
              style={{
                flex: 1, paddingVertical: SPACING.sm, borderRadius: RADIUS.md,
                backgroundColor: activeTab === tab ? COLORS.primary : COLORS.cardBg,
                borderWidth: 1, borderColor: activeTab === tab ? COLORS.primary : COLORS.cardBorder,
                alignItems: 'center',
              }}
            >
              <Text style={{
                color: activeTab === tab ? COLORS.white : COLORS.textMuted,
                fontWeight: '600', fontSize: 12,
              }}>
                {tab}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Tab Content */}
        {activeTab === 'Activity' && (
          timeline.length === 0 ? (
            <Card style={{ padding: SPACING.xxl, alignItems: 'center' }}>
              <Icon name="time" size={36} color={COLORS.textMuted} />
              <Text style={{ color: COLORS.textMuted, marginTop: SPACING.sm }}>No activity yet</Text>
            </Card>
          ) : (
            timeline.map((item, i) => {
              const ai = ACTIVITY_ICONS[item.type] || { icon: 'ellipse', color: COLORS.textMuted };
              return (
                <Card key={i} style={{ padding: SPACING.md, marginBottom: 4, flexDirection: 'row', alignItems: 'center', gap: SPACING.md }}>
                  <View style={{
                    width: 32, height: 32, borderRadius: RADIUS.md,
                    backgroundColor: ai.color + '18', alignItems: 'center', justifyContent: 'center',
                  }}>
                    <Icon name={ai.icon} size={16} color={ai.color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text style={{ color: COLORS.white, fontWeight: '600', fontSize: 13 }}>{item.title}</Text>
                      {item.meta && <Text style={{ color: COLORS.textMuted, fontSize: 10 }}>{item.meta}</Text>}
                    </View>
                    <Text style={{ color: COLORS.textMuted, fontSize: 11 }} numberOfLines={1}>{item.detail}</Text>
                  </View>
                  {item.date && (
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={{ color: COLORS.textMuted, fontSize: 10 }}>
                        {format(new Date(item.date), 'MMM d')}
                      </Text>
                      <Text style={{ color: COLORS.textMuted, fontSize: 9 }}>
                        {formatDistanceToNow(new Date(item.date), { addSuffix: true })}
                      </Text>
                    </View>
                  )}
                </Card>
              );
            })
          )
        )}

        {activeTab === 'Events' && (
          checkIns.length === 0 ? (
            <Card style={{ padding: SPACING.xxl, alignItems: 'center' }}>
              <Icon name="calendar" size={36} color={COLORS.textMuted} />
              <Text style={{ color: COLORS.textMuted, marginTop: SPACING.sm }}>No events attended</Text>
            </Card>
          ) : (
            checkIns.map((ci: any, i: number) => {
              const hadRSVP = rsvps.some((r: any) => r.event_id === ci.event_id);
              const guests = guestEntries.filter((g: any) => g.event_id === ci.event_id);
              return (
                <Card key={i} style={{ padding: SPACING.md, marginBottom: SPACING.sm }}>
                  <Text style={{ color: COLORS.white, fontWeight: '600', fontSize: 14 }}>
                    {getEventName(ci.event_id)}
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACING.md, marginTop: 4 }}>
                    {ci.check_in_time && (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <Icon name="time" size={12} color={COLORS.textMuted} />
                        <Text style={{ color: COLORS.textMuted, fontSize: 11 }}>
                          {format(new Date(ci.check_in_time), 'MMM d, yyyy h:mm a')}
                        </Text>
                      </View>
                    )}
                    {ci.check_in_method && (
                      <Text style={{ color: COLORS.textSecondary, fontSize: 10 }}>{ci.check_in_method}</Text>
                    )}
                  </View>
                  <View style={{ flexDirection: 'row', gap: 6, marginTop: 6 }}>
                    {hadRSVP && <Badge color={COLORS.blue}>RSVP'd</Badge>}
                    <Badge color={COLORS.success}>Attended</Badge>
                    {guests.length > 0 && <Badge color={COLORS.tierMarquee}>{guests.length} guest{guests.length !== 1 ? 's' : ''}</Badge>}
                  </View>
                </Card>
              );
            })
          )
        )}

        {activeTab === 'Orders' && (
          orders.length === 0 ? (
            <Card style={{ padding: SPACING.xxl, alignItems: 'center' }}>
              <Icon name="cart" size={36} color={COLORS.textMuted} />
              <Text style={{ color: COLORS.textMuted, marginTop: SPACING.sm }}>No orders</Text>
            </Card>
          ) : (
            orders.map((order: any, i: number) => (
              <Card key={i} style={{ padding: SPACING.md, marginBottom: SPACING.sm }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: COLORS.white, fontWeight: '600', fontSize: 14 }}>
                      Order #{order.order_number || '—'}
                    </Text>
                    <Text style={{ color: COLORS.textMuted, fontSize: 11, marginTop: 2 }}>
                      {order.created_date && format(new Date(order.created_date), 'MMM d, yyyy h:mm a')}
                    </Text>
                    {order.items && Array.isArray(order.items) && (
                      <Text style={{ color: COLORS.textMuted, fontSize: 11, marginTop: 4 }} numberOfLines={2}>
                        {order.items.map((it: any) => it.name || it.title).join(', ')}
                      </Text>
                    )}
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={{ color: COLORS.white, fontWeight: '700', fontSize: 16 }}>
                      ${(order.total || 0).toFixed(2)}
                    </Text>
                    <Badge color={order.status === 'completed' ? COLORS.success : order.status === 'refunded' ? COLORS.error : COLORS.warning}>
                      {order.status || 'pending'}
                    </Badge>
                  </View>
                </View>
              </Card>
            ))
          )
        )}

        {activeTab === 'Billing' && (
          subscriptions.length === 0 ? (
            <Card style={{ padding: SPACING.xxl, alignItems: 'center' }}>
              <Icon name="card" size={36} color={COLORS.textMuted} />
              <Text style={{ color: COLORS.textMuted, marginTop: SPACING.sm }}>No subscription history</Text>
            </Card>
          ) : (
            subscriptions.map((sub: any, i: number) => (
              <Card key={i} style={{ padding: SPACING.md, marginBottom: SPACING.sm }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <View>
                    <Text style={{ color: COLORS.white, fontWeight: '600', fontSize: 14 }}>
                      {TIER_INFO[sub.membership_tier]?.label || sub.membership_tier} Membership
                    </Text>
                    <Text style={{ color: COLORS.textMuted, fontSize: 11, marginTop: 2 }}>
                      ${(sub.amount || 0).toFixed(2)}/{sub.billing_cycle || 'month'}
                      {sub.start_date ? ` · Started ${format(new Date(sub.start_date), 'MMM d, yyyy')}` : ''}
                    </Text>
                    {sub.end_date && (
                      <Text style={{ color: COLORS.textMuted, fontSize: 10 }}>
                        {sub.status === 'active' ? 'Renews' : 'Ended'}: {format(new Date(sub.end_date), 'MMM d, yyyy')}
                      </Text>
                    )}
                  </View>
                  <Badge color={
                    sub.status === 'active' ? COLORS.success :
                    sub.status === 'cancelled' ? COLORS.error :
                    COLORS.textMuted
                  }>
                    {sub.status || 'pending'}
                  </Badge>
                </View>
              </Card>
            ))
          )
        )}

        {/* Notes */}
        {member.notes ? (
          <Card style={{ padding: SPACING.md, marginTop: SPACING.lg }}>
            <Text style={{ color: COLORS.textSecondary, fontWeight: '700', fontSize: 11, letterSpacing: 1, marginBottom: SPACING.xs }}>
              STAFF NOTES
            </Text>
            <Text style={{ color: COLORS.textMuted, fontSize: 13, lineHeight: 18 }}>{member.notes}</Text>
          </Card>
        ) : null}
      </ScrollView>
    </View>
  );
}
