import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Camera, CheckCircle, XCircle, User, Clock, Shield, QrCode } from "lucide-react";
import { format } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import QRScanner from "../components/events/QRScanner";

export default function EventScanner() {
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [showScanner, setShowScanner] = useState(false);
  const [lastScan, setLastScan] = useState(null);
  const [scanResult, setScanResult] = useState(null);
  
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: () => base44.auth.me(),
  });

  const { data: events } = useQuery({
    queryKey: ['events'],
    queryFn: () => base44.entities.Event.list('-date'),
    initialData: [],
  });

  const { data: checkIns } = useQuery({
    queryKey: ['check-ins', selectedEvent?.id],
    queryFn: () => selectedEvent ? base44.entities.EventCheckIn.filter({ event_id: selectedEvent.id }) : Promise.resolve([]),
    initialData: [],
    enabled: !!selectedEvent,
  });

  const checkInMutation = useMutation({
    mutationFn: async (checkInCode) => {
      // Find the RSVP with this check-in code
      const rsvps = await base44.entities.RSVP.filter({ check_in_code: checkInCode, event_id: selectedEvent.id });
      
      if (rsvps.length === 0) {
        throw new Error('Invalid QR code or not registered for this event');
      }

      const rsvp = rsvps[0];

      // Check if already checked in
      const existingCheckIns = await base44.entities.EventCheckIn.filter({ 
        event_id: selectedEvent.id,
        user_email: rsvp.user_email 
      });

      if (existingCheckIns.length > 0) {
        throw new Error('Already checked in');
      }

      // Create check-in record
      const checkIn = await base44.entities.EventCheckIn.create({
        event_id: selectedEvent.id,
        user_email: rsvp.user_email,
        user_name: rsvp.user_email,
        check_in_time: new Date().toISOString(),
        check_in_method: 'qr_code'
      });

      return { checkIn, rsvp };
    },
    onSuccess: ({ checkIn, rsvp }) => {
      queryClient.invalidateQueries({ queryKey: ['check-ins'] });
      setScanResult({ success: true, data: checkIn });
      setLastScan(checkIn);
      toast.success(`${rsvp.user_email} checked in successfully!`);
      
      // Auto-hide result after 3 seconds
      setTimeout(() => {
        setScanResult(null);
        setShowScanner(true);
      }, 3000);
    },
    onError: (error) => {
      setScanResult({ success: false, error: error.message });
      toast.error(error.message);
      
      // Auto-hide error after 3 seconds
      setTimeout(() => {
        setScanResult(null);
        setShowScanner(true);
      }, 3000);
    },
  });

  if (user?.role !== 'admin') {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/50 p-8 text-center">
          <Shield className="w-16 h-16 text-[#727CFF] mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-white mb-2">Admin Access Required</h1>
          <p className="text-[#727CFF] mb-6">You need admin privileges to access the event scanner.</p>
          <Button 
            onClick={() => navigate(createPageUrl("Home"))}
            className="bg-[#3210FC] hover:bg-[#3210FC]/90 text-white"
          >
            Go Home
          </Button>
        </Card>
      </div>
    );
  }

  const upcomingEvents = events.filter(e => new Date(e.date) >= new Date());

  const handleScan = (decodedText) => {
    console.log('Scanned code:', decodedText);
    setShowScanner(false);
    checkInMutation.mutate(decodedText);
  };

  return (
    <div className="min-h-screen pb-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#3210FC] to-[#727CFF] px-4 py-8">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-3xl font-bold text-white mb-2 flex items-center gap-3">
            <QrCode className="w-8 h-8" />
            QR Code Scanner
          </h1>
          <p className="text-white/90">Scan guest QR codes for instant check-in</p>
        </div>
      </div>

      <div className="px-4 py-6 max-w-7xl mx-auto">
        {/* Event Selection */}
        {!selectedEvent ? (
          <div>
            <h2 className="text-xl font-bold text-white mb-4">Select Event to Scan</h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {upcomingEvents.map((event) => (
                <motion.div
                  key={event.id}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <Card 
                    className="p-4 cursor-pointer bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/50 hover:border-[#3210FC] transition-all"
                    onClick={() => setSelectedEvent(event)}
                  >
                    {event.image_url && (
                      <div className="h-32 rounded-lg overflow-hidden mb-3">
                        <img src={event.image_url} alt={event.title} className="w-full h-full object-cover" />
                      </div>
                    )}
                    <h3 className="text-white font-semibold mb-2 line-clamp-2">{event.title}</h3>
                    <p className="text-[#727CFF] text-sm">
                      {format(new Date(event.date), "MMM d, yyyy • h:mm a")}
                    </p>
                  </Card>
                </motion.div>
              ))}
            </div>
          </div>
        ) : (
          <div>
            {/* Scanner Interface */}
            <div className="mb-6">
              <Button
                variant="outline"
                onClick={() => setSelectedEvent(null)}
                className="border-[#3210FC]/50 text-[#727CFF] mb-4"
              >
                ← Change Event
              </Button>
              
              <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/50 p-6 mb-6">
                <h2 className="text-2xl font-bold text-white mb-2">{selectedEvent.title}</h2>
                <p className="text-[#727CFF] mb-4">
                  {format(new Date(selectedEvent.date), "EEEE, MMMM d, yyyy • h:mm a")}
                </p>
                <Badge className="bg-green-600">
                  {checkIns.length} Checked In
                </Badge>
              </Card>
            </div>

            {/* Scan Button */}
            {!showScanner && !scanResult && (
              <div className="text-center py-12">
                <motion.div
                  initial={{ scale: 0.9 }}
                  animate={{ scale: 1 }}
                  transition={{ duration: 0.3 }}
                >
                  <Button
                    onClick={() => setShowScanner(true)}
                    className="bg-gradient-to-r from-[#3210FC] to-[#727CFF] hover:from-[#2808d4] hover:to-[#5a6ce6] text-white h-32 w-32 rounded-full text-lg font-bold shadow-lg"
                  >
                    <div className="flex flex-col items-center gap-2">
                      <Camera className="w-12 h-12" />
                      <span>SCAN</span>
                    </div>
                  </Button>
                </motion.div>
                <p className="text-[#727CFF] mt-6">Tap to start scanning QR codes</p>
              </div>
            )}

            {/* Scan Result */}
            <AnimatePresence>
              {scanResult && (
                <motion.div
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0, opacity: 0 }}
                  className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4"
                >
                  <Card className={`p-8 text-center ${
                    scanResult.success 
                      ? 'bg-green-600/20 border-green-600/50' 
                      : 'bg-red-600/20 border-red-600/50'
                  }`}>
                    {scanResult.success ? (
                      <>
                        <motion.div
                          animate={{ scale: [1, 1.2, 1] }}
                          transition={{ duration: 0.5 }}
                        >
                          <CheckCircle className="w-24 h-24 text-green-400 mx-auto mb-4" />
                        </motion.div>
                        <h2 className="text-3xl font-bold text-white mb-2">Success!</h2>
                        <p className="text-xl text-green-300 mb-4">Guest Checked In</p>
                        <div className="bg-black/30 rounded-lg p-4">
                          <p className="text-white font-medium">{scanResult.data.user_name}</p>
                          <p className="text-green-300 text-sm">{scanResult.data.user_email}</p>
                        </div>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-24 h-24 text-red-400 mx-auto mb-4" />
                        <h2 className="text-3xl font-bold text-white mb-2">Error</h2>
                        <p className="text-xl text-red-300">{scanResult.error}</p>
                      </>
                    )}
                  </Card>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Recent Check-ins */}
            <div className="mt-8">
              <h3 className="text-lg font-bold text-white mb-4">Recent Check-Ins</h3>
              <div className="space-y-3">
                {checkIns.slice(-10).reverse().map((checkIn) => (
                  <Card key={checkIn.id} className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/50 p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#3210FC] to-[#727CFF] flex items-center justify-center">
                          <User className="w-5 h-5 text-white" />
                        </div>
                        <div>
                          <p className="text-white font-medium">{checkIn.user_name}</p>
                          <p className="text-[#727CFF] text-sm">{checkIn.user_email}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="flex items-center gap-1 text-[#727CFF] text-sm">
                          <Clock className="w-4 h-4" />
                          {format(new Date(checkIn.check_in_time), "h:mm a")}
                        </div>
                        <Badge className="bg-[#3210FC]/50 text-white text-xs mt-1">
                          {checkIn.check_in_method}
                        </Badge>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* QR Scanner Modal */}
      {showScanner && (
        <QRScanner
          onScan={handleScan}
          onClose={() => setShowScanner(false)}
        />
      )}
    </div>
  );
}