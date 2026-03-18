import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert, Modal, RefreshControl } from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '../api/base44Client';
import { useAuth } from '../lib/AuthContext';
import { COLORS, SPACING, RADIUS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { HeaderBack, StatsCard, LoadingScreen, SearchBar } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';
import { format } from 'date-fns';

const ROLE_META: Record<string, { label: string; color: string; icon: string; desc: string }> = {
  admin: { label: 'Admin', color: COLORS.warning, icon: 'shield', desc: 'Full platform access' },
  manager: { label: 'Manager', color: COLORS.blue, icon: 'briefcase', desc: 'Staff ops, events, members' },
  volunteer: { label: 'Volunteer', color: COLORS.success, icon: 'hand-left', desc: 'Check-in, tonight list' },
  member: { label: 'Member', color: COLORS.gray, icon: 'person', desc: 'Public access only' },
};
const ROLES = ['admin', 'manager', 'volunteer', 'member'];

function QuickAction({ icon, color, label, onPress }: { icon: string; color: string; label: string; onPress: () => void }) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.7} style={{ alignItems: 'center', flex: 1 }}>
      <View style={{
        width: 40, height: 40, borderRadius: 20,
        backgroundColor: color + '20', borderWidth: 1, borderColor: color + '50',
        alignItems: 'center', justifyContent: 'center', marginBottom: 4,
      }}>
        <Icon name={icon} size={18} color={color} />
      </View>
      <Text style={{ color: COLORS.textMuted, fontSize: 10, textAlign: 'center' }}>{label}</Text>
    </TouchableOpacity>
  );
}

export default function AdminScreen({ navigation }: any) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [rolePickerMember, setRolePickerMember] = useState<any>(null);
  const [accessSearch, setAccessSearch] = useState('');

  // ── Data Queries ──
  const { data: members = [], isRefetching, refetch } = useQuery({
    queryKey: ['admin-members'],
    queryFn: () => base44.entities.Member.list('-created_date', 500),
    enabled: !!user,
  });

  const { data: events = [] } = useQuery({
    queryKey: ['admin-events'],
    queryFn: () => base44.entities.Event.list('-date', 100),
    enabled: !!user,
  });

  const { data: subscriptions = [] } = useQuery({
    queryKey: ['admin-subscriptions'],
    queryFn: () => base44.entities.Subscription.list('-created_date', 200),
    enabled: !!user,
  });

  const { data: plans = [] } = useQuery({
    queryKey: ['admin-plans'],
    queryFn: () => base44.entities.SubscriptionPlan.list(),
    enabled: !!user,
  });

  const roleUpdateMutation = useMutation({
    mutationFn: ({ id, role }: { id: string; role: string }) =>
      base44.entities.Member.update(id, { role }),
    onSuccess: (_: any, vars: any) => {
      queryClient.invalidateQueries({ queryKey: ['admin-members'] });
      setRolePickerMember(null);
      Alert.alert('Role Updated', `User is now ${vars.role}`);
    },
    onError: (err: any) => Alert.alert('Error', err.message),
  });

  // ── Computed Stats ──
  const activeSubs = subscriptions.filter((s: any) => s.status === 'active').length;
  const activePlans = plans.filter((p: any) => p.is_active).length;
  const now = new Date();
  const upcomingEvents = events.filter((e: any) => new Date(e.date) >= now)
    .sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime());
  const recentMembers = members.slice(0, 3);
  const roleCounts = ROLES.reduce((acc, r) => {
    acc[r] = members.filter((m: any) => (m.role || 'member') === r).length;
    return acc;
  }, {} as Record<string, number>);

  // Access control filtered list
  const accessMembers = members.filter((m: any) => {
    if (!accessSearch) return true;
    const q = accessSearch.toLowerCase();
    return (m.full_name || m.name || '').toLowerCase().includes(q) ||
           (m.email || '').toLowerCase().includes(q);
  });

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: COLORS.background }}
      contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 120 }}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={COLORS.primary} />}
    >
      <HeaderBack title="Admin Panel" onBack={() => navigation.goBack()} />

      {/* ═══ Live Stats Row ═══ */}
      <View style={{ flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.xl }}>
        <StatsCard
          title="Members" value={members.length} subtitle="total" color={COLORS.primary}
          onPress={() => navigation.navigate('StaffMembers')}
        />
        <StatsCard
          title="Active" value={activeSubs} subtitle="subscribed" color={COLORS.success}
          onPress={() => navigation.navigate('AdminSubscriptions')}
        />
        <StatsCard
          title="Events" value={events.length} subtitle="total" color={COLORS.purple}
          onPress={() => navigation.navigate('StaffEvents')}
        />
      </View>

      {/* ═══ Staff Dashboard Card ═══ */}
      <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold', marginBottom: SPACING.md }}>
        Admin Controls
      </Text>

      <TouchableOpacity
        onPress={() => navigation.navigate('StaffDashboard')}
        activeOpacity={0.8}
      >
        <Card variant="highlighted" style={{ marginBottom: SPACING.md, padding: SPACING.lg }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.md }}>
            <View style={{
              width: 44, height: 44, borderRadius: 22,
              backgroundColor: COLORS.primary + '30', alignItems: 'center', justifyContent: 'center',
              marginRight: SPACING.md,
            }}>
              <Icon name="bar-chart" size={22} color={COLORS.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: COLORS.white, fontSize: 16, fontWeight: 'bold' }}>Staff Dashboard</Text>
              <Text style={{ color: COLORS.textSecondary, fontSize: 12 }}>Full operations center</Text>
            </View>
            <Icon name="forward" size={18} color={COLORS.textMuted} />
          </View>
          {/* Live widget: tonight's event or next upcoming */}
          {upcomingEvents.length > 0 && (
            <View style={{
              backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: RADIUS.md,
              padding: SPACING.md, marginBottom: SPACING.md,
            }}>
              <Text style={{ color: COLORS.textMuted, fontSize: 10, fontWeight: '600', marginBottom: 4 }}>
                NEXT EVENT
              </Text>
              <Text style={{ color: COLORS.white, fontSize: 14, fontWeight: '600' }}>
                {upcomingEvents[0].title}
              </Text>
              <Text style={{ color: COLORS.textSecondary, fontSize: 12 }}>
                {format(new Date(upcomingEvents[0].date), "MMM d 'at' h:mm a")}
              </Text>
            </View>
          )}
          <View style={{ flexDirection: 'row', gap: SPACING.sm }}>
            <QuickAction icon="clipboard" color={COLORS.purple} label="Tonight" onPress={() => navigation.navigate('StaffTonightList')} />
            <QuickAction icon="calendar" color={COLORS.blue} label="Events" onPress={() => navigation.navigate('StaffEvents')} />
            <QuickAction icon="people" color={COLORS.success} label="Members" onPress={() => navigation.navigate('StaffMembers')} />
            <QuickAction icon="check-circle" color={COLORS.green} label="Check-In" onPress={() => navigation.navigate('StaffCheckIn')} />
          </View>
        </Card>
      </TouchableOpacity>

      {/* ═══ Subscription Plans Card ═══ */}
      <TouchableOpacity
        onPress={() => navigation.navigate('AdminPlans')}
        activeOpacity={0.8}
      >
        <Card style={{ marginBottom: SPACING.md, padding: SPACING.lg }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.md }}>
            <View style={{
              width: 44, height: 44, borderRadius: 22,
              backgroundColor: COLORS.warning + '25', alignItems: 'center', justifyContent: 'center',
              marginRight: SPACING.md,
            }}>
              <Icon name="card" size={22} color={COLORS.warning} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: COLORS.white, fontSize: 16, fontWeight: 'bold' }}>Subscription Plans</Text>
              <Text style={{ color: COLORS.textSecondary, fontSize: 12 }}>Manage membership tiers</Text>
            </View>
            <Badge color={COLORS.success}>{`${activePlans} active`}</Badge>
          </View>
          {/* Live widget: plan breakdown */}
          {plans.length > 0 && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm, marginBottom: SPACING.md }}>
              {plans.slice(0, 4).map((p: any) => (
                <View key={p.id} style={{
                  flex: 1, minWidth: '45%',
                  backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: RADIUS.md,
                  padding: SPACING.sm, alignItems: 'center',
                }}>
                  <Text style={{ color: COLORS.white, fontSize: 13, fontWeight: '600' }}>{p.name}</Text>
                  <Text style={{ color: COLORS.success, fontSize: 15, fontWeight: 'bold' }}>
                    ${p.monthly_price || 0}<Text style={{ fontSize: 10, color: COLORS.textMuted }}>/mo</Text>
                  </Text>
                </View>
              ))}
            </View>
          )}
          <View style={{ flexDirection: 'row', gap: SPACING.sm }}>
            <QuickAction icon="add-circle" color={COLORS.warning} label="New Plan" onPress={() => navigation.navigate('AdminPlans', { openCreate: true })} />
            <QuickAction icon="pencil" color={COLORS.blue} label="Edit Plans" onPress={() => navigation.navigate('AdminPlans')} />
            <QuickAction icon="stats-chart" color={COLORS.purple} label="View Subs" onPress={() => navigation.navigate('AdminSubscriptions')} />
            <QuickAction icon="globe" color={COLORS.cyan} label="WooCommerce" onPress={() => navigation.navigate('AdminPlans')} />
          </View>
        </Card>
      </TouchableOpacity>

      {/* ═══ Subscriptions Card ═══ */}
      <TouchableOpacity
        onPress={() => navigation.navigate('AdminSubscriptions')}
        activeOpacity={0.8}
      >
        <Card style={{ marginBottom: SPACING.md, padding: SPACING.lg }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.md }}>
            <View style={{
              width: 44, height: 44, borderRadius: 22,
              backgroundColor: COLORS.success + '25', alignItems: 'center', justifyContent: 'center',
              marginRight: SPACING.md,
            }}>
              <Icon name="receipt" size={22} color={COLORS.success} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: COLORS.white, fontSize: 16, fontWeight: 'bold' }}>Subscriptions</Text>
              <Text style={{ color: COLORS.textSecondary, fontSize: 12 }}>Active member subscriptions</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}>
              <Text style={{ color: COLORS.success, fontSize: 20, fontWeight: 'bold' }}>{activeSubs}</Text>
              <Text style={{ color: COLORS.textMuted, fontSize: 11 }}>/ {subscriptions.length}</Text>
            </View>
          </View>
          {/* Live widget: recent subscriptions */}
          {subscriptions.length > 0 && (
            <View style={{ marginBottom: SPACING.md }}>
              {subscriptions.slice(0, 2).map((sub: any) => (
                <View key={sub.id} style={{
                  flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
                  backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: RADIUS.md,
                  padding: SPACING.sm, marginBottom: 4,
                }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: COLORS.white, fontSize: 13 }}>{sub.user_name || sub.user_email}</Text>
                    <Text style={{ color: COLORS.textMuted, fontSize: 11 }}>{sub.plan_name}</Text>
                  </View>
                  <Badge color={sub.status === 'active' ? COLORS.success : COLORS.error}>
                    {sub.status}
                  </Badge>
                </View>
              ))}
            </View>
          )}
          <View style={{ flexDirection: 'row', gap: SPACING.sm }}>
            <QuickAction icon="add-circle" color={COLORS.success} label="Add Sub" onPress={() => navigation.navigate('AdminSubscriptions')} />
            <QuickAction icon="search" color={COLORS.blue} label="Search" onPress={() => navigation.navigate('AdminSubscriptions')} />
            <QuickAction icon="analytics" color={COLORS.purple} label="Plans" onPress={() => navigation.navigate('AdminPlans')} />
            <QuickAction icon="download" color={COLORS.cyan} label="Export" onPress={() => Alert.alert('Coming Soon', 'Export feature coming in a future update')} />
          </View>
        </Card>
      </TouchableOpacity>

      {/* ═══ Media Library Card ═══ */}
      <TouchableOpacity
        onPress={() => navigation.navigate('MediaLibrary')}
        activeOpacity={0.8}
      >
        <Card style={{ marginBottom: SPACING.md, padding: SPACING.lg }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.md }}>
            <View style={{
              width: 44, height: 44, borderRadius: 22,
              backgroundColor: COLORS.pink + '25', alignItems: 'center', justifyContent: 'center',
              marginRight: SPACING.md,
            }}>
              <Icon name="images" size={22} color={COLORS.pink} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: COLORS.white, fontSize: 16, fontWeight: 'bold' }}>Media Library</Text>
              <Text style={{ color: COLORS.textSecondary, fontSize: 12 }}>Photos, videos & files</Text>
            </View>
            <Icon name="forward" size={18} color={COLORS.textMuted} />
          </View>
          <View style={{ flexDirection: 'row', gap: SPACING.sm }}>
            <QuickAction icon="cloud-upload" color={COLORS.pink} label="Upload" onPress={() => navigation.navigate('MediaLibrary')} />
            <QuickAction icon="folder-open" color={COLORS.blue} label="Browse" onPress={() => navigation.navigate('MediaLibrary')} />
            <QuickAction icon="videocam" color={COLORS.purple} label="Videos" onPress={() => navigation.navigate('MainTabs', { screen: 'Videos' })} />
            <QuickAction icon="camera" color={COLORS.cyan} label="Gallery" onPress={() => navigation.navigate('MediaLibrary')} />
          </View>
        </Card>
      </TouchableOpacity>

      {/* ═══ Sync Settings Card ═══ */}
      <TouchableOpacity
        onPress={() => navigation.navigate('StaffSync')}
        activeOpacity={0.8}
      >
        <Card style={{ marginBottom: SPACING.xl, padding: SPACING.lg }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.md }}>
            <View style={{
              width: 44, height: 44, borderRadius: 22,
              backgroundColor: COLORS.cyan + '25', alignItems: 'center', justifyContent: 'center',
              marginRight: SPACING.md,
            }}>
              <Icon name="sync" size={22} color={COLORS.cyan} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: COLORS.white, fontSize: 16, fontWeight: 'bold' }}>Sync Settings</Text>
              <Text style={{ color: COLORS.textSecondary, fontSize: 12 }}>External service integrations</Text>
            </View>
            <Icon name="forward" size={18} color={COLORS.textMuted} />
          </View>
          <View style={{ flexDirection: 'row', gap: SPACING.sm }}>
            <QuickAction icon="logo-wordpress" color={COLORS.blue} label="WordPress" onPress={() => navigation.navigate('StaffSync')} />
            <QuickAction icon="people-circle" color={COLORS.purple} label="Circle" onPress={() => navigation.navigate('StaffSync')} />
            <QuickAction icon="ticket" color={COLORS.orange} label="Eventbrite" onPress={() => navigation.navigate('StaffSync')} />
            <QuickAction icon="calendar" color={COLORS.success} label="Humanitix" onPress={() => navigation.navigate('StaffSync')} />
          </View>
        </Card>
      </TouchableOpacity>

      {/* ═══ ACCESS CONTROL SECTION ═══ */}
      <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold', marginBottom: SPACING.sm }}>
        Access Control
      </Text>
      <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginBottom: SPACING.md }}>
        Manage user roles and platform permissions
      </Text>

      {/* Role Breakdown */}
      <View style={{ flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.md }}>
        {ROLES.map(r => (
          <TouchableOpacity
            key={r}
            onPress={() => setAccessSearch(r === 'member' ? '' : r)}
            style={{
              flex: 1, alignItems: 'center',
              backgroundColor: ROLE_META[r].color + '15',
              borderWidth: 1, borderColor: ROLE_META[r].color + '40',
              borderRadius: RADIUS.lg, paddingVertical: SPACING.md,
            }}
          >
            <Icon name={ROLE_META[r].icon} size={18} color={ROLE_META[r].color} />
            <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: 'bold', marginTop: 4 }}>
              {roleCounts[r]}
            </Text>
            <Text style={{ color: ROLE_META[r].color, fontSize: 10, fontWeight: '600' }}>
              {ROLE_META[r].label}s
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Permissions Reference */}
      <Card style={{ marginBottom: SPACING.md, padding: SPACING.lg }}>
        <Text style={{ color: COLORS.white, fontSize: 14, fontWeight: '700', marginBottom: SPACING.md }}>
          Role Permissions
        </Text>
        {[
          { role: 'admin', perms: 'Everything — billing, plans, sync, members, events, roles, media' },
          { role: 'manager', perms: 'Staff dashboard, events, members, venues, volunteers, door sales' },
          { role: 'volunteer', perms: "Check-in station, tonight's list, event checklist, own volunteer data" },
          { role: 'member', perms: 'Browse events, RSVP, community, shop, profile — public access only' },
        ].map(item => (
          <View key={item.role} style={{ flexDirection: 'row', marginBottom: SPACING.sm }}>
            <View style={{
              width: 28, height: 28, borderRadius: 14,
              backgroundColor: ROLE_META[item.role].color + '25',
              alignItems: 'center', justifyContent: 'center', marginRight: SPACING.sm, marginTop: 2,
            }}>
              <Icon name={ROLE_META[item.role].icon} size={14} color={ROLE_META[item.role].color} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: ROLE_META[item.role].color, fontSize: 12, fontWeight: '700' }}>
                {ROLE_META[item.role].label}
              </Text>
              <Text style={{ color: COLORS.textMuted, fontSize: 11, lineHeight: 16 }}>{item.perms}</Text>
            </View>
          </View>
        ))}
      </Card>

      {/* Member Role Search + List */}
      <SearchBar
        value={accessSearch}
        onChangeText={setAccessSearch}
        placeholder="Search members by name, email, or role..."
      />

      <View style={{ marginTop: SPACING.md }}>
        {accessMembers.slice(0, 15).map((m: any) => {
          const role = m.role || 'member';
          const meta = ROLE_META[role] || ROLE_META.member;
          return (
            <Card key={m.id} style={{ marginBottom: SPACING.sm, padding: SPACING.md }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View style={{
                  width: 36, height: 36, borderRadius: 18,
                  backgroundColor: meta.color + '20', alignItems: 'center', justifyContent: 'center',
                  marginRight: SPACING.md,
                }}>
                  <Icon name={meta.icon} size={16} color={meta.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: COLORS.white, fontSize: 14, fontWeight: '600' }}>
                    {m.full_name || m.name || 'Unnamed'}
                  </Text>
                  <Text style={{ color: COLORS.textMuted, fontSize: 11 }}>{m.email}</Text>
                </View>
                <TouchableOpacity
                  onPress={() => setRolePickerMember(m)}
                  style={{
                    flexDirection: 'row', alignItems: 'center',
                    backgroundColor: meta.color + '20',
                    borderWidth: 1, borderColor: meta.color + '50',
                    borderRadius: RADIUS.pill, paddingHorizontal: SPACING.md, paddingVertical: 6,
                  }}
                >
                  <Text style={{ color: meta.color, fontSize: 12, fontWeight: '700', marginRight: 4 }}>
                    {meta.label}
                  </Text>
                  <Icon name="chevron-down" size={12} color={meta.color} />
                </TouchableOpacity>
              </View>
            </Card>
          );
        })}
        {accessMembers.length > 15 && (
          <TouchableOpacity onPress={() => navigation.navigate('StaffMembers')} style={{ alignItems: 'center', paddingVertical: SPACING.md }}>
            <Text style={{ color: COLORS.secondary, fontSize: 13 }}>
              View all {accessMembers.length} members →
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* ═══ Role Picker Modal ═══ */}
      <Modal visible={!!rolePickerMember} transparent animationType="fade" onRequestClose={() => setRolePickerMember(null)}>
        <TouchableOpacity
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', padding: SPACING.xl }}
          activeOpacity={1}
          onPress={() => setRolePickerMember(null)}
        >
          <TouchableOpacity activeOpacity={1}>
            <Card style={{ padding: SPACING.xl }}>
              <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: 'bold', marginBottom: 4 }}>
                Change Role
              </Text>
              <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginBottom: SPACING.lg }}>
                {rolePickerMember?.full_name || rolePickerMember?.name || rolePickerMember?.email}
              </Text>

              {ROLES.map(r => {
                const meta = ROLE_META[r];
                const isCurrent = (rolePickerMember?.role || 'member') === r;
                return (
                  <TouchableOpacity
                    key={r}
                    disabled={isCurrent}
                    onPress={() => {
                      Alert.alert(
                        'Confirm Role Change',
                        `Change ${rolePickerMember?.full_name || rolePickerMember?.email} to ${meta.label}?`,
                        [
                          { text: 'Cancel', style: 'cancel' },
                          { text: 'Confirm', onPress: () => roleUpdateMutation.mutate({ id: rolePickerMember.id, role: r }) },
                        ]
                      );
                    }}
                    style={{
                      flexDirection: 'row', alignItems: 'center',
                      backgroundColor: isCurrent ? meta.color + '25' : 'rgba(255,255,255,0.04)',
                      borderWidth: 1, borderColor: isCurrent ? meta.color : 'rgba(255,255,255,0.08)',
                      borderRadius: RADIUS.md, padding: SPACING.md, marginBottom: SPACING.sm,
                    }}
                  >
                    <View style={{
                      width: 36, height: 36, borderRadius: 18,
                      backgroundColor: meta.color + '20', alignItems: 'center', justifyContent: 'center',
                      marginRight: SPACING.md,
                    }}>
                      <Icon name={meta.icon} size={18} color={meta.color} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: COLORS.white, fontSize: 15, fontWeight: '600' }}>{meta.label}</Text>
                      <Text style={{ color: COLORS.textMuted, fontSize: 12 }}>{meta.desc}</Text>
                    </View>
                    {isCurrent && <Badge color={meta.color}>Current</Badge>}
                  </TouchableOpacity>
                );
              })}

              <Button title="Cancel" variant="outline" onPress={() => setRolePickerMember(null)} fullWidth style={{ marginTop: SPACING.sm }} />
            </Card>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </ScrollView>
  );
}
