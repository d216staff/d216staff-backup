import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { 
  ArrowLeft, RefreshCw, Check, AlertCircle, 
  Calendar, Users, Ticket, ExternalLink
} from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";

export default function StaffSync() {
  const navigate = useNavigate();
  const [syncing, setSyncing] = useState({
    wordpress: false,
    circle: false,
    eventbrite: false
  });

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

  const handleSync = async (type) => {
    setSyncing(prev => ({ ...prev, [type]: true }));
    
    try {
      let response;
      if (type === 'wordpress') {
        response = await base44.functions.invoke('syncWordPress', {});
      } else if (type === 'circle') {
        response = await base44.functions.invoke('syncCircleSo', {});
      } else if (type === 'eventbrite') {
        // For Eventbrite, we need event selection - redirect to StaffEvents
        navigate(createPageUrl("StaffEvents"));
        return;
      }
      
      const data = response.data;
      toast.success(data.message || `${type} sync completed!`);
    } catch (error) {
      toast.error(`${type} sync failed: ${error.message}`);
    } finally {
      setSyncing(prev => ({ ...prev, [type]: false }));
    }
  };

  if (!user) {
    return null;
  }

  const syncSources = [
    {
      name: 'WordPress',
      type: 'wordpress',
      icon: Users,
      color: 'from-blue-500 to-cyan-600',
      description: 'Sync member data from WordPress/WooCommerce',
      status: 'webhook',
      features: [
        'Real-time webhook updates',
        'Member tier synchronization',
        'Guest allowance tracking',
        'Profile data mapping'
      ],
      webhookUrl: `${window.location.origin}/api/functions/wordpressWebhook`
    },
    {
      name: 'Circle.so',
      type: 'circle',
      icon: Users,
      color: 'from-purple-500 to-pink-600',
      description: 'Sync community member profiles',
      status: 'scheduled',
      features: [
        'Daily scheduled sync',
        'Profile bio sync',
        'Interest mapping',
        'Community integration'
      ],
      scheduledTime: 'Daily at 3:00 AM'
    },
    {
      name: 'Eventbrite',
      type: 'eventbrite',
      icon: Ticket,
      color: 'from-orange-500 to-red-600',
      description: 'Sync District House event tickets',
      status: 'webhook',
      features: [
        'Real-time ticket purchases',
        'Attendee data sync',
        'Event-specific sync',
        'Check-in code generation'
      ],
      webhookUrl: `${window.location.origin}/api/functions/eventbriteWebhook`
    },
    {
      name: 'Humanitix',
      type: 'humanitix',
      icon: Ticket,
      color: 'from-purple-500 to-pink-600',
      description: 'Sync Marquee event tickets',
      status: 'webhook',
      features: [
        'Real-time ticket purchases',
        'Marquee event attendees',
        'Event-specific sync',
        'Check-in code generation'
      ],
      webhookUrl: `${window.location.origin}/api/functions/humanitixWebhook`
    }
  ];

  return (
    <div className="min-h-screen p-6">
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
          <h1 className="text-3xl font-bold text-white mb-2">Sync Settings</h1>
          <p className="text-[#727CFF]">Manage external platform integrations</p>
        </div>

        {/* Info Banner */}
        <Card className="bg-gradient-to-br from-blue-900/20 to-transparent border-blue-700/50 p-6 mb-8">
          <div className="flex gap-4">
            <AlertCircle className="w-6 h-6 text-blue-400 flex-shrink-0" />
            <div>
              <h3 className="text-white font-semibold mb-2">Integration Setup Required</h3>
              <p className="text-blue-300 text-sm mb-3">
                Configure API keys in your environment settings to enable automatic syncing.
                Required secrets: WORDPRESS_API_URL, WORDPRESS_API_KEY, CIRCLE_SO_API_KEY, 
                CIRCLE_SO_COMMUNITY_ID, EVENTBRITE_API_KEY, HUMANITIX_API_KEY
              </p>
              <p className="text-blue-300 text-sm">
                For webhook integrations, configure the webhook URLs in your external platforms 
                to receive real-time updates.
              </p>
            </div>
          </div>
        </Card>

        {/* Sync Sources */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {syncSources.map((source, index) => {
            const Icon = source.icon;
            const isSyncing = syncing[source.type];
            
            return (
              <motion.div
                key={source.type}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent border-[#3210FC]/50 p-6 h-full flex flex-col">
                  <div className="flex items-start justify-between mb-4">
                    <div className={`p-3 bg-gradient-to-br ${source.color} rounded-lg`}>
                      <Icon className="w-6 h-6 text-white" />
                    </div>
                    <Badge className={
                      source.status === 'webhook' ? 'bg-green-600' : 'bg-blue-600'
                    }>
                      {source.status === 'webhook' ? 'Webhook' : 'Scheduled'}
                    </Badge>
                  </div>

                  <h3 className="text-xl font-bold text-white mb-2">{source.name}</h3>
                  <p className="text-[#727CFF] text-sm mb-4">{source.description}</p>

                  <div className="mb-4 flex-grow">
                    <h4 className="text-white text-sm font-semibold mb-2">Features:</h4>
                    <ul className="space-y-1">
                      {source.features.map((feature, i) => (
                        <li key={i} className="flex items-start gap-2 text-[#FEFEFE] text-sm">
                          <Check className="w-4 h-4 text-green-400 flex-shrink-0 mt-0.5" />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {source.webhookUrl && (
                    <div className="mb-4 p-3 bg-[#3210FC]/10 rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[#727CFF] text-xs font-semibold">Webhook URL:</span>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            navigator.clipboard.writeText(source.webhookUrl);
                            toast.success('URL copied!');
                          }}
                          className="h-6 px-2 text-[#727CFF]"
                        >
                          <ExternalLink className="w-3 h-3" />
                        </Button>
                      </div>
                      <p className="text-[#FEFEFE] text-xs break-all font-mono">
                        {source.webhookUrl}
                      </p>
                    </div>
                  )}

                  {source.scheduledTime && (
                    <div className="mb-4 p-3 bg-[#3210FC]/10 rounded-lg">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-[#727CFF]" />
                        <span className="text-[#FEFEFE] text-sm">{source.scheduledTime}</span>
                      </div>
                    </div>
                  )}

                  <Button
                    onClick={() => handleSync(source.type)}
                    disabled={isSyncing}
                    className="w-full bg-[#3210FC] hover:bg-[#3210FC]/90 text-white"
                  >
                    <RefreshCw className={`w-4 h-4 mr-2 ${isSyncing ? 'animate-spin' : ''}`} />
                    {isSyncing ? 'Syncing...' : 'Manual Sync'}
                  </Button>
                </Card>
              </motion.div>
            );
          })}
        </div>

        {/* Setup Instructions */}
        <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent border-[#3210FC]/50 p-6 mt-8">
          <h3 className="text-xl font-bold text-white mb-4">Setup Instructions</h3>
          
          <div className="space-y-6">
            <div>
              <h4 className="text-white font-semibold mb-2 flex items-center gap-2">
                <Users className="w-5 h-5 text-blue-400" />
                WordPress Integration
              </h4>
              <ol className="text-[#FEFEFE] text-sm space-y-1 ml-7 list-decimal">
                <li>Set WORDPRESS_API_URL and WORDPRESS_API_KEY in environment settings</li>
                <li>Configure webhook in WordPress to send to the webhook URL above</li>
                <li>Test with a manual sync or trigger a member update in WordPress</li>
              </ol>
            </div>

            <div>
              <h4 className="text-white font-semibold mb-2 flex items-center gap-2">
                <Users className="w-5 h-5 text-purple-400" />
                Circle.so Integration
              </h4>
              <ol className="text-[#FEFEFE] text-sm space-y-1 ml-7 list-decimal">
                <li>Get API key from Circle.so community settings</li>
                <li>Set CIRCLE_SO_API_KEY and CIRCLE_SO_COMMUNITY_ID</li>
                <li>Scheduled sync runs automatically daily at 3:00 AM</li>
                <li>Use manual sync button for immediate updates</li>
              </ol>
            </div>

            <div>
              <h4 className="text-white font-semibold mb-2 flex items-center gap-2">
                <Ticket className="w-5 h-5 text-orange-400" />
                Eventbrite Integration (District House Events)
              </h4>
              <ol className="text-[#FEFEFE] text-sm space-y-1 ml-7 list-decimal">
                <li>Get Private Token from Eventbrite account settings</li>
                <li>Set EVENTBRITE_API_KEY in environment</li>
                <li>Configure webhook in Eventbrite for order.placed events</li>
                <li>Set eventbrite_id on events in Event Management</li>
                <li>Use Event Management page for per-event manual syncs</li>
              </ol>
            </div>

            <div>
              <h4 className="text-white font-semibold mb-2 flex items-center gap-2">
                <Ticket className="w-5 h-5 text-purple-400" />
                Humanitix Integration (Marquee Events)
              </h4>
              <ol className="text-[#FEFEFE] text-sm space-y-1 ml-7 list-decimal">
                <li>Get API key from Humanitix account settings</li>
                <li>Set HUMANITIX_API_KEY in environment</li>
                <li>Configure webhook in Humanitix for ticket.purchased events</li>
                <li>Set humanitix_id on Marquee events in Event Management</li>
                <li>Use Event Management page for per-event manual syncs</li>
              </ol>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}