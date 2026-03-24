import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Settings, DollarSign, Database, Image as ImageIcon } from "lucide-react";
import { createPageUrl } from "@/utils";

export default function StaffAdmin() {
  const navigate = useNavigate();
  const location = useLocation();
  
  // Determine which tab based on URL hash
  const hash = location.hash || "#plans";
  const activeTab = hash.replace("#", "") || "plans";

  const handleTabChange = (tab) => {
    navigate(`${createPageUrl("Admin")}#${tab}`);
  };

  return (
    <div className="d216-page">
      <div className="d216-main">
        <div className="d216-content-narrow">
          <div className="mb-6">
            <h1 className="text-3xl font-bold text-white mb-2">Admin Settings</h1>
            <p className="text-gray-400">Manage plans, subscriptions, data sync, and media library</p>
          </div>

          <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
            <TabsList className="grid grid-cols-4 w-full gap-2 bg-gray-900 border border-gray-800 p-1 h-auto">
              <TabsTrigger value="plans" className="text-xs sm:text-sm flex items-center justify-center gap-1 py-2">
                <DollarSign className="w-4 h-4" />
                <span className="hidden sm:inline">Plans</span>
              </TabsTrigger>
              <TabsTrigger value="subscriptions" className="text-xs sm:text-sm flex items-center justify-center gap-1 py-2">
                <Settings className="w-4 h-4" />
                <span className="hidden sm:inline">Subscriptions</span>
              </TabsTrigger>
              <TabsTrigger value="sync" className="text-xs sm:text-sm flex items-center justify-center gap-1 py-2">
                <Database className="w-4 h-4" />
                <span className="hidden sm:inline">Sync</span>
              </TabsTrigger>
              <TabsTrigger value="media" className="text-xs sm:text-sm flex items-center justify-center gap-1 py-2">
                <ImageIcon className="w-4 h-4" />
                <span className="hidden sm:inline">Media</span>
              </TabsTrigger>
            </TabsList>

            <div className="mt-6 text-gray-400 text-sm text-center py-8">
              <p>Select a tab above to manage admin settings</p>
              <div className="mt-4 space-y-2 text-left">
                <a href={createPageUrl("AdminPlans")} className="block text-blue-400 hover:text-blue-300">→ Manage Plans</a>
                <a href={createPageUrl("AdminSubscriptions")} className="block text-blue-400 hover:text-blue-300">→ Manage Subscriptions</a>
                <a href={createPageUrl("StaffSync")} className="block text-blue-400 hover:text-blue-300">→ Data Sync</a>
                <a href={createPageUrl("MediaLibrary")} className="block text-blue-400 hover:text-blue-300">→ Media Library</a>
              </div>
            </div>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
