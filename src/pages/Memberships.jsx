import React from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Check, Sparkles } from "lucide-react";
import { motion } from "framer-motion";

export default function Memberships() {
  const tiers = [
    {
      name: "Online",
      price: "$19.99",
      period: "month",
      color: "from-pink-500 to-purple-600",
      image: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800&q=80",
      benefits: [
        "Access to D216 Online Community",
        "District House Events (25% Off)",
        "Marquee Events (50% Off)",
        "Guest Tickets for Marquee Events (50% Off)",
        "Access to Online Curriculum"
      ]
    },
    {
      name: "TDH",
      price: "$64.99",
      period: "month",
      color: "from-blue-500 to-cyan-600",
      image: "https://images.unsplash.com/photo-1419242902214-272b3f66ee7a?w=800&q=80",
      popular: true,
      benefits: [
        "Access to The District House (3 Events / Month)",
        "Guest Tickets to The District House (6 / Year)",
        "Marquee Events (50% Off)",
        "Guest Tickets for Marquee Events (50% Off)",
        "Access to Online Curriculum"
      ]
    },
    {
      name: "Marquee",
      price: "$140",
      period: "month",
      color: "from-purple-500 to-pink-600",
      image: "https://images.unsplash.com/photo-1462331940025-496dfbfc7564?w=800&q=80",
      benefits: [
        "All Marquee Events, all evenings",
        "The District House Events, co-create an evening",
        "Access the online curriculum",
        "Priority Attendance of Marquee Events",
        "Guest Tickets to Marquee Events (4 guests / year)",
        "Unlimited Access to The District House",
        "Discount on Sponsorships (10%)",
        "Access to Online Curriculum"
      ]
    },
    {
      name: "Business",
      price: "$299",
      period: "month",
      color: "from-indigo-600 to-purple-700",
      image: "https://images.unsplash.com/photo-1506318137071-a8e063b4bec0?w=800&q=80",
      benefits: [
        "Access to all Marquee Events, evenings at the District House",
        "Co-create an evening, bring guests and co-partners",
        "Priority Attendance of Marquee Events (+2 Representatives)",
        "Guest Tickets to Marquee Events (4 / Year)",
        "Unlimited Access to The District House (+2 Representatives)",
        "Guest Tickets to The District House (12 Guests / Year)",
        "Co-Created Evening (1 / Year)",
        "Access to Online Curriculum"
      ]
    }
  ];

  return (
    <div className="min-h-screen py-12 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <Sparkles className="w-12 h-12 text-purple-400 mx-auto mb-4" />
            <h1 className="text-5xl font-bold text-white mb-4">
              Membership Tiers
            </h1>
            <p className="text-xl text-purple-300 max-w-2xl mx-auto">
              Choose the experience that aligns with your journey of consciousness expansion
            </p>
          </motion.div>
        </div>

        {/* Membership Cards */}
        <div className="grid md:grid-cols-2 gap-8">
          {tiers.map((tier, index) => (
            <motion.div
              key={tier.name}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Card className="relative overflow-hidden border-purple-700/50 bg-gradient-to-br from-purple-900/40 to-transparent backdrop-blur-sm">
                {tier.popular && (
                  <div className="absolute top-4 right-4 z-10">
                    <div className="bg-gradient-to-r from-yellow-500 to-orange-500 text-white text-xs font-bold px-3 py-1 rounded-full">
                      MOST POPULAR
                    </div>
                  </div>
                )}

                {/* Header with Image */}
                <div className="relative h-56 overflow-hidden">
                  <div className={`absolute inset-0 bg-gradient-to-br ${tier.color} opacity-70`} />
                  <img 
                    src={tier.image} 
                    alt={tier.name}
                    className="w-full h-full object-cover mix-blend-overlay"
                  />
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <div className="text-white text-4xl font-bold mb-1">{tier.name}</div>
                    <div className="text-white text-lg uppercase tracking-wider">Member</div>
                  </div>
                </div>

                {/* Pricing */}
                <div className="p-8 text-center border-b border-purple-700/50">
                  <div className="flex items-baseline justify-center gap-2">
                    <span className="text-sm text-purple-400">FROM</span>
                    <span className="text-4xl font-bold text-white">{tier.price}</span>
                    <span className="text-purple-300">/ {tier.period}</span>
                  </div>
                  {tier.period === "month" && (
                    <div className="text-sm text-purple-400 mt-1">
                      or ${(parseFloat(tier.price.replace('$', '')) * 12 * 0.9).toFixed(2)} / year
                    </div>
                  )}
                </div>

                {/* Benefits */}
                <div className="p-8">
                  <ul className="space-y-4">
                    {tier.benefits.map((benefit, i) => (
                      <li key={i} className="flex items-start gap-3">
                        <Check className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                        <span className="text-purple-200">{benefit}</span>
                      </li>
                    ))}
                  </ul>

                  <Button 
                    className={`w-full mt-8 bg-gradient-to-r ${tier.color} hover:opacity-90 text-white text-lg py-6`}
                  >
                    Select {tier.name}
                  </Button>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Additional Info */}
        <div className="mt-16 text-center">
          <div className="bg-gradient-to-r from-purple-900/60 to-blue-900/60 backdrop-blur-sm border border-purple-700/50 rounded-2xl p-8 max-w-3xl mx-auto">
            <h3 className="text-2xl font-bold text-white mb-4">
              Currently operating full-time in Santa Barbara, California
            </h3>
            <p className="text-purple-200 mb-2">
              plus exclusive events in select communities nationwide.
            </p>
            <p className="text-purple-300 italic text-lg mt-6">
              Healing for the 21st Century.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}