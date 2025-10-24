import React, { useEffect, useRef, useState } from 'react';
import { Html5QrcodeScanner, Html5Qrcode } from 'html5-qrcode';
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Camera, X, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';

export default function QRScanner({ onScan, onClose }) {
  const scannerRef = useRef(null);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState(null);
  const html5QrCodeRef = useRef(null);

  useEffect(() => {
    const startScanner = async () => {
      try {
        const config = {
          fps: 10,
          qrbox: { width: 250, height: 250 },
          aspectRatio: 1.0,
        };

        html5QrCodeRef.current = new Html5Qrcode("qr-reader");

        await html5QrCodeRef.current.start(
          { facingMode: "environment" },
          config,
          (decodedText) => {
            console.log('QR Code detected:', decodedText);
            onScan(decodedText);
            stopScanner();
          },
          (errorMessage) => {
            // Ignore error messages during scanning (they're frequent)
          }
        );

        setScanning(true);
        setError(null);
      } catch (err) {
        console.error('Scanner error:', err);
        setError('Failed to start camera. Please check permissions.');
      }
    };

    const stopScanner = async () => {
      if (html5QrCodeRef.current?.isScanning) {
        try {
          await html5QrCodeRef.current.stop();
          html5QrCodeRef.current.clear();
        } catch (err) {
          console.error('Error stopping scanner:', err);
        }
      }
      setScanning(false);
    };

    startScanner();

    return () => {
      stopScanner();
    };
  }, [onScan]);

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
              <h2 className="text-xl font-bold text-white">Scan QR Code</h2>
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

          {error ? (
            <div className="bg-red-600/20 border border-red-600/50 rounded-lg p-4 mb-4">
              <div className="flex items-center gap-2 text-red-400">
                <AlertCircle className="w-5 h-5" />
                <p className="text-sm">{error}</p>
              </div>
            </div>
          ) : (
            <>
              <div id="qr-reader" className="w-full rounded-lg overflow-hidden mb-4"></div>
              
              <div className="bg-[#3210FC]/20 border border-[#3210FC]/50 rounded-lg p-4 text-center">
                <p className="text-[#727CFF] text-sm">
                  Position the QR code within the frame to scan
                </p>
              </div>
            </>
          )}
        </Card>
      </div>
    </motion.div>
  );
}