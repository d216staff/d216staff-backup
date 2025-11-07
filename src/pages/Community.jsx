import React, { useState, useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { 
  MessageCircle, Send, Users, Hash, Shield, Trash2, 
  Plus, Search, X, Image, Calendar, File, ChevronLeft, Paperclip
} from "lucide-react";
import { format } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { toast } from "sonner";

export default function Community() {
  const [selectedChannel, setSelectedChannel] = useState("general");
  const [newMessage, setNewMessage] = useState("");
  const [showNewDM, setShowNewDM] = useState(false);
  const [searchUsers, setSearchUsers] = useState("");
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [showAttachments, setShowAttachments] = useState(false);
  const [attachments, setAttachments] = useState([]);
  const messagesEndRef = useRef(null);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: () => base44.auth.me().catch(() => null),
  });

  const { data: allUsers } = useQuery({
    queryKey: ['all-users'],
    queryFn: () => base44.entities.User.list(),
    initialData: [],
    enabled: !!user,
  });

  const { data: events } = useQuery({
    queryKey: ['events-for-attach'],
    queryFn: () => base44.entities.Event.list('-date', 20),
    initialData: [],
    enabled: showAttachments,
  });

  const { data: mediaFiles } = useQuery({
    queryKey: ['media-for-attach'],
    queryFn: () => base44.entities.MediaFile.list('-created_date', 20),
    initialData: [],
    enabled: showAttachments,
  });

  // Get messages for current channel or conversation
  const { data: messages, isLoading } = useQuery({
    queryKey: ['messages', selectedChannel, selectedConversation],
    queryFn: async () => {
      if (selectedChannel === 'direct' && selectedConversation) {
        const conversationId = [user.email, selectedConversation].sort().join('_');
        return base44.entities.ChatMessage.filter({ 
          channel: 'direct',
          conversation_id: conversationId
        }, "-created_date", 100);
      } else if (selectedChannel !== 'direct') {
        return base44.entities.ChatMessage.filter({ channel: selectedChannel }, "-created_date", 50);
      }
      return [];
    },
    initialData: [],
    enabled: !!user,
    refetchInterval: 3000,
  });

  // Get DM conversations
  const { data: conversations } = useQuery({
    queryKey: ['conversations', user?.email],
    queryFn: async () => {
      if (!user) return [];
      const dms = await base44.entities.ChatMessage.filter({ channel: 'direct' });
      
      // Get unique conversations
      const conversationMap = new Map();
      dms.forEach(msg => {
        const otherUser = msg.user_email === user.email ? msg.recipient_email : msg.user_email;
        const otherName = msg.user_email === user.email ? 
          dms.find(m => m.user_email === otherUser)?.user_name : msg.user_name;
        
        if (!conversationMap.has(otherUser)) {
          conversationMap.set(otherUser, {
            email: otherUser,
            name: otherName || otherUser,
            lastMessage: msg.message,
            lastMessageTime: msg.created_date,
            unread: !msg.read_by?.includes(user.email)
          });
        } else {
          const existing = conversationMap.get(otherUser);
          if (new Date(msg.created_date) > new Date(existing.lastMessageTime)) {
            existing.lastMessage = msg.message;
            existing.lastMessageTime = msg.created_date;
            existing.unread = existing.unread || !msg.read_by?.includes(user.email);
          }
        }
      });
      
      return Array.from(conversationMap.values()).sort((a, b) => 
        new Date(b.lastMessageTime) - new Date(a.lastMessageTime)
      );
    },
    initialData: [],
    enabled: !!user && selectedChannel === 'direct',
    refetchInterval: 5000,
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (messageData) => {
      const message = await base44.entities.ChatMessage.create(messageData);
      
      // Send notification to recipient if it's a DM
      if (messageData.recipient_email && messageData.recipient_email !== user.email) {
        try {
          await base44.entities.Notification.create({
            user_email: messageData.recipient_email,
            title: `New message from ${user.full_name}`,
            message: messageData.message.substring(0, 100),
            type: 'community',
            action_url: createPageUrl('Community'),
            related_id: message.id
          });
        } catch (e) {
          console.error('Failed to create notification:', e);
        }
      }
      
      return message;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['messages'] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      setNewMessage("");
      setAttachments([]);
    },
  });

  const markAsReadMutation = useMutation({
    mutationFn: async (messageId) => {
      const message = messages.find(m => m.id === messageId);
      if (!message) return;
      
      const readBy = message.read_by || [];
      if (!readBy.includes(user.email)) {
        return base44.entities.ChatMessage.update(messageId, {
          read_by: [...readBy, user.email]
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['messages'] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });

  const deleteMessageMutation = useMutation({
    mutationFn: (id) => base44.entities.ChatMessage.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['messages'] });
      toast.success('Message deleted');
    },
  });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    
    // Mark messages as read when viewing
    if (messages.length > 0 && user) {
      messages.forEach(msg => {
        if (msg.user_email !== user.email && !msg.read_by?.includes(user.email)) {
          markAsReadMutation.mutate(msg.id);
        }
      });
    }
  }, [messages]);

  const handleSendMessage = () => {
    if (!newMessage.trim() && attachments.length === 0) return;
    if (!user) return;
    
    const messageData = {
      message: newMessage,
      user_email: user.email,
      user_name: user.full_name,
      channel: selectedChannel,
      attachments: attachments.length > 0 ? attachments : undefined
    };

    if (selectedChannel === 'direct' && selectedConversation) {
      messageData.recipient_email = selectedConversation;
      messageData.conversation_id = [user.email, selectedConversation].sort().join('_');
    }
    
    sendMessageMutation.mutate(messageData);
  };

  const handleStartDM = (userEmail) => {
    setSelectedChannel('direct');
    setSelectedConversation(userEmail);
    setShowNewDM(false);
    setSearchUsers("");
  };

  const handleAttachEvent = (event) => {
    setAttachments([...attachments, {
      type: 'event',
      id: event.id,
      title: event.title,
      thumbnail: event.image_url,
      url: createPageUrl(`Events`)
    }]);
    setShowAttachments(false);
    toast.success('Event attached');
  };

  const handleAttachMedia = (media) => {
    setAttachments([...attachments, {
      type: 'media',
      id: media.id,
      title: media.title,
      thumbnail: media.file_url,
      url: media.file_url
    }]);
    setShowAttachments(false);
    toast.success('Media attached');
  };

  const removeAttachment = (index) => {
    setAttachments(attachments.filter((_, i) => i !== index));
  };

  const isAdmin = user?.role === 'admin';

  const channels = [
    { id: "general", name: "General", icon: Hash },
    { id: "events", name: "Events", icon: Hash },
    { id: "research", name: "Research", icon: Hash },
    { id: "integration", name: "Integration", icon: Hash },
    { id: "local_meetups", name: "Meetups", icon: Hash },
    { id: "direct", name: "Direct Messages", icon: MessageCircle },
  ];

  const filteredUsers = allUsers.filter(u => 
    u.email !== user?.email && 
    (u.full_name?.toLowerCase().includes(searchUsers.toLowerCase()) ||
     u.email?.toLowerCase().includes(searchUsers.toLowerCase()))
  );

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
        <div className="flex items-center justify-between mb-2">
          {selectedChannel === 'direct' && selectedConversation ? (
            <div className="flex items-center gap-2">
              <Button
                size="icon"
                variant="ghost"
                onClick={() => setSelectedConversation(null)}
                className="text-[#727CFF]"
              >
                <ChevronLeft className="w-5 h-5" />
              </Button>
              <h1 className="text-2xl font-bold text-white">
                {conversations.find(c => c.email === selectedConversation)?.name || selectedConversation}
              </h1>
            </div>
          ) : (
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <MessageCircle className="w-7 h-7 text-[#3210FC]" />
              Community Chat
            </h1>
          )}
          {selectedChannel === 'direct' && !selectedConversation && (
            <Button
              size="sm"
              onClick={() => setShowNewDM(true)}
              className="bg-[#3210FC] hover:bg-[#3210FC]/90 text-white"
            >
              <Plus className="w-4 h-4 mr-1" />
              New
            </Button>
          )}
        </div>
        <p className="text-[#FEFEFE] text-sm">
          {selectedChannel === 'direct' && !selectedConversation
            ? 'Your private conversations'
            : 'Connect with fellow members'}
        </p>
      </div>

      {/* Channel Selector */}
      {!selectedConversation && (
        <div className="px-4 mb-4 flex-shrink-0 overflow-x-auto">
          <Tabs value={selectedChannel} onValueChange={setSelectedChannel}>
            <TabsList className="bg-[#3210FC]/20 border border-[#3210FC]/50 w-full justify-start">
              {channels.map(channel => (
                <TabsTrigger 
                  key={channel.id} 
                  value={channel.id} 
                  className="text-xs flex items-center gap-1 data-[state=active]:bg-[#3210FC] data-[state=active]:text-white text-[#727CFF] relative"
                >
                  <channel.icon className="w-3 h-3" />
                  {channel.name}
                  {channel.id === 'direct' && conversations.some(c => c.unread) && (
                    <Badge className="ml-1 h-4 w-4 p-0 flex items-center justify-center bg-red-500 text-white text-[10px]">
                      {conversations.filter(c => c.unread).length}
                    </Badge>
                  )}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>
      )}

      {/* Conversations List */}
      {selectedChannel === 'direct' && !selectedConversation && (
        <div className="flex-1 overflow-y-auto px-4 space-y-2 mb-4">
          {conversations.length === 0 ? (
            <div className="text-center py-20">
              <MessageCircle className="w-16 h-16 text-[#727CFF] mx-auto mb-4" />
              <p className="text-[#FEFEFE] mb-4">No conversations yet</p>
              <Button
                onClick={() => setShowNewDM(true)}
                className="bg-[#3210FC] hover:bg-[#3210FC]/90 text-white"
              >
                <Plus className="w-4 h-4 mr-2" />
                Start a conversation
              </Button>
            </div>
          ) : (
            conversations.map((conv) => (
              <motion.div
                key={conv.email}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
              >
                <Card
                  onClick={() => handleStartDM(conv.email)}
                  className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/50 p-4 cursor-pointer hover:border-[#3210FC] transition-all"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#3210FC] to-[#727CFF] flex items-center justify-center flex-shrink-0">
                      <span className="text-white text-sm font-bold">
                        {conv.name?.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline justify-between gap-2 mb-1">
                        <span className={`font-semibold text-sm ${conv.unread ? 'text-white' : 'text-[#FEFEFE]'}`}>
                          {conv.name}
                        </span>
                        <span className="text-xs text-[#727CFF]">
                          {format(new Date(conv.lastMessageTime), "MMM d")}
                        </span>
                      </div>
                      <p className={`text-sm truncate ${conv.unread ? 'text-white font-medium' : 'text-[#727CFF]'}`}>
                        {conv.lastMessage}
                      </p>
                    </div>
                    {conv.unread && (
                      <Badge className="bg-[#3210FC] h-5 w-5 p-0 flex items-center justify-center" />
                    )}
                  </div>
                </Card>
              </motion.div>
            ))
          )}
        </div>
      )}

      {/* Messages */}
      {(selectedChannel !== 'direct' || selectedConversation) && (
        <div className="flex-1 overflow-y-auto px-4 space-y-3 mb-4">
          {messages.length === 0 ? (
            <div className="text-center py-20">
              <MessageCircle className="w-16 h-16 text-[#727CFF] mx-auto mb-4" />
              <p className="text-[#FEFEFE]">No messages yet. Start the conversation!</p>
            </div>
          ) : (
            messages.map((message, index) => (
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
                      <p className="text-sm text-[#FEFEFE] break-words mb-2">{message.message}</p>
                      
                      {/* Attachments */}
                      {message.attachments && message.attachments.length > 0 && (
                        <div className="space-y-2 mt-2">
                          {message.attachments.map((attachment, idx) => (
                            <div
                              key={idx}
                              onClick={() => attachment.type === 'event' ? navigate(attachment.url) : window.open(attachment.url, '_blank')}
                              className="flex items-center gap-2 p-2 bg-[#3210FC]/30 rounded-lg cursor-pointer hover:bg-[#3210FC]/40 transition-colors"
                            >
                              {attachment.thumbnail && (
                                <img src={attachment.thumbnail} alt="" className="w-12 h-12 object-cover rounded" />
                              )}
                              {attachment.type === 'event' && <Calendar className="w-5 h-5 text-[#3210FC]" />}
                              {attachment.type === 'media' && <Image className="w-5 h-5 text-[#3210FC]" />}
                              <div className="flex-1 min-w-0">
                                <p className="text-sm text-white font-medium truncate">{attachment.title}</p>
                                <p className="text-xs text-[#727CFF] capitalize">{attachment.type}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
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
            ))
          )}
          <div ref={messagesEndRef} />
        </div>
      )}

      {/* Message Input */}
      {(selectedChannel !== 'direct' || selectedConversation) && (
        <div className="px-4 pb-4 flex-shrink-0">
          {/* Attachments Preview */}
          {attachments.length > 0 && (
            <div className="mb-2 flex gap-2 flex-wrap">
              {attachments.map((attachment, idx) => (
                <div key={idx} className="relative bg-[#3210FC]/20 rounded-lg p-2 flex items-center gap-2">
                  {attachment.thumbnail && (
                    <img src={attachment.thumbnail} alt="" className="w-8 h-8 object-cover rounded" />
                  )}
                  <span className="text-xs text-white truncate max-w-[100px]">{attachment.title}</span>
                  <button
                    onClick={() => removeAttachment(idx)}
                    className="text-red-400 hover:text-red-300"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
          
          <div className="flex gap-2">
            <Button
              size="icon"
              variant="ghost"
              onClick={() => setShowAttachments(true)}
              className="text-[#727CFF] hover:text-white flex-shrink-0"
            >
              <Paperclip className="w-5 h-5" />
            </Button>
            <Input
              placeholder="Type your message..."
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
              className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white placeholder:text-[#727CFF]"
            />
            <Button
              onClick={handleSendMessage}
              disabled={(!newMessage.trim() && attachments.length === 0) || sendMessageMutation.isPending}
              className="bg-gradient-to-r from-[#3210FC] to-[#727CFF] hover:from-[#2808d4] hover:to-[#5a6ce6] flex-shrink-0"
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}

      {/* New DM Dialog */}
      <Dialog open={showNewDM} onOpenChange={setShowNewDM}>
        <DialogContent className="bg-[#20124D] border-[#3210FC]/50">
          <DialogHeader>
            <DialogTitle className="text-white">New Message</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#727CFF]" />
              <Input
                placeholder="Search members..."
                value={searchUsers}
                onChange={(e) => setSearchUsers(e.target.value)}
                className="pl-10 bg-[#3210FC]/20 border-[#3210FC]/50 text-white"
              />
            </div>
            <div className="max-h-96 overflow-y-auto space-y-2">
              {filteredUsers.map((u) => (
                <div
                  key={u.email}
                  onClick={() => handleStartDM(u.email)}
                  className="flex items-center gap-3 p-3 bg-[#3210FC]/20 rounded-lg cursor-pointer hover:bg-[#3210FC]/30 transition-colors"
                >
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#3210FC] to-[#727CFF] flex items-center justify-center">
                    <span className="text-white font-bold">{u.full_name?.charAt(0).toUpperCase()}</span>
                  </div>
                  <div>
                    <p className="text-white font-medium">{u.full_name}</p>
                    <p className="text-sm text-[#727CFF]">{u.email}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Attachments Dialog */}
      <Dialog open={showAttachments} onOpenChange={setShowAttachments}>
        <DialogContent className="bg-[#20124D] border-[#3210FC]/50 max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-white">Attach Content</DialogTitle>
          </DialogHeader>
          <Tabs defaultValue="events" className="w-full">
            <TabsList className="bg-[#3210FC]/20 border border-[#3210FC]/50 w-full">
              <TabsTrigger value="events" className="flex-1">
                <Calendar className="w-4 h-4 mr-2" />
                Events
              </TabsTrigger>
              <TabsTrigger value="media" className="flex-1">
                <Image className="w-4 h-4 mr-2" />
                Media
              </TabsTrigger>
            </TabsList>
            
            <div className="mt-4 max-h-96 overflow-y-auto">
              <Tabs defaultValue="events">
                <div data-state="active" data-value="events" className="space-y-2">
                  {events.map((event) => (
                    <div
                      key={event.id}
                      onClick={() => handleAttachEvent(event)}
                      className="flex items-center gap-3 p-3 bg-[#3210FC]/20 rounded-lg cursor-pointer hover:bg-[#3210FC]/30 transition-colors"
                    >
                      {event.image_url && (
                        <img src={event.image_url} alt="" className="w-12 h-12 object-cover rounded" />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-white font-medium truncate">{event.title}</p>
                        <p className="text-sm text-[#727CFF]">
                          {format(new Date(event.date), "MMM d, yyyy")}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
                
                <div data-state="inactive" data-value="media" className="space-y-2 hidden">
                  {mediaFiles.filter(m => m.file_type === 'image').map((media) => (
                    <div
                      key={media.id}
                      onClick={() => handleAttachMedia(media)}
                      className="flex items-center gap-3 p-3 bg-[#3210FC]/20 rounded-lg cursor-pointer hover:bg-[#3210FC]/30 transition-colors"
                    >
                      <img src={media.file_url} alt="" className="w-12 h-12 object-cover rounded" />
                      <div className="flex-1 min-w-0">
                        <p className="text-white font-medium truncate">{media.title}</p>
                        <p className="text-sm text-[#727CFF] capitalize">{media.category}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </Tabs>
            </div>
          </Tabs>
        </DialogContent>
      </Dialog>
    </div>
  );
}