import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, Alert, Modal } from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '../api/base44Client';
import { useAuth } from '../lib/AuthContext';
import { COLORS, SPACING, RADIUS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { HeaderBack, ProgressBar } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';

const CATEGORIES = [
  { key: 'equipment', label: 'Equipment', icon: 'construct' },
  { key: 'breakdown', label: 'Breakdown', icon: 'cube' },
  { key: 'cleaning', label: 'Cleaning', icon: 'brush' },
  { key: 'security', label: 'Security', icon: 'lock' },
  { key: 'other', label: 'Other', icon: 'clipboard' },
];

const DEFAULT_TASKS = [
  { task_name: 'Pause Cameras', task_category: 'equipment', priority: 'high' },
  { task_name: 'Turn off Gallery Lighting', task_category: 'equipment', priority: 'medium' },
  { task_name: 'Turn off Projector & Screen', task_category: 'equipment', priority: 'medium' },
  { task_name: 'Put Away Cameras', task_category: 'breakdown', priority: 'high' },
  { task_name: 'Put Away Chairs', task_category: 'breakdown', priority: 'high' },
  { task_name: 'Move Furniture Back', task_category: 'breakdown', priority: 'high' },
  { task_name: 'Put Away Drinks & Coolers', task_category: 'breakdown', priority: 'medium' },
  { task_name: 'Clean Up Food', task_category: 'cleaning', priority: 'high' },
  { task_name: 'Clean Up Conference Room Table', task_category: 'cleaning', priority: 'high' },
  { task_name: 'Wash Dishes & Wipe Counters', task_category: 'cleaning', priority: 'high' },
  { task_name: 'Turn off Lights', task_category: 'security', priority: 'high' },
  { task_name: 'Lock Up', task_category: 'security', priority: 'high' },
];

export default function StaffChecklistScreen({ navigation }: any) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [showAddTask, setShowAddTask] = useState(false);
  const [taskForm, setTaskForm] = useState({ task_name: '', task_category: 'other', priority: 'medium', notes: '', assigned_volunteer_email: '' });

  const { data: tonightEvent } = useQuery({
    queryKey: ['tonight-event'],
    queryFn: async () => {
      const events = await base44.entities.Event.filter({ is_tonight_list: true });
      return events[0] || null;
    },
    enabled: !!user,
  });

  const { data: tasks = [] } = useQuery({
    queryKey: ['checklist-tasks', tonightEvent?.id],
    queryFn: () => base44.entities.EventChecklistTask.filter({ event_id: tonightEvent.id }),
    enabled: !!tonightEvent,
  });

  const { data: volunteers = [] } = useQuery({
    queryKey: ['event-volunteers', tonightEvent?.id],
    queryFn: () => base44.entities.Volunteer.filter({ event_id: tonightEvent.id }),
    enabled: !!tonightEvent,
  });

  const createTaskMutation = useMutation({
    mutationFn: (data: any) => base44.entities.EventChecklistTask.create({
      ...data,
      event_id: tonightEvent.id,
      is_completed: false,
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['checklist-tasks'] });
      setShowAddTask(false);
      setTaskForm({ task_name: '', task_category: 'other', priority: 'medium', notes: '', assigned_volunteer_email: '' });
      Alert.alert('Task added!');
    },
  });

  const toggleTaskMutation = useMutation({
    mutationFn: ({ id, completed }: any) => base44.entities.EventChecklistTask.update(id, {
      is_completed: completed,
      completed_by: completed ? user?.email : null,
      completed_at: completed ? new Date().toISOString() : null,
    }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['checklist-tasks'] }),
  });

  const deleteTaskMutation = useMutation({
    mutationFn: (id: string) => base44.entities.EventChecklistTask.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['checklist-tasks'] });
      Alert.alert('Task removed');
    },
  });

  const addDefaultTasksMutation = useMutation({
    mutationFn: async () => {
      await Promise.all(
        DEFAULT_TASKS.map((task) =>
          base44.entities.EventChecklistTask.create({ ...task, event_id: tonightEvent.id, is_completed: false })
        )
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['checklist-tasks'] });
      Alert.alert('Default tasks added!');
    },
  });

  if (!tonightEvent) {
    return (
      <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }} contentContainerStyle={{ padding: SPACING.lg }}>
        <HeaderBack title="Event Checklist" onBack={() => navigation.goBack()} />
        <Card style={{ padding: SPACING.xl, alignItems: 'center' }}>
          <Icon name="warning" size={48} color={COLORS.warning || '#FFA500'} />
          <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold', marginTop: SPACING.md, marginBottom: SPACING.sm }}>No Event Selected</Text>
          <Button title="Go to Events" onPress={() => navigation.navigate('StaffEvents')} />
        </Card>
      </ScrollView>
    );
  }

  const completedCount = tasks.filter((t: any) => t.is_completed).length;
  const progress = tasks.length > 0 ? completedCount / tasks.length : 0;

  const groupedTasks: Record<string, any[]> = {};
  CATEGORIES.forEach((cat) => {
    const catTasks = tasks.filter((t: any) => t.task_category === cat.key);
    if (catTasks.length > 0) groupedTasks[cat.key] = catTasks;
  });

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }} contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 100 }}>
      <HeaderBack title="Event Checklist" onBack={() => navigation.goBack()} />

      {/* Progress */}
      <Card variant="purple" style={{ marginBottom: SPACING.lg }}>
        <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold' }}>{tonightEvent.title}</Text>
        <View style={{ marginTop: SPACING.md }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: SPACING.sm }}>
            <Text style={{ color: COLORS.textSecondary, fontSize: 13 }}>Progress</Text>
            <Text style={{ color: COLORS.white, fontSize: 13, fontWeight: '600' }}>{completedCount}/{tasks.length}</Text>
          </View>
          <ProgressBar progress={progress} color={progress === 1 ? COLORS.success : COLORS.primary} />
        </View>
      </Card>

      {/* Actions */}
      <View style={{ flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.lg }}>
        <Button title="+ Add Task" onPress={() => setShowAddTask(true)} style={{ flex: 1 }} />
        {tasks.length === 0 && (
          <Button
            title="Load Default Tasks"
            variant="outline"
            onPress={() => addDefaultTasksMutation.mutate()}
            style={{ flex: 1 }}
          />
        )}
      </View>

      {/* Tasks by Category */}
      {CATEGORIES.map((category) => {
        const catTasks = groupedTasks[category.key];
        if (!catTasks) return null;
        return (
          <View key={category.key} style={{ marginBottom: SPACING.lg }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.sm }}>
              <Icon name={category.icon} size={18} color={COLORS.white} style={{ marginRight: SPACING.xs }} />
              <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: 'bold' }}>
                {category.label}
              </Text>
            </View>
            {catTasks.map((task: any) => (
              <Card key={task.id} style={{ marginBottom: SPACING.sm, padding: SPACING.md }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <TouchableOpacity
                    onPress={() => toggleTaskMutation.mutate({ id: task.id, completed: !task.is_completed })}
                    style={{ marginRight: SPACING.md }}
                  >
                    <Text style={{ fontSize: 24 }}>{task.is_completed ? <Icon name="check-square" size={24} color={COLORS.success} /> : <Icon name="uncheck-square" size={24} color={COLORS.textMuted} />}</Text>
                  </TouchableOpacity>
                  <View style={{ flex: 1 }}>
                    <Text style={{
                      color: task.is_completed ? COLORS.textMuted : COLORS.white,
                      fontWeight: '600',
                      textDecorationLine: task.is_completed ? 'line-through' : 'none',
                    }}>
                      {task.task_name}
                    </Text>
                    {task.assigned_volunteer_email && (
                      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                        <Icon name="person" size={11} color={COLORS.textSecondary} style={{ marginRight: 3 }} />
                        <Text style={{ color: COLORS.textSecondary, fontSize: 11 }}>
                          {task.assigned_volunteer_email}
                        </Text>
                      </View>
                    )}
                    {task.notes && (
                      <Text style={{ color: COLORS.textMuted, fontSize: 11, marginTop: 2 }}>{task.notes}</Text>
                    )}
                    {task.is_completed && task.completed_by && (
                      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                        <Icon name="check" size={11} color={COLORS.success} style={{ marginRight: 3 }} />
                        <Text style={{ color: COLORS.success, fontSize: 11 }}>
                          Done by {task.completed_by}
                        </Text>
                      </View>
                    )}
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACING.xs }}>
                    <Badge color={task.priority === 'high' ? COLORS.error : task.priority === 'medium' ? COLORS.warning : COLORS.textMuted}>
                      {task.priority}
                    </Badge>
                    <TouchableOpacity
                      onPress={() => Alert.alert('Delete Task', 'Remove this task?', [
                        { text: 'Cancel', style: 'cancel' },
                        { text: 'Delete', style: 'destructive', onPress: () => deleteTaskMutation.mutate(task.id) },
                      ])}
                    >
                      <Icon name="delete" size={16} color={COLORS.error} style={{ padding: 4 }} />
                    </TouchableOpacity>
                  </View>
                </View>
              </Card>
            ))}
          </View>
        );
      })}

      {tasks.length === 0 && (
        <Card style={{ padding: SPACING.xl, alignItems: 'center' }}>
          <Icon name="check-square" size={48} color={COLORS.textSecondary} />
          <Text style={{ color: COLORS.white, fontSize: 16, fontWeight: '600', marginTop: SPACING.md }}>No tasks yet</Text>
          <Text style={{ color: COLORS.textSecondary, textAlign: 'center', marginTop: SPACING.sm }}>
            Add tasks or load the default checklist
          </Text>
        </Card>
      )}

      {/* Add Task Modal */}
      <Modal visible={showAddTask} animationType="slide" transparent>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', padding: SPACING.lg }}>
          <Card style={{ padding: SPACING.xl }}>
            <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: 'bold', marginBottom: SPACING.lg }}>Add Task</Text>

            <Input label="Task Name" value={taskForm.task_name} onChangeText={(v: string) => setTaskForm({ ...taskForm, task_name: v })} />

            <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginBottom: SPACING.xs, marginTop: SPACING.md }}>Category</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: SPACING.md }}>
              {CATEGORIES.map((cat) => (
                <TouchableOpacity
                  key={cat.key}
                  onPress={() => setTaskForm({ ...taskForm, task_category: cat.key })}
                  style={{
                    paddingHorizontal: SPACING.md,
                    paddingVertical: SPACING.sm,
                    borderRadius: RADIUS.full,
                    backgroundColor: taskForm.task_category === cat.key ? COLORS.primary : COLORS.primary + '30',
                    marginRight: SPACING.sm,
                  }}
                >
                  <Text style={{ color: COLORS.white }}><Icon name={cat.icon} size={14} color={COLORS.white} /> {cat.label}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginBottom: SPACING.xs }}>Priority</Text>
            <View style={{ flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.md }}>
              {['low', 'medium', 'high'].map((p) => (
                <TouchableOpacity
                  key={p}
                  onPress={() => setTaskForm({ ...taskForm, priority: p })}
                  style={{
                    flex: 1,
                    paddingVertical: SPACING.sm,
                    borderRadius: RADIUS.md,
                    backgroundColor: taskForm.priority === p ? (p === 'high' ? COLORS.error : p === 'medium' ? COLORS.warning : COLORS.textMuted) : COLORS.cardBg,
                    alignItems: 'center',
                  }}
                >
                  <Text style={{ color: COLORS.white, textTransform: 'capitalize' }}>{p}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Input
              label="Notes (optional)"
              value={taskForm.notes}
              onChangeText={(v: string) => setTaskForm({ ...taskForm, notes: v })}
            />

            {volunteers.length > 0 && (
              <>
                <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginBottom: SPACING.xs, marginTop: SPACING.md }}>Assign to Volunteer</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: SPACING.md }}>
                  <TouchableOpacity
                    onPress={() => setTaskForm({ ...taskForm, assigned_volunteer_email: '' })}
                    style={{
                      paddingHorizontal: SPACING.md,
                      paddingVertical: SPACING.sm,
                      borderRadius: RADIUS.full,
                      backgroundColor: !taskForm.assigned_volunteer_email ? COLORS.primary : COLORS.cardBg,
                      marginRight: SPACING.sm,
                    }}
                  >
                    <Text style={{ color: COLORS.white }}>Unassigned</Text>
                  </TouchableOpacity>
                  {volunteers.map((v: any) => (
                    <TouchableOpacity
                      key={v.id}
                      onPress={() => setTaskForm({ ...taskForm, assigned_volunteer_email: v.email })}
                      style={{
                        paddingHorizontal: SPACING.md,
                        paddingVertical: SPACING.sm,
                        borderRadius: RADIUS.full,
                        backgroundColor: taskForm.assigned_volunteer_email === v.email ? COLORS.primary : COLORS.cardBg,
                        marginRight: SPACING.sm,
                      }}
                    >
                      <Text style={{ color: COLORS.white }}>{v.name}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </>
            )}

            <View style={{ flexDirection: 'row', gap: SPACING.md, marginTop: SPACING.lg }}>
              <Button title="Cancel" variant="outline" onPress={() => setShowAddTask(false)} style={{ flex: 1 }} />
              <Button
                title="Add Task"
                onPress={() => {
                  if (!taskForm.task_name) { Alert.alert('Error', 'Task name is required'); return; }
                  createTaskMutation.mutate(taskForm);
                }}
                loading={createTaskMutation.isPending}
                style={{ flex: 1 }}
              />
            </View>
          </Card>
        </View>
      </Modal>
    </ScrollView>
  );
}
