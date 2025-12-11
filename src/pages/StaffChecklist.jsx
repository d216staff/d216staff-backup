import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { 
  ArrowLeft, Plus, CheckSquare, Square, Trash2, 
  AlertCircle, User, Clock, CheckCircle2, Edit
} from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";

export default function StaffChecklist() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showAddTask, setShowAddTask] = useState(false);
  const [editingTask, setEditingTask] = useState(null);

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

  const { data: tonightEvent } = useQuery({
    queryKey: ['tonight-event'],
    queryFn: async () => {
      const events = await base44.entities.Event.filter({ is_tonight_list: true });
      return events[0] || null;
    },
    initialData: null,
  });

  const { data: tasks } = useQuery({
    queryKey: ['checklist-tasks', tonightEvent?.id],
    queryFn: () => base44.entities.EventChecklistTask.filter({ event_id: tonightEvent.id }),
    initialData: [],
    enabled: !!tonightEvent,
  });

  const { data: volunteers } = useQuery({
    queryKey: ['event-volunteers', tonightEvent?.id],
    queryFn: () => base44.entities.Volunteer.filter({ event_id: tonightEvent.id }),
    initialData: [],
    enabled: !!tonightEvent,
  });

  const createTaskMutation = useMutation({
    mutationFn: (data) => base44.entities.EventChecklistTask.create({
      ...data,
      event_id: tonightEvent.id,
      is_completed: false
    }),
    onSuccess: async (task) => {
      queryClient.invalidateQueries({ queryKey: ['checklist-tasks'] });
      setShowAddTask(false);
      setEditingTask(null); // Clear editing task state
      toast.success('Task added!');
      
      // Send notification if assigned to volunteer
      if (task.assigned_volunteer_email) {
        await base44.entities.Notification.create({
          user_email: task.assigned_volunteer_email,
          title: "Task Assigned",
          message: `You've been assigned: ${task.task_name}`,
          type: "event"
        });
      }
    },
  });

  const addDefaultTasksMutation = useMutation({
    mutationFn: async () => {
      const defaultTasks = [
        // Setup
        { task_name: "Set up tables and chairs", task_category: "setup", priority: "high" },
        { task_name: "Test AV equipment and microphones", task_category: "setup", priority: "high" },
        { task_name: "Set up registration/check-in table", task_category: "setup", priority: "high" },
        { task_name: "Place signage and directional signs", task_category: "setup", priority: "medium" },
        { task_name: "Set up bar area and refreshments", task_category: "setup", priority: "medium" },
        { task_name: "Arrange lighting and ambiance", task_category: "setup", priority: "medium" },
        
        // Breakdown
        { task_name: "Break down tables and chairs", task_category: "breakdown", priority: "high" },
        { task_name: "Pack up AV equipment", task_category: "breakdown", priority: "high" },
        { task_name: "Remove all signage", task_category: "breakdown", priority: "medium" },
        { task_name: "Pack up bar supplies", task_category: "breakdown", priority: "medium" },
        { task_name: "Return furniture to storage", task_category: "breakdown", priority: "medium" },
        
        // Cleaning
        { task_name: "Sweep and mop floors", task_category: "cleaning", priority: "high" },
        { task_name: "Clean bathrooms", task_category: "cleaning", priority: "high" },
        { task_name: "Wipe down tables and surfaces", task_category: "cleaning", priority: "high" },
        { task_name: "Empty all trash bins", task_category: "cleaning", priority: "high" },
        { task_name: "Clean bar area and counters", task_category: "cleaning", priority: "medium" },
        { task_name: "Vacuum carpeted areas", task_category: "cleaning", priority: "medium" },
        { task_name: "Clean windows and glass doors", task_category: "cleaning", priority: "low" },
        
        // Equipment
        { task_name: "Count and inventory AV equipment", task_category: "equipment", priority: "high" },
        { task_name: "Check all equipment for damage", task_category: "equipment", priority: "high" },
        { task_name: "Charge all batteries and devices", task_category: "equipment", priority: "medium" },
        { task_name: "Coil and store cables properly", task_category: "equipment", priority: "medium" },
        { task_name: "Return rented equipment", task_category: "equipment", priority: "medium" },
        
        // Security
        { task_name: "Final walkthrough of all rooms", task_category: "security", priority: "high" },
        { task_name: "Lock all doors and windows", task_category: "security", priority: "high" },
        { task_name: "Set security alarm", task_category: "security", priority: "high" },
        { task_name: "Turn off all lights", task_category: "security", priority: "high" },
        { task_name: "Check that all exits are secure", task_category: "security", priority: "medium" },
        { task_name: "Verify HVAC settings", task_category: "security", priority: "low" },
      ];

      const promises = defaultTasks.map(task => 
        base44.entities.EventChecklistTask.create({
          ...task,
          event_id: tonightEvent.id,
          is_completed: false
        })
      );

      await Promise.all(promises);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['checklist-tasks'] });
      toast.success('Default tasks added!');
    },
    onError: (error) => {
      toast.error(`Failed to add tasks: ${error.message}`);
    }
  });

  const updateTaskMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.EventChecklistTask.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['checklist-tasks'] });
      setShowAddTask(false);
      setEditingTask(null); // Clear editing task state
      toast.success('Task updated!');
    },
  });

  const deleteTaskMutation = useMutation({
    mutationFn: (id) => base44.entities.EventChecklistTask.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['checklist-tasks'] });
      toast.success('Task deleted!');
    },
  });

  const handleToggleComplete = async (task) => {
    const isCompleting = !task.is_completed;
    await updateTaskMutation.mutateAsync({
      id: task.id,
      data: {
        is_completed: isCompleting,
        completed_at: isCompleting ? new Date().toISOString() : null,
        completed_by: isCompleting ? user.full_name : null
      }
    });

    // Notify volunteer if task completed
    if (isCompleting && task.assigned_volunteer_email) {
      await base44.entities.Notification.create({
        user_email: task.assigned_volunteer_email,
        title: "Task Completed",
        message: `Your task "${task.task_name}" has been marked as complete!`,
        type: "event"
      });
    }
  };

  const handleSubmitTask = (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const volunteerEmail = formData.get('assigned_volunteer');
    const volunteer = volunteers.find(v => v.email === volunteerEmail);

    const data = {
      task_name: formData.get('task_name'),
      task_category: formData.get('task_category'),
      priority: formData.get('priority'),
      assigned_volunteer_email: volunteerEmail || null,
      assigned_volunteer_name: volunteer?.name || null,
      notes: formData.get('notes') || null
    };

    if (editingTask) {
      updateTaskMutation.mutate({ id: editingTask.id, data });
    } else {
      createTaskMutation.mutate(data);
    }
  };

  if (!user) {
    return null;
  }

  if (!tonightEvent) {
    return (
      <div className="min-h-screen p-6">
        <div className="max-w-4xl mx-auto">
          <Button
            variant="ghost"
            onClick={() => navigate(createPageUrl("StaffDashboard"))}
            className="text-[#727CFF] hover:text-white mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Button>
          <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent border-[#3210FC]/50 p-12 text-center">
            <AlertCircle className="w-16 h-16 text-[#727CFF] mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-white mb-3">No Event Selected</h2>
            <p className="text-[#727CFF] mb-6">
              Please select an event as "Tonight's List" to manage the checklist
            </p>
            <Button 
              onClick={() => navigate(createPageUrl("StaffEvents"))}
              className="bg-[#3210FC] hover:bg-[#3210FC]/90 text-white"
            >
              Go to Event Management
            </Button>
          </Card>
        </div>
      </div>
    );
  }

  const categories = ['setup', 'breakdown', 'cleaning', 'equipment', 'security'];
  const tasksByCategory = categories.map(cat => ({
    category: cat,
    tasks: tasks.filter(t => t.task_category === cat)
  }));

  const completedCount = tasks.filter(t => t.is_completed).length;
  const totalCount = tasks.length;
  const progress = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;

  return (
    <div className="min-h-screen pt-20 p-4 md:p-6">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <Button
            variant="ghost"
            onClick={() => navigate(createPageUrl("StaffDashboard"))}
            className="text-[#727CFF] hover:text-white mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Button>
          <h1 className="text-3xl font-bold text-white mb-2">Event Checklist</h1>
          <p className="text-[#727CFF]">{tonightEvent.title}</p>
        </div>

        {/* Progress Card */}
        <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent border-[#3210FC]/50 p-6 mb-6">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h3 className="text-xl font-bold text-white">Progress</h3>
              <p className="text-[#727CFF] text-sm">
                {completedCount} of {totalCount} tasks completed
              </p>
            </div>
            <div className="text-right">
              <div className="text-3xl font-bold text-white">{Math.round(progress)}%</div>
              <CheckCircle2 className="w-6 h-6 text-green-400 mx-auto mt-1" />
            </div>
          </div>
          <div className="w-full bg-[#3210FC]/20 rounded-full h-3">
            <motion.div 
              className="bg-gradient-to-r from-[#3210FC] to-green-500 h-3 rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.5 }}
            />
          </div>
        </Card>

        {/* Action Buttons */}
        <div className="flex gap-3 mb-6">
          <Button
            onClick={() => {
              setEditingTask(null);
              setShowAddTask(true);
            }}
            className="flex-1 bg-[#3210FC] hover:bg-[#3210FC]/90 text-white"
          >
            <Plus className="w-5 h-5 mr-2" />
            Add Task
          </Button>
          {tasks.length === 0 && (
            <Button
              onClick={() => addDefaultTasksMutation.mutate()}
              disabled={addDefaultTasksMutation.isPending}
              variant="outline"
              className="flex-1 border-[#3210FC]/50 text-[#727CFF]"
            >
              <CheckSquare className="w-5 h-5 mr-2" />
              {addDefaultTasksMutation.isPending ? 'Adding...' : 'Add Default Tasks'}
            </Button>
          )}
        </div>

        {/* Tasks by Category */}
        {tasksByCategory.map((group) => {
          if (group.tasks.length === 0) return null;
          return (
            <div key={group.category} className="mb-6">
              <h2 className="text-xl font-bold text-white mb-3 capitalize flex items-center gap-2">
                <CheckSquare className="w-5 h-5" />
                {group.category} ({group.tasks.length})
              </h2>
              <div className="space-y-3">
                {group.tasks.map((task, index) => (
                  <motion.div
                    key={task.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.02 }}
                  >
                    <Card className={`p-4 border-2 transition-all ${
                      task.is_completed 
                        ? 'bg-green-900/20 border-green-700/50 opacity-75' 
                        : 'bg-gradient-to-br from-[#3210FC]/20 to-transparent border-[#3210FC]/50 hover:border-[#3210FC]'
                    }`}>
                      <div className="flex items-start gap-3">
                        <button
                          onClick={() => handleToggleComplete(task)}
                          className="mt-1"
                        >
                          {task.is_completed ? (
                            <CheckSquare className="w-6 h-6 text-green-400" />
                          ) : (
                            <Square className="w-6 h-6 text-[#727CFF]" />
                          )}
                        </button>
                        
                        <div className="flex-1">
                          <div className="flex items-start justify-between mb-2">
                            <div className="flex-1">
                              <h3 className={`text-lg font-semibold ${
                                task.is_completed ? 'text-gray-400 line-through' : 'text-white'
                              }`}>
                                {task.task_name}
                              </h3>
                              {task.notes && (
                                <p className="text-[#727CFF] text-sm mt-1">{task.notes}</p>
                              )}
                            </div>
                            <div className="flex items-center gap-2">
                              {task.priority === 'high' && (
                                <Badge className="bg-red-600 text-white">High</Badge>
                              )}
                              {task.priority === 'medium' && (
                                <Badge className="bg-yellow-600 text-white">Med</Badge>
                              )}
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setEditingTask(task);
                                  setShowAddTask(true);
                                }}
                                className="border-[#3210FC]/50 text-[#727CFF]"
                              >
                                <Edit className="w-4 h-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => {
                                  if (window.confirm('Are you sure you want to delete this task?')) {
                                    deleteTaskMutation.mutate(task.id);
                                  }
                                }}
                                className="text-red-400 hover:text-red-300"
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                          
                          {task.assigned_volunteer_name && (
                            <div className="flex items-center gap-2 text-sm text-[#FEFEFE] bg-[#3210FC]/10 rounded px-3 py-1 w-fit">
                              <User className="w-4 h-4 text-[#727CFF]" />
                              {task.assigned_volunteer_name}
                            </div>
                          )}
                          
                          {task.is_completed && task.completed_by && (
                            <div className="flex items-center gap-2 text-sm text-green-400 mt-2">
                              <Clock className="w-4 h-4" />
                              Completed by {task.completed_by}
                            </div>
                          )}
                        </div>
                      </div>
                    </Card>
                  </motion.div>
                ))}
              </div>
            </div>
          );
        })}

        {tasks.length === 0 && (
          <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent border-[#3210FC]/50 p-12 text-center">
            <CheckSquare className="w-16 h-16 text-[#727CFF] mx-auto mb-4 opacity-50" />
            <p className="text-[#FEFEFE]">No tasks yet</p>
            <p className="text-[#727CFF] text-sm">Add tasks to start your event checklist</p>
          </Card>
        )}

        {/* Add/Edit Task Dialog */}
        <Dialog open={showAddTask} onOpenChange={(open) => {
          setShowAddTask(open);
          if (!open) setEditingTask(null); // Clear editingTask when dialog closes
        }}>
          <DialogContent className="bg-[#20124D] border-[#3210FC]/50">
            <DialogHeader>
              <DialogTitle className="text-white">
                {editingTask ? 'Edit Task' : 'Add Checklist Task'}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmitTask} className="space-y-4">
              <div>
                <label className="block text-sm text-[#727CFF] mb-2">Task Name *</label>
                <Input
                  name="task_name"
                  defaultValue={editingTask?.task_name || ''}
                  placeholder="e.g., Set up chairs"
                  className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white"
                  required
                />
              </div>

              <div>
                <label className="block text-sm text-[#727CFF] mb-2">Category *</label>
                <Select name="task_category" defaultValue={editingTask?.task_category || "setup"} required>
                  <SelectTrigger className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="setup">Setup</SelectItem>
                    <SelectItem value="breakdown">Breakdown</SelectItem>
                    <SelectItem value="cleaning">Cleaning</SelectItem>
                    <SelectItem value="equipment">Equipment</SelectItem>
                    <SelectItem value="security">Security</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="block text-sm text-[#727CFF] mb-2">Priority *</label>
                <Select name="priority" defaultValue={editingTask?.priority || "medium"} required>
                  <SelectTrigger className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="block text-sm text-[#727CFF] mb-2">Assign to Volunteer</label>
                <Select name="assigned_volunteer" defaultValue={editingTask?.assigned_volunteer_email || ""}>
                  <SelectTrigger className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white">
                    <SelectValue placeholder="Select volunteer..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={null}>Unassigned</SelectItem> {/* Use empty string for unassigned */}
                    {volunteers.map(v => (
                      <SelectItem key={v.id} value={v.email}>
                        {v.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="block text-sm text-[#727CFF] mb-2">Notes</label>
                <Textarea
                  name="notes"
                  defaultValue={editingTask?.notes || ''}
                  placeholder="Additional details..."
                  className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white"
                  rows={3}
                />
              </div>

              <Button type="submit" className="w-full bg-[#3210FC] hover:bg-[#3210FC]/90 text-white">
                {editingTask ? 'Update Task' : 'Add Task'}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}