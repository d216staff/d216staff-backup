import React from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Check, X, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function Memberships() {
  const navigate = useNavigate();

  const { data: plans, isLoading } = useQuery({
    queryKey: ['active-subscription-plans'],
    queryFn: async () => {
      const allPlans = await base44.entities.SubscriptionPlan.list('sort_order');
      return allPlans.filter(p => p.is_active);
    },
    initialData: [],
  });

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

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-[#727CFF]">Loading plans...</div>
      </div>
    );
  }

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
        {plans.map((plan, index) => (
          <motion.div
            key={plan.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
          >
            <Card className="relative overflow-hidden border-[#3210FC]/50 bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm">
              {plan.is_popular && (
                <div className="absolute top-3 right-3 z-10">
                  <div className="bg-gradient-to-r from-yellow-500 to-orange-500 text-white text-xs font-bold px-3 py-1 rounded-full">
                    POPULAR
                  </div>
                </div>
              )}

              {/* Header with Image */}
              {plan.image_url && (
                <div className="relative h-32 overflow-hidden">
                  <img 
                    src={plan.image_url} 
                    alt={plan.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#20124D] to-transparent" />
                  <div className="absolute bottom-3 left-3 right-3">
                    <div className="text-white text-2xl font-bold">{plan.name.split(' ')[0]}</div>
                    <div className="text-white text-sm uppercase tracking-wider">
                      {plan.name.split(' ').slice(1).join(' ')}
                    </div>
                  </div>
                </div>
              )}

              {/* Pricing */}
              <div className="p-4 border-b border-[#3210FC]/50">
                <div className="flex items-baseline gap-2 mb-1">
                  <span className="text-xs text-[#727CFF]">FROM:</span>
                  <span className="text-2xl font-bold text-white">${plan.monthly_price.toFixed(2)}</span>
                  <span className="text-[#727CFF]">/ month</span>
                </div>
                <div className="text-sm text-[#727CFF]">
                  or ${plan.yearly_price.toFixed(2)} / year
                </div>
              </div>

              {/* Description */}
              {plan.description && (
                <div className="p-4 border-b border-[#3210FC]/50">
                  <p className="text-sm text-[#FEFEFE]">{plan.description}</p>
                </div>
              )}

              {/* Features */}
              <div className="p-4">
                {plan.features && plan.features.length > 0 && (
                  <ul className="space-y-3 mb-4">
                    {plan.features.map((feature, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <Check className="w-4 h-4 text-green-400 flex-shrink-0 mt-0.5" />
                        <span className="text-sm text-[#FEFEFE]">{feature}</span>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="space-y-2">
                  <Button 
                    className="w-full bg-gradient-to-r from-[#3210FC] to-[#727CFF] hover:from-[#2808d4] hover:to-[#5a6ce6] text-white"
                    onClick={() => navigate(createPageUrl(`Checkout?tier=${plan.tier_id}&cycle=monthly`))}
                  >
                    Select Monthly - ${plan.monthly_price.toFixed(2)}
                  </Button>
                  <Button 
                    variant="outline"
                    className="w-full border-[#3210FC]/50 text-[#727CFF] hover:bg-[#3210FC]/10"
                    onClick={() => navigate(createPageUrl(`Checkout?tier=${plan.tier_id}&cycle=yearly`))}
                  >
                    Select Yearly - ${plan.yearly_price.toFixed(2)}
                  </Button>
                </div>
              </div>
            </Card>
          </motion.div>
        ))}
      </div>

      {plans.length === 0 && (
        <div className="text-center py-20 px-4">
          <Sparkles className="w-16 h-16 text-[#727CFF] mx-auto mb-4" />
          <p className="text-[#FEFEFE] text-lg">No membership plans available at the moment</p>
          <p className="text-[#727CFF] text-sm">Check back soon!</p>
        </div>
      )}

      {/* Plan Comparison */}
      {plans.length > 0 && (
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
      )}
    </div>
  );
}