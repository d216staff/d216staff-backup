import React from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { User, Calendar, Video, MessageCircle, LogOut, Sparkles, Crown } from "lucide-react";
import { format } from "date-fns";
import { motion } from "framer-motion";

export default function Profile() {
  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: () => base44.auth.me(),
  });

  const { data: memberData } = useQuery({
    queryKey: ['member-data'],
    queryFn: async () => {
      if (!user) return null;
      const members = await base44.entities.Member.filter({ created_by: user.email });
      return members[0];
    },
    enabled: !!user,
  });

  const { data: rsvps } = useQuery({
    queryKey: ['my-rsvps'],
    queryFn: async () => {
      if (!user) return [];
      return base44.entities.RSVP.filter({ user_email: user.email });
    },
    initialData: [],
    enabled: !!user,
  });

  const handleLogout = () => {
    base44.auth.logout();
  };

  const membershipTiers = {
    online: { name: "Online", color: "from-pink-500 to-purple-600", icon: Sparkles },
    tdh: { name: "TDH", color: "from-blue-500 to-cyan-600", icon: Calendar },
    marquee: { name: "Marquee", color: "from-purple-500 to-pink-600", icon: Crown },
    business: { name: "Business", color: "from-indigo-600 to-purple-700", icon: Crown },
  };

  const tier = memberData?.membership_tier ? membershipTiers[memberData.membership_tier] : null;

  return (
    <div className="pb-6">
      {/* Profile Header */}
      <div className="px-4 pt-6 pb-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center"
        >
          <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-gradient-to-br from-purple-600 to-blue-600 flex items-center justify-center">
            <span className="text-white text-3xl font-bold">
              {user?.full_name?.charAt(0).toUpperCase()}
            </span>
          </div>
          <h1 className="text-2xl font-bold text-white mb-1">{user?.full_name}</h1>
          <p className="text-purple-300 text-sm mb-4">{user?.email}</p>
          
          {tier && (
            <Badge className={`bg-gradient-to-r ${tier.color} text-white border-0`}>
              <tier.icon className="w-3 h-3 mr-1" />
              {tier.name} Member
            </Badge>
          )}
        </motion.div>
      </div>

      {/* Stats */}
      <div className="px-4 mb-6">
        <div className="grid grid-cols-3 gap-3">
          <Card className="bg-gradient-to-br from-purple-900/40 to-transparent backdrop-blur-sm border-purple-700/50 p-4 text-center">
            <Calendar className="w-5 h-5 text-purple-400 mx-auto mb-2" />
            <div className="text-xl font-bold text-white">{rsvps.length}</div>
            <div className="text-xs text-purple-300">Events</div>
          </Card>
          <Card className="bg-gradient-to-br from-blue-900/40 to-transparent backdrop-blur-sm border-blue-700/50 p-4 text-center">
            <Video className="w-5 h-5 text-blue-400 mx-auto mb-2" />
            <div className="text-xl font-bold text-white">24</div>
            <div className="text-xs text-blue-300">Watched</div>
          </Card>
          <Card className="bg-gradient-to-br from-pink-900/40 to-transparent backdrop-blur-sm border-pink-700/50 p-4 text-center">
            <MessageCircle className="w-5 h-5 text-pink-400 mx-auto mb-2" />
            <div className="text-xl font-bold text-white">12</div>
            <div className="text-xs text-pink-300">Messages</div>
          </Card>
        </div>
      </div>

      {/* Membership Info */}
      {memberData && (
        <div className="px-4 mb-6">
          <Card className="bg-gradient-to-br from-purple-900/40 to-transparent backdrop-blur-sm border-purple-700/50 p-4">
            <h2 className="text-lg font-bold text-white mb-3">Membership</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-purple-300">Tier:</span>
                <span className="text-white font-medium">{tier?.name} Member</span>
              </div>
              {memberData.joined_date && (
                <div className="flex justify-between">
                  <span className="text-purple-300">Member Since:</span>
                  <span className="text-white">{format(new Date(memberData.joined_date), "MMM yyyy")}</span>
                </div>
              )}
            </div>
          </Card>
        </div>
      )}

      {/* Bio */}
      {memberData?.bio && (
        <div className="px-4 mb-6">
          <Card className="bg-gradient-to-br from-purple-900/40 to-transparent backdrop-blur-sm border-purple-700/50 p-4">
            <h2 className="text-lg font-bold text-white mb-2">About</h2>
            <p className="text-sm text-purple-200">{memberData.bio}</p>
          </Card>
        </div>
      )}

      {/* Interests */}
      {memberData?.interests && memberData.interests.length > 0 && (
        <div className="px-4 mb-6">
          <Card className="bg-gradient-to-br from-purple-900/40 to-transparent backdrop-blur-sm border-purple-700/50 p-4">
            <h2 className="text-lg font-bold text-white mb-3">Interests</h2>
            <div className="flex flex-wrap gap-2">
              {memberData.interests.map((interest) => (
                <Badge key={interest} variant="outline" className="border-purple-600 text-purple-300">
                  {interest}
                </Badge>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* Actions */}
      <div className="px-4 space-y-3">
        <Button 
          variant="outline" 
          className="w-full border-purple-700 text-purple-300 hover:bg-purple-900/30"
        >
          <User className="w-4 h-4 mr-2" />
          Edit Profile
        </Button>
        
        <Button 
          variant="outline" 
          className="w-full border-red-700 text-red-400 hover:bg-red-900/30"
          onClick={handleLogout}
        >
          <LogOut className="w-4 h-4 mr-2" />
          Sign Out
        </Button>
      </div>
    </div>
  );
}