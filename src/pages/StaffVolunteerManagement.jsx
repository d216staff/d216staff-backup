
import React, { useState } from "react";
import { supabase } from "@/api/supabaseClient";
import { useAuth } from "@/lib/AuthContext";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { hasRole } from "@/lib/roles";
import { ArrowLeft, Plus, Edit, Trash2, Users, Clock, Calendar, CheckCircle2, XCircle, Send, AlertCircle, Check } from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { format } from "date-fns";
import BulkMessageDialog from "../components/volunteer/BulkMessageDialog";
import VolunteerHubTabs from "@/components/volunteer/VolunteerHubTabs";

export default function StaffVolunteerManagement() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("roles");
  
  // Role dialog
  const [showRoleDialog, setShowRoleDialog] = useState(false);
  const [editingRole, setEditingRole] = useState(null);
  const [roleForm, setRoleForm] = useState({
    name: "", description: "", category: "during_event", required_skills: "", positions_needed: 1, is_active: true
  });

  // Shift dialog
  const [showShiftDialog, setShowShiftDialog] = useState(false);
  const [editingShift, setEditingShift] = useState(null);
  const [shiftForm, setShiftForm] = useState({
    event_id: "", role_id: "", shift_name: "", start_time: "", end_time: "", 
    positions_available: 1, location: "", special_instructions: ""
  });

  // Assignment dialog
  const [showAssignmentDialog, setShowAssignmentDialog] = useState(false);
  const [assignmentForm, setAssignmentForm] = useState({
    event_id: "", shift_id: "", volunteer_email: "", volunteer_name: "", status: "pending", notes: ""
  });

  const [showBulkMessage, setShowBulkMessage] = useState(false);

  const { user } = useAuth();

  React.useEffect(() => {
    if (user && !hasRole(user, 'manager')) {
      navigate(createPageUrl("StaffDashboard"));
    }
  }, [user]);

  const { data: roles = [] } = useQuery({
    queryKey: ['volunteer-roles'],
    queryFn: async () => {
      const { data } = await supabase.from('volunteer_roles').select('*').order('created_date', { ascending: false });
      return data || [];
    },
    enabled: !!user,
  });

  const { data: shifts = [] } = useQuery({
    queryKey: ['volunteer-shifts'],
    queryFn: async () => {
      const { data } = await supabase.from('volunteer_shifts').select('*').order('start_time', { ascending: false });
      return data || [];
    },
    enabled: !!user,
  });

  const { data: assignments = [] } = useQuery({
    queryKey: ['volunteer-assignments'],
    queryFn: async () => {
      const { data } = await supabase.from('volunteer_assignments').select('*').order('created_date', { ascending: false });
      return data || [];
    },
    enabled: !!user,
  });

  const { data: events = [] } = useQuery({
    queryKey: ['events-for-volunteers'],
    queryFn: async () => {
      const { data } = await supabase.from('events').select('*').order('date', { ascending: false }).limit(50);
      return data || [];
    },
    enabled: !!user,
  });

  // Role Mutations
  const createRoleMutation = useMutation({
    mutationFn: async (data) => {
      const { data: result, error } = await supabase.from('volunteer_roles').insert({
        ...data,
        required_skills: data.required_skills.split(',').map(s => s.trim()).filter(Boolean),
        positions_needed: parseInt(data.positions_needed)
      }).select().single();
      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['volunteer-roles'] });
      setShowRoleDialog(false);
      resetRoleForm();
      toast.success('Role created successfully');
    },
  });

  const updateRoleMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      const { data: result, error } = await supabase.from('volunteer_roles').update({
        ...data,
        required_skills: data.required_skills.split(',').map(s => s.trim()).filter(Boolean),
        positions_needed: parseInt(data.positions_needed)
      }).eq('id', id).select().single();
      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['volunteer-roles'] });
      setShowRoleDialog(false);
      setEditingRole(null);
      resetRoleForm();
      toast.success('Role updated successfully');
    },
  });

  const deleteRoleMutation = useMutation({
    mutationFn: async (id) => {
      const { error } = await supabase.from('volunteer_roles').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['volunteer-roles'] });
      toast.success('Role deleted successfully');
    },
  });

  // Shift Mutations
  const createShiftMutation = useMutation({
    mutationFn: async (data) => {
      const { data: result, error } = await supabase.from('volunteer_shifts').insert({
        ...data,
        positions_available: parseInt(data.positions_available),
        positions_filled: 0
      }).select().single();
      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['volunteer-shifts'] });
      setShowShiftDialog(false);
      resetShiftForm();
      toast.success('Shift created successfully');
    },
  });

  const updateShiftMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      const { data: result, error } = await supabase.from('volunteer_shifts').update({
        ...data,
        positions_available: parseInt(data.positions_available)
      }).eq('id', id).select().single();
      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['volunteer-shifts'] });
      setShowShiftDialog(false);
      setEditingShift(null);
      resetShiftForm();
      toast.success('Shift updated successfully');
    },
  });

  const deleteShiftMutation = useMutation({
    mutationFn: async (id) => {
      const { error } = await supabase.from('volunteer_shifts').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['volunteer-shifts'] });
      toast.success('Shift deleted successfully');
    },
  });

  // Assignment Mutations
  const createAssignmentMutation = useMutation({
    mutationFn: async (data) => {
      const shift = shifts.find(s => s.id === data.shift_id);
      const role = roles.find(r => r.id === shift?.role_id);
      
      const { data: result, error } = await supabase.from('volunteer_assignments').insert({
        ...data,
        role_name: role?.name || "Unknown Role"
      }).select().single();
      if (error) throw error;
      
      // Update shift filled count
      if (shift) {
        await supabase.from('volunteer_shifts').update({
          positions_filled: (shift.positions_filled || 0) + 1
        }).eq('id', shift.id);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['volunteer-assignments'] });
      queryClient.invalidateQueries({ queryKey: ['volunteer-shifts'] });
      setShowAssignmentDialog(false);
      resetAssignmentForm();
      toast.success('Volunteer assigned successfully');
    },
  });

  const updateAssignmentMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      const { data: result, error } = await supabase.from('volunteer_assignments').update(data).eq('id', id).select().single();
      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['volunteer-assignments'] });
      toast.success('Assignment updated successfully');
    },
  });

  const deleteAssignmentMutation = useMutation({
    mutationFn: async (assignment) => {
      await supabase.from('volunteer_assignments').delete().eq('id', assignment.id);
      
      // Update shift filled count
      const shift = shifts.find(s => s.id === assignment.shift_id);
      if (shift && shift.positions_filled > 0) {
        await supabase.from('volunteer_shifts').update({
          positions_filled: shift.positions_filled - 1
        }).eq('id', shift.id);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['volunteer-assignments'] });
      queryClient.invalidateQueries({ queryKey: ['volunteer-shifts'] });
      toast.success('Assignment deleted successfully');
    },
  });

  const sendReminderMutation = useMutation({
    mutationFn: async (assignment) => {
      const event = events.find(e => e.id === assignment.event_id);
      const shift = shifts.find(s => s.id === assignment.shift_id);
      
      await supabase.functions.invoke('send-email', {
        body: {
          type: 'volunteer_reminder',
          data: {
            recipient_email: assignment.volunteer_email,
            user_name: assignment.volunteer_name,
            event_title: event?.title,
            role_name: assignment.role_name,
            shift_start: shift?.start_time,
            shift_end: shift?.end_time,
            shift_location: shift?.location,
            special_instructions: shift?.special_instructions,
          }
        }
      });
      
      await supabase.from('volunteer_assignments').update({
        reminder_sent: true,
        reminder_sent_date: new Date().toISOString()
      }).eq('id', assignment.id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['volunteer-assignments'] });
      toast.success('Reminder sent successfully');
    },
  });

  const sendBulkRemindersMutation = useMutation({
    mutationFn: async () => {
      const confirmedAssignments = assignments.filter(a => a.status === 'confirmed' && !a.reminder_sent);
      let sent = 0;

      for (const assignment of confirmedAssignments) {
        try {
          await sendReminderMutation.mutateAsync(assignment);
          sent++;
        } catch (error) {
          console.error('Failed to send reminder to', assignment.volunteer_email, error);
          toast.error(`Failed to send reminder to ${assignment.volunteer_name}`);
        }
      }

      return sent;
    },
    onSuccess: (count) => {
      queryClient.invalidateQueries({ queryKey: ['volunteer-assignments'] });
      if (count > 0) {
        toast.success(`Sent ${count} reminder(s) successfully`);
      } else {
        toast.info("No confirmed assignments found needing reminders.");
      }
    },
    onError: (error) => {
      console.error("Bulk reminder sending failed:", error);
      toast.error("Failed to send bulk reminders.");
    }
  });

  const resetRoleForm = () => {
    setRoleForm({ name: "", description: "", category: "during_event", required_skills: "", positions_needed: 1, is_active: true });
  };

  const resetShiftForm = () => {
    setShiftForm({ event_id: "", role_id: "", shift_name: "", start_time: "", end_time: "", positions_available: 1, location: "", special_instructions: "" });
  };

  const resetAssignmentForm = () => {
    setAssignmentForm({ event_id: "", shift_id: "", volunteer_email: "", volunteer_name: "", status: "pending", notes: "" });
  };

  const handleAddRole = () => {
    resetRoleForm();
    setEditingRole(null);
    setShowRoleDialog(true);
  };

  const handleEditRole = (role) => {
    setEditingRole(role);
    setRoleForm({
      name: role.name || "",
      description: role.description || "",
      category: role.category || "during_event",
      required_skills: role.required_skills?.join(", ") || "",
      positions_needed: role.positions_needed || 1,
      is_active: role.is_active !== undefined ? role.is_active : true
    });
    setShowRoleDialog(true);
  };

  const handleDeleteRole = (role) => {
    if (window.confirm(`Delete role "${role.name}"?`)) {
      deleteRoleMutation.mutate(role.id);
    }
  };

  const handleAddShift = () => {
    resetShiftForm();
    setEditingShift(null);
    setShowShiftDialog(true);
  };

  const handleEditShift = (shift) => {
    setEditingShift(shift);
    setShiftForm({
      event_id: shift.event_id || "",
      role_id: shift.role_id || "",
      shift_name: shift.shift_name || "",
      start_time: shift.start_time ? new Date(shift.start_time).toISOString().slice(0, 16) : "",
      end_time: shift.end_time ? new Date(shift.end_time).toISOString().slice(0, 16) : "",
      positions_available: shift.positions_available || 1,
      location: shift.location || "",
      special_instructions: shift.special_instructions || ""
    });
    setShowShiftDialog(true);
  };

  const handleDeleteShift = (shift) => {
    if (window.confirm(`Delete this shift?`)) {
      deleteShiftMutation.mutate(shift.id);
    }
  };

  const categoryColors = {
    setup: "bg-blue-600",
    during_event: "bg-green-600",
    breakdown: "bg-orange-600",
    technical: "bg-purple-600",
    hospitality: "bg-pink-600"
  };

  const statusColors = {
    pending: "bg-yellow-600",
    confirmed: "bg-green-600",
    declined: "bg-red-600",
    completed: "bg-blue-600",
    no_show: "bg-gray-600"
  };

  if (!user) return null;

  const confirmedNeedingReminders = assignments.filter(a => 
    a.status === 'confirmed' && !a.reminder_sent
  ).length;

  return (
    <div className="min-h-screen pt-20 p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <Button
            variant="ghost"
            onClick={() => navigate(createPageUrl("StaffDashboard"))}
            className="text-[#727CFF] hover:text-white mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Button>
          <VolunteerHubTabs active="manage" />

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-[#3210FC]/15 flex items-center justify-center">
                <Users className="w-7 h-7 text-[#727CFF]" />
              </div>
              <div>
                <p className="text-[#727CFF]/60 text-sm font-medium tracking-[0.15em] uppercase mb-2">STAFF PORTAL</p>
                <h1 className="d216-heading text-3xl font-bold text-white mb-2">Volunteer Management</h1>
                <p className="text-white/40 text-[15px]">Manage volunteer roles, shifts, and assignments</p>
              </div>
            </div>
            
            <div className="flex gap-2">
              <Button
                onClick={() => setShowBulkMessage(true)}
                className="bg-gradient-to-r from-blue-600 to-cyan-600 text-white"
              >
                <Send className="w-4 h-4 mr-2" />
                Bulk Message
              </Button>
              
              {confirmedNeedingReminders > 0 && (
                <Button
                  onClick={() => sendBulkRemindersMutation.mutate()}
                  disabled={sendBulkRemindersMutation.isPending}
                  className="bg-gradient-to-r from-orange-600 to-red-600 text-white"
                >
                  <AlertCircle className="w-4 h-4 mr-2" />
                  Send {confirmedNeedingReminders} Reminder(s)
                </Button>
              )}
            </div>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="bg-white/[0.04] border border-white/[0.06] rounded-xl p-1">
            <TabsTrigger value="roles" className="rounded-lg data-[state=active]:bg-[#3210FC] data-[state=active]:text-white text-white/40">Roles ({roles.length})</TabsTrigger>
            <TabsTrigger value="shifts" className="rounded-lg data-[state=active]:bg-[#3210FC] data-[state=active]:text-white text-white/40">Shifts ({shifts.length})</TabsTrigger>
            <TabsTrigger value="assignments" className="rounded-lg data-[state=active]:bg-[#3210FC] data-[state=active]:text-white text-white/40">Assignments ({assignments.length})</TabsTrigger>
          </TabsList>

          {/* ROLES TAB */}
          <TabsContent value="roles">
            <div className="mb-4 flex justify-end">
              <Button onClick={handleAddRole} className="bg-gradient-to-r from-green-600 to-emerald-600 text-white">
                <Plus className="w-4 h-4 mr-2" />
                Add Role
              </Button>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {roles.map((role, idx) => (
                <motion.div key={role.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.05 }}>
                  <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent border-white/[0.08] p-5 h-full flex flex-col">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <h3 className="text-lg font-bold text-white mb-1">{role.name}</h3>
                        <Badge className={`${categoryColors[role.category]} text-white capitalize text-xs`}>
                          {role.category.replace('_', ' ')}
                        </Badge>
                      </div>
                      {role.is_active ? (
                        <CheckCircle2 className="w-5 h-5 text-green-500" />
                      ) : (
                        <XCircle className="w-5 h-5 text-red-500" />
                      )}
                    </div>

                    <p className="text-sm text-white/80 mb-3 flex-1">{role.description || "No description"}</p>

                    {role.required_skills?.length > 0 && (
                      <div className="mb-3 text-xs text-[#727CFF]">
                        Skills: {role.required_skills.join(", ")}
                      </div>
                    )}

                    <div className="text-sm text-white/80 mb-3">
                      <Users className="w-4 h-4 inline mr-1 text-[#727CFF]" />
                      {role.positions_needed} position(s) needed
                    </div>

                    <div className="flex gap-2">
                      <Button onClick={() => handleEditRole(role)} variant="outline" size="sm" className="flex-1 border-white/[0.08] text-[#727CFF]">
                        <Edit className="w-3 h-3 mr-1" />
                        Edit
                      </Button>
                      <Button onClick={() => handleDeleteRole(role)} variant="outline" size="sm" className="border-red-500/50 text-red-400">
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  </Card>
                </motion.div>
              ))}
            </div>
          </TabsContent>

          {/* SHIFTS TAB */}
          <TabsContent value="shifts">
            <div className="mb-4 flex justify-end">
              <Button onClick={handleAddShift} className="bg-gradient-to-r from-green-600 to-emerald-600 text-white">
                <Plus className="w-4 h-4 mr-2" />
                Add Shift
              </Button>
            </div>

            <div className="space-y-4">
              {shifts.map((shift, idx) => {
                const event = events.find(e => e.id === shift.event_id);
                const role = roles.find(r => r.id === shift.role_id);
                const isFull = shift.positions_filled >= shift.positions_available;

                return (
                  <motion.div key={shift.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.05 }}>
                    <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent border-white/[0.08] p-5">
                      <div className="flex flex-col md:flex-row gap-4">
                        <div className="flex-1">
                          <div className="flex items-start justify-between mb-2">
                            <h3 className="text-lg font-bold text-white">{shift.shift_name || role?.name}</h3>
                            <Badge className={isFull ? "bg-red-600 text-white" : "bg-green-600 text-white"}>
                              {shift.positions_filled}/{shift.positions_available} filled
                            </Badge>
                          </div>

                          <div className="space-y-2 text-sm text-white/80">
                            <div className="flex items-center gap-2">
                              <Calendar className="w-4 h-4 text-[#727CFF]" />
                              <span>{event?.title || "Unknown Event"}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Clock className="w-4 h-4 text-[#727CFF]" />
                              <span>
                                {format(new Date(shift.start_time), "MMM d, h:mm a")} - {format(new Date(shift.end_time), "h:mm a")}
                              </span>
                            </div>
                            {shift.location && (
                              <div className="text-xs text-[#727CFF]">Location: {shift.location}</div>
                            )}
                          </div>
                        </div>

                        <div className="flex gap-2 items-start">
                          <Button onClick={() => handleEditShift(shift)} variant="outline" size="sm" className="border-white/[0.08] text-[#727CFF]">
                            <Edit className="w-3 h-3 mr-1" />
                            Edit
                          </Button>
                          <Button onClick={() => handleDeleteShift(shift)} variant="outline" size="sm" className="border-red-500/50 text-red-400">
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>
                    </Card>
                  </motion.div>
                );
              })}
            </div>
          </TabsContent>

          {/* ASSIGNMENTS TAB */}
          <TabsContent value="assignments">
            <div className="mb-4 flex justify-end">
              <Button onClick={() => setShowAssignmentDialog(true)} className="bg-gradient-to-r from-green-600 to-emerald-600 text-white">
                <Plus className="w-4 h-4 mr-2" />
                Assign Volunteer
              </Button>
            </div>

            <div className="space-y-4">
              {assignments.map((assignment, idx) => {
                const event = events.find(e => e.id === assignment.event_id);
                const shift = shifts.find(s => s.id === assignment.shift_id);

                return (
                  <motion.div key={assignment.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.05 }}>
                    <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent border-white/[0.08] p-5">
                      <div className="flex flex-col md:flex-row gap-4">
                        <div className="flex-1">
                          <div className="flex items-start justify-between mb-2">
                            <div>
                              <h3 className="text-lg font-bold text-white">{assignment.volunteer_name}</h3>
                              <p className="text-sm text-[#727CFF]">{assignment.volunteer_email}</p>
                            </div>
                            <Badge className={`${statusColors[assignment.status]} text-white capitalize`}>
                              {assignment.status.replace('_', ' ')}
                            </Badge>
                          </div>

                          <div className="space-y-2 text-sm text-white/80">
                            <div><strong>Event:</strong> {event?.title}</div>
                            <div><strong>Role:</strong> {assignment.role_name}</div>
                            {shift && (
                              <div><strong>Time:</strong> {format(new Date(shift.start_time), "MMM d, h:mm a")} - {format(new Date(shift.end_time), "h:mm a")}</div>
                            )}
                            {assignment.reminder_sent && (
                              <div className="flex items-center gap-1.5 text-xs text-green-400">
                                <Check className="w-3 h-3 shrink-0" />
                                <span>Reminder sent {assignment.reminder_sent_date && format(new Date(assignment.reminder_sent_date), "MMM d, h:mm a")}</span>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-col gap-2">
                          <Select
                            value={assignment.status}
                            onValueChange={(value) => updateAssignmentMutation.mutate({ id: assignment.id, data: { status: value, confirmed_date: value === 'confirmed' ? new Date().toISOString() : assignment.confirmed_date } })}
                          >
                            <SelectTrigger className="bg-white/[0.05] border-white/[0.08] text-white text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="pending">Pending</SelectItem>
                              <SelectItem value="confirmed">Confirmed</SelectItem>
                              <SelectItem value="declined">Declined</SelectItem>
                              <SelectItem value="completed">Completed</SelectItem>
                              <SelectItem value="no_show">No Show</SelectItem>
                            </SelectContent>
                          </Select>

                          <Button
                            onClick={() => sendReminderMutation.mutate(assignment)}
                            disabled={sendReminderMutation.isPending}
                            size="sm"
                            variant="outline"
                            className="border-blue-500/50 text-blue-400"
                          >
                            <Send className="w-3 h-3 mr-1" />
                            Remind
                          </Button>

                          <Button
                            onClick={() => {
                              if (window.confirm('Delete this assignment?')) {
                                deleteAssignmentMutation.mutate(assignment);
                              }
                            }}
                            variant="outline"
                            size="sm"
                            className="border-red-500/50 text-red-400"
                          >
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>
                    </Card>
                  </motion.div>
                );
              })}
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Role Dialog */}
      <Dialog open={showRoleDialog} onOpenChange={setShowRoleDialog}>
        <DialogContent className="bg-[#0f0a2e] border-white/[0.08] max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-white text-xl">{editingRole ? 'Edit Role' : 'Add New Role'}</DialogTitle>
          </DialogHeader>
          
          <form onSubmit={(e) => {
            e.preventDefault();
            if (editingRole) {
              updateRoleMutation.mutate({ id: editingRole.id, data: roleForm });
            } else {
              createRoleMutation.mutate(roleForm);
            }
          }} className="space-y-4">
            <div>
              <label className="block text-sm text-[#727CFF] mb-2">Role Name *</label>
              <Input value={roleForm.name} onChange={(e) => setRoleForm({...roleForm, name: e.target.value})} className="bg-white/[0.05] border-white/[0.08] text-white" required />
            </div>

            <div>
              <label className="block text-sm text-[#727CFF] mb-2">Description</label>
              <Textarea value={roleForm.description} onChange={(e) => setRoleForm({...roleForm, description: e.target.value})} className="bg-white/[0.05] border-white/[0.08] text-white" rows={3} />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-[#727CFF] mb-2">Category *</label>
                <Select value={roleForm.category} onValueChange={(value) => setRoleForm({...roleForm, category: value})}>
                  <SelectTrigger className="bg-white/[0.05] border-white/[0.08] text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="setup">Setup</SelectItem>
                    <SelectItem value="during_event">During Event</SelectItem>
                    <SelectItem value="breakdown">Breakdown</SelectItem>
                    <SelectItem value="technical">Technical</SelectItem>
                    <SelectItem value="hospitality">Hospitality</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="block text-sm text-[#727CFF] mb-2">Positions Needed</label>
                <Input type="number" value={roleForm.positions_needed} onChange={(e) => setRoleForm({...roleForm, positions_needed: e.target.value})} className="bg-white/[0.05] border-white/[0.08] text-white" />
              </div>
            </div>

            <div>
              <label className="block text-sm text-[#727CFF] mb-2">Required Skills (comma separated)</label>
              <Input value={roleForm.required_skills} onChange={(e) => setRoleForm({...roleForm, required_skills: e.target.value})} placeholder="Customer service, Event experience" className="bg-white/[0.05] border-white/[0.08] text-white" />
            </div>

            <div className="flex items-center gap-2">
              <input type="checkbox" checked={roleForm.is_active} onChange={(e) => setRoleForm({...roleForm, is_active: e.target.checked})} className="w-4 h-4" />
              <label className="text-sm text-white/80">Role is active</label>
            </div>

            <div className="flex gap-3 pt-4">
              <Button type="button" variant="outline" onClick={() => setShowRoleDialog(false)} className="flex-1 border-white/[0.08] text-[#727CFF]">
                Cancel
              </Button>
              <Button type="submit" className="flex-1 bg-[#3210FC] hover:bg-[#3210FC]/90 text-white">
                {editingRole ? 'Update Role' : 'Create Role'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Shift Dialog */}
      <Dialog open={showShiftDialog} onOpenChange={setShowShiftDialog}>
        <DialogContent className="bg-[#0f0a2e] border-white/[0.08] max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-white text-xl">{editingShift ? 'Edit Shift' : 'Add New Shift'}</DialogTitle>
          </DialogHeader>
          
          <form onSubmit={(e) => {
            e.preventDefault();
            if (editingShift) {
              updateShiftMutation.mutate({ id: editingShift.id, data: shiftForm });
            } else {
              createShiftMutation.mutate(shiftForm);
            }
          }} className="space-y-4">
            <div>
              <label className="block text-sm text-[#727CFF] mb-2">Event *</label>
              <Select value={shiftForm.event_id} onValueChange={(value) => setShiftForm({...shiftForm, event_id: value})}>
                <SelectTrigger className="bg-white/[0.05] border-white/[0.08] text-white">
                  <SelectValue placeholder="Select event..." />
                </SelectTrigger>
                <SelectContent>
                  {events.map(event => (
                    <SelectItem key={event.id} value={event.id}>
                      {event.title} - {format(new Date(event.date), "MMM d, yyyy")}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="block text-sm text-[#727CFF] mb-2">Role *</label>
              <Select value={shiftForm.role_id} onValueChange={(value) => setShiftForm({...shiftForm, role_id: value})}>
                <SelectTrigger className="bg-white/[0.05] border-white/[0.08] text-white">
                  <SelectValue placeholder="Select role..." />
                </SelectTrigger>
                <SelectContent>
                  {roles.filter(r => r.is_active).map(role => (
                    <SelectItem key={role.id} value={role.id}>{role.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="block text-sm text-[#727CFF] mb-2">Shift Name</label>
              <Input value={shiftForm.shift_name} onChange={(e) => setShiftForm({...shiftForm, shift_name: e.target.value})} placeholder="Morning Setup" className="bg-white/[0.05] border-white/[0.08] text-white" />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-[#727CFF] mb-2">Start Time *</label>
                <Input type="datetime-local" value={shiftForm.start_time} onChange={(e) => setShiftForm({...shiftForm, start_time: e.target.value})} className="bg-white/[0.05] border-white/[0.08] text-white" required />
              </div>
              <div>
                <label className="block text-sm text-[#727CFF] mb-2">End Time *</label>
                <Input type="datetime-local" value={shiftForm.end_time} onChange={(e) => setShiftForm({...shiftForm, end_time: e.target.value})} className="bg-white/[0.05] border-white/[0.08] text-white" required />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-[#727CFF] mb-2">Positions Available</label>
                <Input type="number" value={shiftForm.positions_available} onChange={(e) => setShiftForm({...shiftForm, positions_available: e.target.value})} className="bg-white/[0.05] border-white/[0.08] text-white" />
              </div>
              <div>
                <label className="block text-sm text-[#727CFF] mb-2">Location</label>
                <Input value={shiftForm.location} onChange={(e) => setShiftForm({...shiftForm, location: e.target.value})} placeholder="Main entrance" className="bg-white/[0.05] border-white/[0.08] text-white" />
              </div>
            </div>

            <div>
              <label className="block text-sm text-[#727CFF] mb-2">Special Instructions</label>
              <Textarea value={shiftForm.special_instructions} onChange={(e) => setShiftForm({...shiftForm, special_instructions: e.target.value})} className="bg-white/[0.05] border-white/[0.08] text-white" rows={3} />
            </div>

            <div className="flex gap-3 pt-4">
              <Button type="button" variant="outline" onClick={() => setShowShiftDialog(false)} className="flex-1 border-white/[0.08] text-[#727CFF]">
                Cancel
              </Button>
              <Button type="submit" className="flex-1 bg-[#3210FC] hover:bg-[#3210FC]/90 text-white">
                {editingShift ? 'Update Shift' : 'Create Shift'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Assignment Dialog */}
      <Dialog open={showAssignmentDialog} onOpenChange={setShowAssignmentDialog}>
        <DialogContent className="bg-[#0f0a2e] border-white/[0.08] max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-white text-xl">Assign Volunteer</DialogTitle>
          </DialogHeader>
          
          <form onSubmit={(e) => {
            e.preventDefault();
            createAssignmentMutation.mutate(assignmentForm);
          }} className="space-y-4">
            <div>
              <label className="block text-sm text-[#727CFF] mb-2">Event *</label>
              <Select value={assignmentForm.event_id} onValueChange={(value) => {
                setAssignmentForm({...assignmentForm, event_id: value, shift_id: ""});
              }}>
                <SelectTrigger className="bg-white/[0.05] border-white/[0.08] text-white">
                  <SelectValue placeholder="Select event..." />
                </SelectTrigger>
                <SelectContent>
                  {events.map(event => (
                    <SelectItem key={event.id} value={event.id}>
                      {event.title} - {format(new Date(event.date), "MMM d, yyyy")}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="block text-sm text-[#727CFF] mb-2">Shift *</label>
              <Select value={assignmentForm.shift_id} onValueChange={(value) => setAssignmentForm({...assignmentForm, shift_id: value})}>
                <SelectTrigger className="bg-white/[0.05] border-white/[0.08] text-white">
                  <SelectValue placeholder="Select shift..." />
                </SelectTrigger>
                <SelectContent>
                  {shifts.filter(s => s.event_id === assignmentForm.event_id).map(shift => {
                    const role = roles.find(r => r.id === shift.role_id);
                    return (
                      <SelectItem key={shift.id} value={shift.id}>
                        {shift.shift_name || role?.name} - {format(new Date(shift.start_time), "h:mm a")}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="block text-sm text-[#727CFF] mb-2">Volunteer Name *</label>
              <Input value={assignmentForm.volunteer_name} onChange={(e) => setAssignmentForm({...assignmentForm, volunteer_name: e.target.value})} className="bg-white/[0.05] border-white/[0.08] text-white" required />
            </div>

            <div>
              <label className="block text-sm text-[#727CFF] mb-2">Volunteer Email *</label>
              <Input type="email" value={assignmentForm.volunteer_email} onChange={(e) => setAssignmentForm({...assignmentForm, volunteer_email: e.target.value})} className="bg-white/[0.05] border-white/[0.08] text-white" required />
            </div>

            <div>
              <label className="block text-sm text-[#727CFF] mb-2">Notes</label>
              <Textarea value={assignmentForm.notes} onChange={(e) => setAssignmentForm({...assignmentForm, notes: e.target.value})} className="bg-white/[0.05] border-white/[0.08] text-white" rows={2} />
            </div>

            <div className="flex gap-3 pt-4">
              <Button type="button" variant="outline" onClick={() => setShowAssignmentDialog(false)} className="flex-1 border-white/[0.08] text-[#727CFF]">
                Cancel
              </Button>
              <Button type="submit" className="flex-1 bg-[#3210FC] hover:bg-[#3210FC]/90 text-white">
                Assign Volunteer
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <BulkMessageDialog
        isOpen={showBulkMessage}
        onClose={() => setShowBulkMessage(false)}
        events={events}
        roles={roles}
        assignments={assignments}
      />
    </div>
  );
}
