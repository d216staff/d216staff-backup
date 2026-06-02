import React, { useState, useMemo, useCallback } from 'react';
import {
  View, Text, ScrollView, FlatList, TouchableOpacity, Alert, Modal,
  RefreshControl, Switch, Linking, Platform, KeyboardAvoidingView,
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../api/supabase';
import { useAuth } from '../lib/AuthContext';
import { COLORS, SPACING, RADIUS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { PromptModal, PromptConfig } from '../components/ui/PromptModal';
import { HeaderBack, SearchBar, StatsCard, LoadingScreen, TabBar } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';
import Toast from 'react-native-toast-message';
import * as Contacts from 'expo-contacts';

type TabType = 'members' | 'volunteers' | 'tasks';
type RoleType = 'member' | 'volunteer' | 'manager' | 'admin';

const ROLES: RoleType[] = ['member', 'volunteer', 'manager', 'admin'];
const ROLE_COLORS: Record<RoleType, string> = {
  member: COLORS.gray,
  volunteer: COLORS.success,
  manager: COLORS.blue,
  admin: COLORS.warning,
};

const TIERS = ['all', 'online', 'tdh', 'marquee', 'business'];
const TIER_COLORS: Record<string, string> = {
  online: COLORS.tierOnline,
  tdh: COLORS.tierTDH,
  marquee: COLORS.tierMarquee,
  business: COLORS.tierBusiness,
};

export default function StaffPeopleScreen({ navigation, route }: any) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<TabType>('members');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTier, setFilterTier] = useState('all');
  const [filterRoles, setFilterRoles] = useState<RoleType[]>([]);

  // Members form state
  const [showMemberForm, setShowMemberForm] = useState(false);
  const [editingMember, setEditingMember] = useState<any>(null);
  const [memberForm, setMemberForm] = useState({
    name: '', email: '', phone: '',
    membership_tier: '', roles: ['member'] as RoleType[],
    notes: '',
  });
  const [showRoleModal, setShowRoleModal] = useState<string | null>(null); // member ID

  // SMS compose state
  const [showSMSCompose, setShowSMSCompose] = useState<string | null>(null); // member ID
  const [smsTemplateId, setSMSTemplateId] = useState<string | null>(null);
  const [smsMessage, setSMSMessage] = useState('');

  // Queries
  const { data: members = [], isLoading: membersLoading, refetch: refetchMembers } = useQuery({
    queryKey: ['people-members'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('members')
        .select('*')
        .order('created_date', { ascending: false })
        .limit(500);
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!user,
  });

  const { data: smsTemplates = [] } = useQuery({
    queryKey: ['sms-templates'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('sms_templates')
        .select('*')
        .order('category', { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!user,
  });

  const { data: volunteers = [], isLoading: volunteersLoading } = useQuery({
    queryKey: ['all-volunteers'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('volunteers')
        .select('*')
        .order('created_date', { ascending: false })
        .limit(500);
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!user,
  });

  const { data: tasks = [], isLoading: tasksLoading } = useQuery({
    queryKey: ['volunteer-assignments'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('volunteer_assignments')
        .select('*')
        .order('created_date', { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!user,
  });

  // Filters
  const filteredMembers = useMemo(() => {
    return members.filter((m: any) => {
      const matchesSearch = !searchQuery ||
        (m.name?.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (m.email?.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (m.phone?.includes(searchQuery));
      const matchesTier = filterTier === 'all' || m.membership_tier === filterTier;
      const memberRoles = Array.isArray(m.roles) ? m.roles : [m.role || 'member'];
      const matchesRoles = filterRoles.length === 0 || 
        filterRoles.some(r => memberRoles.includes(r));
      return matchesSearch && matchesTier && matchesRoles;
    });
  }, [members, searchQuery, filterTier, filterRoles]);

  // Mutations
  const saveMemberMutation = useMutation({
    mutationFn: async (data: any) => {
      const payload = {
        ...data,
        roles: data.roles,
        role: data.roles?.[0] || 'member', // legacy single-role field
      };
      if (editingMember) {
        const { error } = await supabase
          .from('members')
          .update(payload)
          .eq('id', editingMember.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('members')
          .insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['people-members'] });
      setShowMemberForm(false);
      setEditingMember(null);
      setMemberForm({
        name: '', email: '', phone: '',
        membership_tier: '', roles: ['member'],
        notes: '',
      });
      Toast.show({
        type: 'success',
        text1: editingMember ? 'Member updated' : 'Member created',
        position: 'top',
      });
    },
    onError: (err: any) => {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: err.message,
        position: 'top',
      });
    },
  });

  const deleteMemberMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('members').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['people-members'] });
      Toast.show({
        type: 'success',
        text1: 'Member deleted',
        position: 'top',
      });
    },
  });

  const updateMemberRolesMutation = useMutation({
    mutationFn: async ({ memberId, roles }: { memberId: string; roles: RoleType[] }) => {
      const { error } = await supabase
        .from('members')
        .update({ roles, role: roles?.[0] || 'member' })
        .eq('id', memberId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['people-members'] });
      setShowRoleModal(null);
      Toast.show({
        type: 'success',
        text1: 'Roles updated',
        position: 'top',
      });
    },
  });

  const openNativeSMS = ({ memberId, message }: { memberId: string; message: string }) => {
    const member = members.find((m: any) => m.id === memberId);
    if (!member?.phone) {
      Toast.show({
        type: 'error',
        text1: 'No phone',
        text2: `${member?.name || 'Member'} has no phone number`,
        position: 'top',
      });
      return;
    }
    const encodedMessage = encodeURIComponent(message);
    const smsURL = `sms:${member.phone}?body=${encodedMessage}`;
    Linking.openURL(smsURL).catch(() => {
      Toast.show({
        type: 'error',
        text1: 'Failed to open SMS',
        position: 'top',
      });
    });
    // Close compose after launching native SMS
    setTimeout(() => {
      setShowSMSCompose(null);
      setSMSMessage('');
      setSMSTemplateId(null);
    }, 500);
  };

  const openEditMember = (member: any) => {
    setEditingMember(member);
    setMemberForm({
      name: member.name || '',
      email: member.email || '',
      phone: member.phone || '',
      membership_tier: member.membership_tier || '',
      roles: Array.isArray(member.roles) ? member.roles : [member.role || 'member'],
      notes: member.notes || '',
    });
    setShowMemberForm(true);
  };

  const handleCallMember = (phone: string, name: string) => {
    if (!phone) {
      Alert.alert('No phone number', `${name} has no phone number on file.`);
      return;
    }
    Linking.openURL(`tel:${phone}`);
  };

  const handleSMSMember = (phone: string, name: string) => {
    if (!phone) {
      Alert.alert('No phone number', `${name} has no phone number on file.`);
      return;
    }
    Linking.openURL(`sms:${phone}`);
  };

  if (membersLoading || volunteersLoading || tasksLoading) {
    return <LoadingScreen message="Loading People..." />;
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ flex: 1, backgroundColor: COLORS.background }}
    >
      <ScrollView
        style={{ flex: 1, backgroundColor: COLORS.background }}
        contentContainerStyle={{ paddingBottom: 100 }}
        refreshControl={<RefreshControl refreshing={false} onRefresh={() => { refetchMembers(); }} />}
      >
        <HeaderBack title="People" onBack={() => navigation.goBack()} />

        {/* Tab selector */}
        <TabBar
          tabs={[
            { key: 'members', label: `Members (${filteredMembers.length})` },
            { key: 'volunteers', label: `Volunteers (${volunteers.length})` },
            { key: 'tasks', label: `Tasks (${tasks.length})` },
          ]}
          activeTab={activeTab}
          onTabChange={(tab) => setActiveTab(tab as TabType)}
        />

        {/* Members Tab */}
        {activeTab === 'members' && (
          <>
            <View style={{ paddingHorizontal: SPACING.lg, paddingTop: SPACING.lg }}>
              <Button
                title="+ Add Member"
                onPress={() => {
                  setEditingMember(null);
                  setMemberForm({
                    name: '', email: '', phone: '',
                    membership_tier: '', roles: ['member'],
                    notes: '',
                  });
                  setShowMemberForm(true);
                }}
                fullWidth
                style={{ marginBottom: SPACING.md }}
              />

              <SearchBar
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search members..."
              />

              {/* Tier filter */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={{ marginTop: SPACING.md, marginBottom: SPACING.md }}
              >
                {TIERS.map((tier) => (
                  <TouchableOpacity
                    key={tier}
                    onPress={() => setFilterTier(tier)}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 6,
                      borderRadius: RADIUS.full,
                      backgroundColor: filterTier === tier ? COLORS.primary : COLORS.cardBg,
                      borderWidth: 1,
                      borderColor: filterTier === tier ? COLORS.primary : COLORS.cardBorder,
                      marginRight: 8,
                    }}
                  >
                    <Text
                      style={{
                        color: COLORS.white,
                        fontSize: 12,
                        fontWeight: filterTier === tier ? '600' : '400',
                        textTransform: 'capitalize',
                      }}
                    >
                      {tier}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {/* Role filter */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={{ marginBottom: SPACING.md }}
              >
                {ROLES.map((role) => (
                  <TouchableOpacity
                    key={role}
                    onPress={() => {
                      setFilterRoles((prev) =>
                        prev.includes(role)
                          ? prev.filter((r) => r !== role)
                          : [...prev, role]
                      );
                    }}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 6,
                      borderRadius: RADIUS.full,
                      backgroundColor: filterRoles.includes(role) ? ROLE_COLORS[role] : COLORS.cardBg,
                      borderWidth: 1,
                      borderColor: filterRoles.includes(role) ? ROLE_COLORS[role] : COLORS.cardBorder,
                      marginRight: 8,
                    }}
                  >
                    <Text
                      style={{
                        color: COLORS.white,
                        fontSize: 12,
                        fontWeight: filterRoles.includes(role) ? '600' : '400',
                        textTransform: 'capitalize',
                      }}
                    >
                      {role}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* Members list */}
            <View style={{ paddingHorizontal: SPACING.lg }}>
              {filteredMembers.length === 0 ? (
                <Text style={{ color: COLORS.textMuted, textAlign: 'center', paddingVertical: SPACING.lg }}>
                  No members found
                </Text>
              ) : (
                filteredMembers.map((member: any) => {
                  const memberRoles = Array.isArray(member.roles)
                    ? member.roles
                    : [member.role || 'member'];
                  return (
                    <Card key={member.id} style={{ marginBottom: SPACING.md, padding: SPACING.md }}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <View style={{ flex: 1 }}>
                          <Text style={{ color: COLORS.white, fontSize: 16, fontWeight: 'bold' }}>
                            {member.name || member.full_name || 'Unknown'}
                          </Text>
                          {member.email && (
                            <Text style={{ color: COLORS.textSecondary, fontSize: 12, marginTop: 4 }}>
                              {member.email}
                            </Text>
                          )}
                          {member.phone && (
                            <Text style={{ color: COLORS.textSecondary, fontSize: 12, marginTop: 2 }}>
                              {member.phone}
                            </Text>
                          )}
                          <View style={{ flexDirection: 'row', gap: SPACING.xs, marginTop: SPACING.sm, flexWrap: 'wrap' }}>
                            {member.membership_tier && (
                              <Badge color={TIER_COLORS[member.membership_tier] || COLORS.primary}>
                                {member.membership_tier}
                              </Badge>
                            )}
                            {memberRoles.map((role: RoleType) => (
                              <Badge key={role} color={ROLE_COLORS[role]}>
                                {role}
                              </Badge>
                            ))}
                          </View>
                        </View>
                        <View style={{ gap: 8 }}>
                          {member.phone && (
                            <>
                              <TouchableOpacity
                                onPress={() => handleCallMember(member.phone, member.name)}
                                style={{
                                  width: 36,
                                  height: 36,
                                  borderRadius: 18,
                                  backgroundColor: COLORS.success + '25',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                }}
                              >
                                <Icon name="call" size={16} color={COLORS.success} />
                              </TouchableOpacity>
                              <TouchableOpacity
                                onPress={() => handleSMSMember(member.phone, member.name)}
                                style={{
                                  width: 36,
                                  height: 36,
                                  borderRadius: 18,
                                  backgroundColor: COLORS.blue + '25',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                }}
                              >
                                <Icon name="chatbubble" size={16} color={COLORS.blue} />
                              </TouchableOpacity>
                            </>
                          )}
                        </View>
                      </View>

                      {member.notes && (
                        <Text style={{ color: COLORS.textMuted, fontSize: 12, marginTop: SPACING.sm }}>
                          {member.notes}
                        </Text>
                      )}

                      <View style={{ flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.md, flexWrap: 'wrap' }}>
                        <Button
                          title="Roles"
                          size="sm"
                          variant="outline"
                          onPress={() => setShowRoleModal(member.id)}
                        />
                        {member.phone && (
                          <Button
                            title="SMS"
                            size="sm"
                            variant="outline"
                            onPress={() => {
                              setShowSMSCompose(member.id);
                              setSMSMessage('');
                              setSMSTemplateId(null);
                            }}
                          />
                        )}
                        <Button
                          title="Edit"
                          size="sm"
                          variant="outline"
                          onPress={() => openEditMember(member)}
                        />
                        <Button
                          title="Delete"
                          size="sm"
                          variant="danger"
                          onPress={() =>
                            Alert.alert(
                              'Delete Member',
                              `Delete "${member.name || 'Unknown'}"?`,
                              [
                                { text: 'Cancel', style: 'cancel' },
                                {
                                  text: 'Delete',
                                  style: 'destructive',
                                  onPress: () => deleteMemberMutation.mutate(member.id),
                                },
                              ]
                            )
                          }
                        />
                      </View>
                    </Card>
                  );
                })
              )}
            </View>
          </>
        )}

        {/* Volunteers Tab */}
        {activeTab === 'volunteers' && (
          <View style={{ paddingHorizontal: SPACING.lg, paddingVertical: SPACING.lg }}>
            <Text style={{ color: COLORS.white, fontSize: 16, fontWeight: 'bold', marginBottom: SPACING.md }}>
              Volunteers ({volunteers.length})
            </Text>
            {volunteers.length === 0 ? (
              <Text style={{ color: COLORS.textMuted, textAlign: 'center' }}>
                No volunteers yet
              </Text>
            ) : (
              volunteers.slice(0, 10).map((v: any) => (
                <Card key={v.id} style={{ marginBottom: SPACING.md, padding: SPACING.md }}>
                  <Text style={{ color: COLORS.white, fontSize: 14, fontWeight: 'bold' }}>
                    {v.name || 'Unknown'}
                  </Text>
                  {v.email && (
                    <Text style={{ color: COLORS.textSecondary, fontSize: 12, marginTop: 4 }}>
                      {v.email}
                    </Text>
                  )}
                </Card>
              ))
            )}
          </View>
        )}

        {/* Tasks Tab */}
        {activeTab === 'tasks' && (
          <View style={{ paddingHorizontal: SPACING.lg, paddingVertical: SPACING.lg }}>
            <Text style={{ color: COLORS.white, fontSize: 16, fontWeight: 'bold', marginBottom: SPACING.md }}>
              Task Assignments ({tasks.length})
            </Text>
            {tasks.length === 0 ? (
              <Text style={{ color: COLORS.textMuted, textAlign: 'center' }}>
                No task assignments yet
              </Text>
            ) : (
              tasks.slice(0, 10).map((t: any) => (
                <Card key={t.id} style={{ marginBottom: SPACING.md, padding: SPACING.md }}>
                  <Text style={{ color: COLORS.white, fontSize: 14, fontWeight: 'bold' }}>
                    Task {t.id}
                  </Text>
                  <Text style={{ color: COLORS.textSecondary, fontSize: 12, marginTop: 4 }}>
                    Status: {t.status}
                  </Text>
                </Card>
              ))
            )}
          </View>
        )}
      </ScrollView>

      {/* Member Edit Form Modal */}
      <Modal visible={showMemberForm} animationType="slide" presentationStyle="formSheet">
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1, backgroundColor: COLORS.background }}
        >
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 100 }}
            keyboardShouldPersistTaps="handled"
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.lg }}>
              <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: 'bold' }}>
                {editingMember ? 'Edit Member' : 'New Member'}
              </Text>
              <TouchableOpacity onPress={() => setShowMemberForm(false)}>
                <Icon name="close" size={24} color={COLORS.white} />
              </TouchableOpacity>
            </View>

            <Input
              label="Name"
              value={memberForm.name}
              onChangeText={(v) => setMemberForm({ ...memberForm, name: v })}
              placeholder="Full name"
            />
            <Input
              label="Email"
              value={memberForm.email}
              onChangeText={(v) => setMemberForm({ ...memberForm, email: v })}
              placeholder="email@example.com"
              containerStyle={{ marginTop: SPACING.md }}
            />
            <Input
              label="Phone"
              value={memberForm.phone}
              onChangeText={(v) => setMemberForm({ ...memberForm, phone: v })}
              placeholder="(555) 555-5555"
              containerStyle={{ marginTop: SPACING.md }}
            />
            <Input
              label="Membership Tier"
              value={memberForm.membership_tier}
              onChangeText={(v) => setMemberForm({ ...memberForm, membership_tier: v })}
              placeholder="online, tdh, marquee, business"
              containerStyle={{ marginTop: SPACING.md }}
            />
            <Input
              label="Notes"
              value={memberForm.notes}
              onChangeText={(v) => setMemberForm({ ...memberForm, notes: v })}
              placeholder="Internal notes"
              multiline
              containerStyle={{ marginTop: SPACING.md }}
            />

            <Button
              title={editingMember ? 'Update Member' : 'Create Member'}
              onPress={() => saveMemberMutation.mutate(memberForm)}
              fullWidth
              style={{ marginTop: SPACING.lg }}
              loading={saveMemberMutation.isPending}
            />
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>

      {/* Role Selection Modal */}
      <Modal visible={!!showRoleModal} animationType="slide" transparent>
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setShowRoleModal(null)}
          style={{ flex: 1 }}
        />
        <View style={{
          backgroundColor: COLORS.cardBg,
          borderTopLeftRadius: RADIUS.lg,
          borderTopRightRadius: RADIUS.lg,
          padding: SPACING.lg,
          paddingBottom: 40,
        }}>
          <Text style={{ color: COLORS.white, fontSize: 16, fontWeight: 'bold', marginBottom: SPACING.md }}>
            Select Roles
          </Text>
          {showRoleModal && (() => {
            const member = members.find((m: any) => m.id === showRoleModal);
            const currentRoles = Array.isArray(member?.roles)
              ? member.roles
              : [member?.role || 'member'];
            return (
              <>
                {ROLES.map((role) => (
                  <TouchableOpacity
                    key={role}
                    onPress={() => {
                      const newRoles = currentRoles.includes(role)
                        ? currentRoles.filter((r) => r !== role)
                        : [...currentRoles, role];
                      updateMemberRolesMutation.mutate({
                        memberId: showRoleModal,
                        roles: newRoles as RoleType[],
                      });
                    }}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      paddingVertical: SPACING.md,
                      borderBottomWidth: 1,
                      borderBottomColor: COLORS.cardBorder,
                    }}
                  >
                    <View
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: 6,
                        borderWidth: 2,
                        borderColor: currentRoles.includes(role) ? ROLE_COLORS[role] : COLORS.textMuted,
                        backgroundColor: currentRoles.includes(role) ? ROLE_COLORS[role] : 'transparent',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginRight: SPACING.md,
                      }}
                    >
                      {currentRoles.includes(role) && (
                        <Icon name="checkmark" size={14} color={COLORS.white} />
                      )}
                    </View>
                    <Text
                      style={{
                        color: COLORS.white,
                        fontSize: 14,
                        textTransform: 'capitalize',
                        fontWeight: currentRoles.includes(role) ? '600' : '400',
                      }}
                    >
                      {role}
                    </Text>
                  </TouchableOpacity>
                ))}
                <Button
                  title="Done"
                  onPress={() => setShowRoleModal(null)}
                  fullWidth
                  style={{ marginTop: SPACING.lg }}
                />
              </>
            );
          })()}
        </View>
      </Modal>

      {/* SMS Compose Modal */}
      <Modal visible={!!showSMSCompose} animationType="slide" transparent>
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setShowSMSCompose(null)}
          style={{ flex: 1 }}
        />
        <View style={{
          backgroundColor: COLORS.cardBg,
          borderTopLeftRadius: RADIUS.lg,
          borderTopRightRadius: RADIUS.lg,
          padding: SPACING.lg,
          paddingBottom: 40,
          maxHeight: '80%',
        }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.md }}>
            <Text style={{ color: COLORS.white, fontSize: 16, fontWeight: 'bold' }}>
              Send SMS
            </Text>
            <TouchableOpacity onPress={() => setShowSMSCompose(null)}>
              <Icon name="close" size={20} color={COLORS.white} />
            </TouchableOpacity>
          </View>

          <ScrollView style={{ maxHeight: 400 }}>
            {/* Template selector */}
            <Text style={{ color: COLORS.textSecondary, fontSize: 12, fontWeight: '600', marginBottom: SPACING.sm }}>
              Template
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: SPACING.md }}>
              <TouchableOpacity
                onPress={() => {
                  setSMSTemplateId(null);
                  setSMSMessage('');
                }}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: RADIUS.full,
                  backgroundColor: !smsTemplateId ? COLORS.primary : COLORS.cardBg,
                  borderWidth: 1,
                  borderColor: !smsTemplateId ? COLORS.primary : COLORS.cardBorder,
                  marginRight: 8,
                }}
              >
                <Text style={{ color: COLORS.white, fontSize: 12, fontWeight: !smsTemplateId ? '600' : '400' }}>
                  Custom
                </Text>
              </TouchableOpacity>
              {smsTemplates.map((template: any) => (
                <TouchableOpacity
                  key={template.id}
                  onPress={() => {
                    setSMSTemplateId(template.id);
                    setSMSMessage(template.template_text);
                  }}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    borderRadius: RADIUS.full,
                    backgroundColor: smsTemplateId === template.id ? COLORS.primary : COLORS.cardBg,
                    borderWidth: 1,
                    borderColor: smsTemplateId === template.id ? COLORS.primary : COLORS.cardBorder,
                    marginRight: 8,
                  }}
                >
                  <Text style={{ color: COLORS.white, fontSize: 12, fontWeight: smsTemplateId === template.id ? '600' : '400' }}>
                    {template.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* Message editor */}
            <Input
              label="Message"
              value={smsMessage}
              onChangeText={setSMSMessage}
              placeholder="Type your message..."
              multiline
              style={{ minHeight: 100 }}
            />

            {/* Character count */}
            <Text style={{ color: COLORS.textMuted, fontSize: 11, marginTop: SPACING.sm, marginBottom: SPACING.md }}>
              {smsMessage.length} / 160 characters
            </Text>

            {/* Send button */}
            <Button
              title="Send SMS"
              onPress={() => {
                if (!smsMessage.trim()) {
                  Alert.alert('Empty message', 'Please enter a message');
                  return;
                }
                openNativeSMS({
                  memberId: showSMSCompose!,
                  message: smsMessage,
                });
              }}
              fullWidth
              disabled={!smsMessage.trim()}
            />
          </ScrollView>
        </View>
      </Modal>

      <Toast />
    </KeyboardAvoidingView>
  );
}
