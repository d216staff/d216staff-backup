
import React from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Check, X, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom"; // Import useNavigate

export default function Memberships() {
  const navigate = useNavigate(); // Initialize useNavigate hook

  // Helper function to create page URLs.
  // In a real application, this might come from a routing context or a utility file.
  // For this context, we'll define a simple one that prepends a '/' if not present.
  const createPageUrl = (path) => {
    // Basic implementation: ensures path starts with a '/' for direct navigation
    // This function's exact implementation might vary based on your routing setup.
    return path.startsWith('/') ? path : `/${path}`;
  };

  const tiers = [
    {
      name: "ONLINE",
      subtitle: "Member",
      price: "$19.99",
      yearlyPrice: "$199",
      image: "https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/68f7fc9d2aadfb3dbee6232e/c34167748_District216_Header_OnlineMember-1-1536x864.jpg",
      description: "Online Community & Curriculum with the added benefit of discount codes to all District216 Events.",
      features: [
        "Access to D216 Online Community",
        "District House Events (25% Off)",
        "Marquee Events (50% Off)",
        "Guest Tickets for Marquee Events (50% Off)",
        "Access to Online Curriculum"
      ]
    },
    {
      name: "TDH",
      subtitle: "Member",
      price: "$64.99",
      yearlyPrice: "$649",
      image: "https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/68f7fc9d2aadfb3dbee6232e/e22c00135_District216_Header_TDHMember-1-300x300.jpg",
      description: "Select evenings at The District House, 50% off Marquee Events, and access the online community & curriculum.",
      popular: true,
      features: [
        "Access to The District House (3 Events / Month)",
        "Guest Tickets to The District House (6 / Year)",
        "Marquee Events (50% Off)",
        "Guest Tickets for Marquee Events (50% Off)",
        "Access to Online Curriculum"
      ]
    },
    {
      name: "MARQUEE",
      subtitle: "Member",
      price: "$140",
      yearlyPrice: "$1,499",
      image: "https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/68f7fc9d2aadfb3dbee6232e/dacd0a8ec_District216_Header_MarqueeMember-1-300x300.jpg",
      description: "All Marquee Events, all evenings The District House, co-create an evening, and access the online curriculum.",
      features: [
        "Priority Attendance of Marquee Events",
        "Guest Tickets to Marquee Events (4 guests / Year)",
        "Unlimited Access to The District House",
        "Discount on Sponsorships (10%)",
        "Access to Online Curriculum"
      ]
    },
    {
      name: "BUSINESS",
      subtitle: "Member",
      price: "$299",
      yearlyPrice: "$2,999",
      image: "https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/68f7fc9d2aadfb3dbee6232e/03d647ed1_District216_Header_BusinessMember-1-300x300.jpg",
      description: "Access to all Marquee Events, evenings at The District House, co-create an evening, bring guests and be promoted!",
      features: [
        "Priority Attendance of Marquee Events (+2 Representatives)",
        "Guest Tickets to Marquee Events (4 / Year)",
        "Unlimited Access to The District House (+2 Representatives)",
        "Guest Tickets to The District House (12 Guests / Year)",
        "Co-Created Evening (1 / Year)",
        "Featured Journal, Newsletter & Social Media Posts",
        "Sponsorship Discount (30%)"
      ]
    }
  ];

  const comparisonFeatures = [
    { name: "Online Community", online: true, tdh: true, marquee: true, business: true },
    { name: "Online Curriculum", online: true, tdh: true, marquee: true, business: true },
    { name: "Concierge Service Discount", online: true, tdh: true, marquee: true, business: true },
    { name: "Event Representatives", online: false, tdh: false, marquee: false, business: "3 People" },
    { name: "The District House Events", online: "25% Discount", tdh: true, marquee: true, business: true },
    { name: "The District House (Guest Tickets)", online: false, tdh: "6 / Year", marquee: "8 / Year", business: "12 / Year" },
    { name: "Marquee Events", online: "50% Discount", tdh: "50% Discount", marquee: true, business: true },
    { name: "Marquee Events (Guest Tickets)", online: "50% Discount", tdh: "50% Discount", marquee: "4 / Year", business: "4 / Year" },
    { name: "Featured Journal & Social Media", online: false, tdh: false, marquee: false, business: true },
    { name: "Sponsorship Discount", online: false, tdh: false, marquee: "10%", business: "30%" }
  ];

  return (
    <div className="pb-6">
      {/* Header */}
      <div className="px-4 pt-6 pb-6 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Sparkles className="w-12 h-12 text-[#3210FC] mx-auto mb-4" />
          <h1 className="text-2xl md:text-3xl font-bold text-white mb-3">
            Purchase A Membership
          </h1>
          <p className="text-[#727CFF] text-sm">
            Choose the experience that aligns with your journey
          </p>
        </motion.div>
      </div>

      {/* Membership Cards */}
      <div className="px-4 space-y-4 mb-8">
        {tiers.map((tier, index) => (
          <motion.div
            key={tier.name}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
          >
            <Card className="relative overflow-hidden border-[#3210FC]/50 bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm">
              {tier.popular && (
                <div className="absolute top-3 right-3 z-10">
                  <div className="bg-gradient-to-r from-yellow-500 to-orange-500 text-white text-xs font-bold px-3 py-1 rounded-full">
                    POPULAR
                  </div>
                </div>
              )}

              {/* Header with Image */}
              <div className="relative h-32 overflow-hidden">
                <img 
                  src={tier.image} 
                  alt={`${tier.name} Member`}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#20124D] to-transparent" />
                <div className="absolute bottom-3 left-3 right-3">
                  <div className="text-white text-2xl font-bold">{tier.name}</div>
                  <div className="text-white text-sm uppercase tracking-wider">{tier.subtitle}</div>
                </div>
              </div>

              {/* Pricing */}
              <div className="p-4 border-b border-[#3210FC]/50">
                <div className="flex items-baseline gap-2 mb-1">
                  <span className="text-xs text-[#727CFF]">FROM:</span>
                  <span className="text-2xl font-bold text-white">{tier.price}</span>
                  <span className="text-[#727CFF]">/ month</span>
                </div>
                <div className="text-sm text-[#727CFF]">
                  or {tier.yearlyPrice} / year
                </div>
              </div>

              {/* Description */}
              <div className="p-4 border-b border-[#3210FC]/50">
                <p className="text-sm text-[#FEFEFE]">{tier.description}</p>
              </div>

              {/* Features */}
              <div className="p-4">
                <ul className="space-y-3 mb-4">
                  {tier.features.map((feature, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-green-400 flex-shrink-0 mt-0.5" />
                      <span className="text-sm text-[#FEFEFE]">{feature}</span>
                    </li>
                  ))}
                </ul>

                <div className="space-y-2">
                  <Button 
                    className="w-full bg-gradient-to-r from-[#3210FC] to-[#727CFF] hover:from-[#2808d4] hover:to-[#5a6ce6] text-white"
                    onClick={() => navigate(createPageUrl(`Checkout?tier=${tier.name.toLowerCase().replace(' ', '_')}&cycle=monthly`))}
                  >
                    Select Monthly - {tier.price}
                  </Button>
                  <Button 
                    variant="outline"
                    className="w-full border-[#3210FC]/50 text-[#727CFF] hover:bg-[#3210FC]/10"
                    onClick={() => navigate(createPageUrl(`Checkout?tier=${tier.name.toLowerCase().replace(' ', '_')}&cycle=yearly`))}
                  >
                    Select Yearly - {tier.yearlyPrice}
                  </Button>
                </div>
              </div>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Plan Comparison */}
      <div className="px-4 mb-8">
        <h2 className="text-2xl font-bold text-white mb-4 text-center">Plan Comparison</h2>
        <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/50 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#3210FC]/50">
                  <th className="text-left p-3 text-[#727CFF] font-semibold"></th>
                  <th className="p-3 text-white font-semibold text-center">Online</th>
                  <th className="p-3 text-white font-semibold text-center">TDH</th>
                  <th className="p-3 text-white font-semibold text-center">Marquee</th>
                  <th className="p-3 text-white font-semibold text-center">Business</th>
                </tr>
              </thead>
              <tbody>
                {comparisonFeatures.map((feature, idx) => (
                  <tr key={idx} className="border-b border-[#3210FC]/30">
                    <td className="p-3 text-[#FEFEFE]">{feature.name}</td>
                    <td className="p-3 text-center">
                      {typeof feature.online === 'boolean' ? (
                        feature.online ? (
                          <Check className="w-5 h-5 text-green-400 mx-auto" />
                        ) : (
                          <X className="w-5 h-5 text-gray-600 mx-auto" />
                        )
                      ) : (
                        <span className="text-[#727CFF] text-xs">{feature.online}</span>
                      )}
                    </td>
                    <td className="p-3 text-center">
                      {typeof feature.tdh === 'boolean' ? (
                        feature.tdh ? (
                          <Check className="w-5 h-5 text-green-400 mx-auto" />
                        ) : (
                          <X className="w-5 h-5 text-gray-600 mx-auto" />
                        )
                      ) : (
                        <span className="text-[#727CFF] text-xs">{feature.tdh}</span>
                      )}
                    </td>
                    <td className="p-3 text-center">
                      {typeof feature.marquee === 'boolean' ? (
                        feature.marquee ? (
                          <Check className="w-5 h-5 text-green-400 mx-auto" />
                        ) : (
                          <X className="w-5 h-5 text-gray-600 mx-auto" />
                        )
                      ) : (
                        <span className="text-[#727CFF] text-xs">{feature.marquee}</span>
                      )}
                    </td>
                    <td className="p-3 text-center">
                      {typeof feature.business === 'boolean' ? (
                        feature.business ? (
                          <Check className="w-5 h-5 text-green-400 mx-auto" />
                        ) : (
                          <X className="w-5 h-5 text-gray-600 mx-auto" />
                        )
                      ) : (
                        <span className="text-[#727CFF] text-xs">{feature.business}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
