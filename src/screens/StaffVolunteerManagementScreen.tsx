import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert, Modal } from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '../api/base44Client';
import { useAuth } from '../lib/AuthContext';
import { COLORS, SPACING, RADIUS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { HeaderBack, SearchBar, StatsCard, LoadingScreen, TabBar } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';

export default function StaffVolunteerManagementScreen({ navigation }: any) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('roles');
  const [showAddRole, setShowAddRole] = useState(false);
  const [roleForm, setRoleForm] = useState({ name: '', description: '', responsibilities: '' });
  const [showBulkMessage, setShowBulkMessage] = useState(false);
  const [messageForm, setMessageForm] = useState({ subject: '', body: '' });

  const { data: roles = [] } = useQuery({
    queryKey: ['volunteer-roles'],
    queryFn: () => base44.entities.VolunteerRole.list(),
    enabled: !!user,
  });

  const { data: shifts = [] } = useQuery({
    queryKey: ['volunteer-shifts'],
    queryFn: () => base44.entities.VolunteerShift.list(),
    enabled: !!user,
  });

  const { data: assignments = [] } = useQuery({
    queryKey: ['volunteer-assignments'],
    queryFn: () => base44.entities.VolunteerAssignment.list(),
    enabled: !!user,
  });

  const { data: allVolunteers = [] } = useQuery({
    queryKey: ['all-volunteers'],
    queryFn: () => base44.entities.Volunteer.list('-created_date', 500),
    enabled: !!user,
  });

  const createRoleMutation = useMutation({
    mutationFn: (data: any) => base44.entities.VolunteerRole.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['volunteer-roles'] });
      setShowAddRole(false);
      setRoleForm({ name: '', description: '', responsibilities: '' });
      Alert.alert('Role created!');
    },
  });

  const deleteRoleMutation = useMutation({
    mutationFn: (id: string) => base44.entities.VolunteerRole.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['volunteer-roles'] }),
  });

  const sendBulkMessageMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await base44.functions.invoke('sendBulkVolunteerMessage', data);
      return response;
    },
    onSuccess: () => {
      setShowBulkMessage(false);
      setMessageForm({ subject: '', body: '' });
      Alert.alert('Messages sent!');
    },
    onError: (error: any) => Alert.alert('Failed to send', error.message),
  });

  // Get unique volunteer emails
  const uniqueVolunteers = allVolunteers.reduce((acc: any[], v: any) => {
    if (!acc.find((a: any) => a.email === v.email)) acc.push(v);
    return acc;
  }, []);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }} contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 100 }}>
      <HeaderBack title="Volunteer Management" onBack={() => navigation.goBack()} />

      <View style={{ flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.lg }}>
        <StatsCard title="Roles" value={roles.length} color={COLORS.purple} />
        <StatsCard title="Shifts" value={shifts.length} color={COLORS.blue} />
        <StatsCard title="Volunteers" value={uniqueVolunteers.length} subtitle="unique" color={COLORS.success} />
      </View>

      <TabBar
        tabs={[
          { key: 'roles', label: 'Roles' },
          { key: 'volunteers', label: 'All Volunteers' },
          { key: 'messaging', label: 'Messaging' },
        ]}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      {activeTab === 'roles' && (
        <View style={{ marginTop: SPACING.lg }}>
          <Button title="+ Add Role" onPress={() => setShowAddRole(true)} style={{ marginBottom: SPACING.lg }} />

          {roles.length === 0 ? (
            <Card style={{ padding: SPACING.xl, alignItems: 'center' }}>
              <Icon name="happy" size={48} color={COLORS.textSecondary} />
              <Text style={{ color: COLORS.white, fontSize: 16, marginTop: SPACING.md }}>No roles defined yet</Text>
            </Card>
          ) : (
            roles.map((role: any) => (
              <Card key={role.id} style={{ marginBottom: SPACING.md, padding: SPACING.md }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: COLORS.white, fontSize: 17, fontWeight: 'bold' }}>{role.name}</Text>
                    {role.description && (
                      <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginTop: SPACING.xs }}>{role.description}</Text>
                    )}
                    {role.responsibilities && (
                      <Text style={{ color: COLORS.textMuted, fontSize: 12, marginTop: SPACING.xs }}>
                        Responsibilities: {role.responsibilities}
                      </Text>
                    )}
                  </View>
                  <TouchableOpacity onPress={() => Alert.alert('Delete Role', 'Remove this role?', [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Delete', style: 'destructive', onPress: () => deleteRoleMutation.mutate(role.id) },
                  ])}>
                    <Icon name="delete" size={16} color={COLORS.error} style={{ padding: 4 }} />
                  </TouchableOpacity>
                </View>
              </Card>
            ))
          )}
        </View>
      )}

      {activeTab === 'volunteers' && (
        <View style={{ marginTop: SPACING.lg }}>
          <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: 'bold', marginBottom: SPACING.md }}>
            All Volunteers ({uniqueVolunteers.length})
          </Text>
          {uniqueVolunteers.map((v: any) => {
            const eventCount = allVolunteers.filter((av: any) => av.email === v.email).length;
            return (
              <Card key={v.id} style={{ marginBottom: SPACING.sm, padding: SPACING.md }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <View>
                    <Text style={{ color: COLORS.white, fontWeight: '600' }}>{v.name}</Text>
                    <Text style={{ color: COLORS.textSecondary, fontSize: 12 }}>{v.email}</Text>
                  </View>
                  <Badge color={COLORS.purple}>{eventCount} event{eventCount !== 1 ? 's' : ''}</Badge>
                </View>
              </Card>
            );
          })}
        </View>
      )}

      {activeTab === 'messaging' && (
        <View style={{ marginTop: SPACING.lg }}>
          <Card style={{ padding: SPACING.lg, marginBottom: SPACING.lg }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.sm }}>
              <Icon name="mail" size={18} color={COLORS.white} style={{ marginRight: SPACING.xs }} />
              <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: 'bold' }}>
                Bulk Volunteer Messaging
              </Text>
            </View>
            <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginBottom: SPACING.lg }}>
              Send a message to all {uniqueVolunteers.length} unique volunteers
            </Text>
            <Button title="Compose Message" onPress={() => setShowBulkMessage(true)} />
          </Card>
        </View>
      )}

      {/* Add Role Modal */}
      <Modal visible={showAddRole} animationType="slide" transparent>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', padding: SPACING.lg }}>
          <Card style={{ padding: SPACING.xl }}>
            <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold', marginBottom: SPACING.lg }}>Add Volunteer Role</Text>
            <Input label="Role Name" value={roleForm.name} onChangeText={(v: string) => setRoleForm({ ...roleForm, name: v })} />
            <Input label="Description" value={roleForm.description} onChangeText={(v: string) => setRoleForm({ ...roleForm, description: v })} style={{ marginTop: SPACING.md }} />
            <Input label="Responsibilities" value={roleForm.responsibilities} onChangeText={(v: string) => setRoleForm({ ...roleForm, responsibilities: v })} multiline style={{ marginTop: SPACING.md }} />
            <View style={{ flexDirection: 'row', gap: SPACING.md, marginTop: SPACING.xl }}>
              <Button title="Cancel" variant="outline" onPress={() => setShowAddRole(false)} style={{ flex: 1 }} />
              <Button
                title="Create"
                onPress={() => {
                  if (!roleForm.name) { Alert.alert('Error', 'Role name required'); return; }
                  createRoleMutation.mutate(roleForm);
                }}
                loading={createRoleMutation.isPending}
                style={{ flex: 1 }}
              />
            </View>
          </Card>
        </View>
      </Modal>

      {/* Bulk Message Modal */}
      <Modal visible={showBulkMessage} animationType="slide" transparent>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', padding: SPACING.lg }}>
          <Card style={{ padding: SPACING.xl }}>
            <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold', marginBottom: SPACING.lg }}>Send Bulk Message</Text>
            <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginBottom: SPACING.md }}>
              This will send to {uniqueVolunteers.length} volunteers
            </Text>
            <Input label="Subject" value={messageForm.subject} onChangeText={(v: string) => setMessageForm({ ...messageForm, subject: v })} />
            <Input label="Message" value={messageForm.body} onChangeText={(v: string) => setMessageForm({ ...messageForm, body: v })} multiline style={{ marginTop: SPACING.md }} />
            <View style={{ flexDirection: 'row', gap: SPACING.md, marginTop: SPACING.xl }}>
              <Button title="Cancel" variant="outline" onPress={() => setShowBulkMessage(false)} style={{ flex: 1 }} />
              <Button
                title="Send"
                onPress={() => {
                  if (!messageForm.subject || !messageForm.body) { Alert.alert('Error', 'Subject and message required'); return; }
                  sendBulkMessageMutation.mutate({
                    emails: uniqueVolunteers.map((v: any) => v.email),
                    subject: messageForm.subject,
                    body: messageForm.body,
                  });
                }}
                loading={sendBulkMessageMutation.isPending}
                style={{ flex: 1 }}
              />
            </View>
          </Card>
        </View>
      </Modal>
    </ScrollView>
  );
}
