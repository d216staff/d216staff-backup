import React, { useState } from "react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Users, Briefcase, MapPin } from "lucide-react";
import { hasRole } from "@/lib/roles";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";

// Lazy load detail pages
import StaffMembers from "./StaffMembers";
import StaffVolunteers from "./StaffVolunteers";
import StaffVendors from "./StaffVendors";
import StaffVenues from "./StaffVenues";

export default function StaffManage() {
  const [activeTab, setActiveTab] = useState("members");
  
  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: () => base44.auth.me(),
  });

  const isManager = hasRole(user, 'manager') || hasRole(user, 'admin');

  return (
    <div className="d216-page">
      <div className="d216-main">
        <div className="d216-content-narrow">
          <div className="mb-6">
            <h1 className="text-3xl font-bold text-white mb-2">Manage</h1>
            <p className="text-gray-400">Members, volunteers, vendors, and venues</p>
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid grid-cols-4 w-full gap-2 bg-gray-900 border border-gray-800 p-1 h-auto">
              <TabsTrigger value="members" className="text-xs sm:text-sm flex items-center justify-center gap-1 py-2">
                <Users className="w-4 h-4" />
                <span className="hidden sm:inline">Members</span>
              </TabsTrigger>
              <TabsTrigger value="volunteers" className="text-xs sm:text-sm flex items-center justify-center gap-1 py-2">
                <Users className="w-4 h-4" />
                <span className="hidden sm:inline">Volunteers</span>
              </TabsTrigger>
              <TabsTrigger value="vendors" className="text-xs sm:text-sm flex items-center justify-center gap-1 py-2">
                <Briefcase className="w-4 h-4" />
                <span className="hidden sm:inline">Vendors</span>
              </TabsTrigger>
              <TabsTrigger value="venues" className="text-xs sm:text-sm flex items-center justify-center gap-1 py-2">
                <MapPin className="w-4 h-4" />
                <span className="hidden sm:inline">Venues</span>
              </TabsTrigger>
            </TabsList>

            <div className="mt-0">
              {activeTab === "members" && (
                <div className="scale-95 origin-top-left">
                  <StaffMembers />
                </div>
              )}
              {activeTab === "volunteers" && (
                <div className="scale-95 origin-top-left">
                  <StaffVolunteers />
                </div>
              )}
              {activeTab === "vendors" && (
                <div className="scale-95 origin-top-left">
                  <StaffVendors />
                </div>
              )}
              {activeTab === "venues" && (
                <div className="scale-95 origin-top-left">
                  <StaffVenues />
                </div>
              )}
            </div>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
