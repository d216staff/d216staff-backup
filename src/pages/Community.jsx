import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MessageCircle, Send, Users, Hash, Shield, Trash2 } from "lucide-react";
import { format } from "date-fns";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { toast } from "sonner";

export default function Community() {
  const [selectedChannel, setSelectedChannel] = useState("general");
  const [newMessage, setNewMessage] = useState("");
  const navigate = useNavigate();
  
  const queryClient = useQueryClient();

  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: () => base44.auth.me().catch(() => null),
  });

  const { data: messages, isLoading } = useQuery({
    queryKey: ['messages', selectedChannel],
    queryFn: () => base44.entities.ChatMessage.filter({ channel: selectedChannel }, "-created_date", 50),
    initialData: [],
    enabled: !!user,
    refetchInterval: 5000, // Refresh every 5 seconds
  });

  const sendMessageMutation = useMutation({
    mutationFn: (messageData) => base44.entities.ChatMessage.create(messageData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['messages', selectedChannel] });
      setNewMessage("");
    },
  });

  const deleteMessageMutation = useMutation({
    mutationFn: (id) => base44.entities.ChatMessage.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['messages', selectedChannel] });
      toast.success('Message deleted');
    },
  });

  const handleSendMessage = () => {
    if (!newMessage.trim() || !user) return;
    
    sendMessageMutation.mutate({
      message: newMessage,
      user_email: user.email,
      user_name: user.full_name,
      channel: selectedChannel
    });
  };

  const isAdmin = user?.role === 'admin';

  const channels = [
    { id: "general", name: "General", icon: Hash },
    { id: "events", name: "Events", icon: Hash },
    { id: "research", name: "Research", icon: Hash },
    { id: "integration", name: "Integration", icon: Hash },
    { id: "local_meetups", name: "Meetups", icon: Hash },
  ];

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/50 p-8 text-center max-w-md">
          <Shield className="w-16 h-16 text-[#3210FC] mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-white mb-2">Members Only</h1>
          <p className="text-[#727CFF] mb-6">
            Join the private District216 community to participate in members-only discussions, forums, and Q&As.
          </p>
          <div className="space-y-3">
            <button
              onClick={() => base44.auth.redirectToLogin(window.location.pathname)}
              className="w-full bg-gradient-to-r from-[#3210FC] to-[#727CFF] hover:from-[#2808d4] hover:to-[#5a6ce6] text-white py-3 rounded-lg font-medium transition-all"
            >
              Sign In
            </button>
            <button
              onClick={() => navigate(createPageUrl("Memberships"))}
              className="w-full border border-[#3210FC] text-[#727CFF] hover:bg-[#3210FC]/10 py-3 rounded-lg font-medium transition-all"
            >
              Become a Member
            </button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100vh-10rem)]">
      {/* Header */}
      <div className="px-4 pt-6 pb-4 flex-shrink-0">
        <h1 className="text-2xl font-bold text-white mb-2 flex items-center gap-2">
          <MessageCircle className="w-7 h-7 text-[#3210FC]" />
          Community Chat
        </h1>
        <p className="text-[#FEFEFE] text-sm">
          Connect with fellow members
        </p>
      </div>

      {/* Channel Selector */}
      <div className="px-4 mb-4 flex-shrink-0 overflow-x-auto">
        <Tabs value={selectedChannel} onValueChange={setSelectedChannel}>
          <TabsList className="bg-[#3210FC]/20 border border-[#3210FC]/50 w-full justify-start">
            {channels.map(channel => (
              <TabsTrigger 
                key={channel.id} 
                value={channel.id} 
                className="text-xs flex items-center gap-1 data-[state=active]:bg-[#3210FC] data-[state=active]:text-white text-[#727CFF]"
              >
                <channel.icon className="w-3 h-3" />
                {channel.name}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 space-y-3 mb-4">
        {messages.map((message, index) => (
          <motion.div
            key={message.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.02 }}
          >
            <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/50 p-3">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#3210FC] to-[#727CFF] flex items-center justify-center flex-shrink-0">
                  <span className="text-white text-xs font-bold">
                    {message.user_name?.charAt(0).toUpperCase()}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline gap-2 mb-1">
                    <span className="font-semibold text-white text-sm">{message.user_name}</span>
                    <span className="text-xs text-[#727CFF]">
                      {format(new Date(message.created_date), "h:mm a")}
                    </span>
                  </div>
                  <p className="text-sm text-[#FEFEFE] break-words">{message.message}</p>
                </div>
                
                {isAdmin && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      if (confirm('Delete this message?')) {
                        deleteMessageMutation.mutate(message.id);
                      }
                    }}
                    className="text-red-400 hover:bg-red-500/10 h-8 w-8 p-0 flex-shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                )}
              </div>
            </Card>
          </motion.div>
        ))}

        {messages.length === 0 && !isLoading && (
          <div className="text-center py-20">
            <MessageCircle className="w-16 h-16 text-[#727CFF] mx-auto mb-4" />
            <p className="text-[#FEFEFE]">No messages yet. Start the conversation!</p>
          </div>
        )}
      </div>

      {/* Message Input */}
      <div className="px-4 pb-4 flex-shrink-0">
        <div className="flex gap-2">
          <Input
            placeholder="Type your message..."
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
            className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white placeholder:text-[#727CFF]"
          />
          <Button
            onClick={handleSendMessage}
            disabled={!newMessage.trim() || sendMessageMutation.isPending}
            className="bg-gradient-to-r from-[#3210FC] to-[#727CFF] hover:from-[#2808d4] hover:to-[#5a6ce6]"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}