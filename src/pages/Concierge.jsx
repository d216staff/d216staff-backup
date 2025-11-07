import React, { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Sparkles, UserCheck, Calendar, Heart, ArrowRight } from "lucide-react";
import { motion } from "framer-motion";
import Assessment from "../components/concierge/Assessment";

export default function Concierge() {
  const [assessmentOpen, setAssessmentOpen] = useState(false);

  const steps = [
    {
      number: "1",
      title: "Take Our 5 Minute Assessment",
      description: "Help us understand your goals, needs, and where you are on your journey",
      icon: UserCheck
    },
    {
      number: "2",
      title: "Schedule Your Consultation",
      description: "Connect with our compassionate concierge team for a personalized session",
      icon: Calendar
    },
    {
      number: "3",
      title: "Begin Your Healing Journey",
      description: "We pair you with vetted practitioners designed for transformation",
      icon: Heart
    }
  ];

  return (
    <div className="pb-6">
      {/* Hero */}
      <div className="px-4 pt-6 pb-8 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Sparkles className="w-12 h-12 text-[#3210FC] mx-auto mb-4" />
          <h1 className="text-3xl font-bold text-white mb-3">
            The JourneyŌM<br/>Seeker Experience
          </h1>
          <p className="text-[#727CFF] mb-6">
            Personal access to our wellness concierge team
          </p>
          <div className="bg-gradient-to-r from-[#3210FC]/40 to-[#727CFF]/40 backdrop-blur-sm border border-[#3210FC]/50 rounded-2xl p-6">
            <p className="text-[#FEFEFE] italic">
              Your healing journey starts with one decision—take the step toward the life you deserve.
            </p>
          </div>
        </motion.div>
      </div>

      {/* Steps */}
      <div className="px-4 mb-8">
        <h2 className="text-xl font-bold text-white mb-6 text-center">Your JourneyŌM Path</h2>
        <div className="space-y-4">
          {steps.map((step, index) => (
            <motion.div
              key={step.number}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/50 p-4">
                <div className="flex gap-4">
                  <div className="flex-shrink-0">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#3210FC] to-[#727CFF] flex items-center justify-center">
                      <step.icon className="w-6 h-6 text-white" />
                    </div>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <div className="w-6 h-6 rounded-full bg-[#3210FC] flex items-center justify-center">
                        <span className="text-white text-xs font-bold">{step.number}</span>
                      </div>
                      <h3 className="font-semibold text-white text-sm">{step.title}</h3>
                    </div>
                    <p className="text-sm text-[#727CFF]">{step.description}</p>
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Features */}
      <div className="px-4 mb-8">
        <h2 className="text-xl font-bold text-white mb-4">What You Get</h2>
        <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/50 p-4 space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-2 h-2 rounded-full bg-[#3210FC] mt-2" />
            <div>
              <h3 className="font-semibold text-white mb-1">Personal Access to Our Team</h3>
              <p className="text-sm text-[#727CFF]">Get paired with the right practitioner, guide, event or retreat</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-2 h-2 rounded-full bg-[#3210FC] mt-2" />
            <div>
              <h3 className="font-semibold text-white mb-1">Design Your Experience</h3>
              <p className="text-sm text-[#727CFF]">Tailor your psychedelic journey to meet your specific goals</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-2 h-2 rounded-full bg-[#3210FC] mt-2" />
            <div>
              <h3 className="font-semibold text-white mb-1">Curated & Vetted Network</h3>
              <p className="text-sm text-[#727CFF]">Access recommendations through our trusted network of practitioners</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-2 h-2 rounded-full bg-[#3210FC] mt-2" />
            <div>
              <h3 className="font-semibold text-white mb-1">Ongoing Support</h3>
              <p className="text-sm text-[#727CFF]">Integration guidance and resources to support your healing journey</p>
            </div>
          </div>
        </Card>
      </div>

      {/* CTA */}
      <div className="px-4">
        <Button 
          onClick={() => setAssessmentOpen(true)}
          className="w-full bg-gradient-to-r from-[#3210FC] to-[#727CFF] hover:from-[#2808d4] hover:to-[#5a6ce6] text-white py-6"
        >
          Take Our 5 Minute Assessment
          <ArrowRight className="ml-2 w-5 h-5" />
        </Button>
        <p className="text-center text-[#727CFF] text-xs mt-3">
          Once we receive your assessment, we'll schedule your consultation
        </p>
      </div>

      {/* Assessment Modal */}
      <Assessment isOpen={assessmentOpen} onClose={() => setAssessmentOpen(false)} />
    </div>
  );
}