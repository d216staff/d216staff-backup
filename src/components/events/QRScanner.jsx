import React, { useState } from 'react';
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Camera, X, AlertCircle, Upload } from 'lucide-react';
import { motion } from 'framer-motion';

export default function QRScanner({ onScan, onClose }) {
  const [manualCode, setManualCode] = useState('');
  const [error, setError] = useState(null);

  const handleManualSubmit = (e) => {
    e.preventDefault();
    if (manualCode.trim()) {
      onScan(manualCode.trim());
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-lg">
        <Card className="bg-[#20124D] border-[#3210FC]/50 p-6">
          <div className="flex justify-between items-center mb-4">
            <div className="flex items-center gap-2">
              <Camera className="w-5 h-5 text-[#3210FC]" />
              <h2 className="text-xl font-bold text-white">Enter Check-In Code</h2>
            </div>
            <Button
              size="icon"
              variant="ghost"
              onClick={onClose}
              className="text-white hover:bg-white/10"
            >
              <X className="w-5 h-5" />
            </Button>
          </div>

          {error && (
            <div className="bg-red-600/20 border border-red-600/50 rounded-lg p-4 mb-4">
              <div className="flex items-center gap-2 text-red-400">
                <AlertCircle className="w-5 h-5" />
                <p className="text-sm">{error}</p>
              </div>
            </div>
          )}

          <form onSubmit={handleManualSubmit} className="space-y-4">
            <div>
              <label className="block text-sm text-[#727CFF] mb-2">
                Check-In Code
              </label>
              <Input
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
                placeholder="Enter or paste code here"
                className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white text-lg text-center"
                autoFocus
              />
            </div>

            <div className="bg-[#3210FC]/20 border border-[#3210FC]/50 rounded-lg p-4 text-center">
              <p className="text-[#727CFF] text-sm">
                Ask guest to show their QR code and enter the code manually
              </p>
            </div>

            <Button
              type="submit"
              disabled={!manualCode.trim()}
              className="w-full bg-[#3210FC] hover:bg-[#3210FC]/90 text-white"
            >
              Check In
            </Button>
          </form>
        </Card>
      </div>
    </motion.div>
  );
}