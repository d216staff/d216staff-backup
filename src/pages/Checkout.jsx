
import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, CreditCard, Lock, ArrowLeft, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function Checkout() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const urlParams = new URLSearchParams(window.location.search);
  const tier = urlParams.get('tier') || 'online';
  const cycle = urlParams.get('cycle') || 'monthly';

  const [step, setStep] = useState(1);
  const [processing, setProcessing] = useState(false);
  const [orderComplete, setOrderComplete] = useState(false);
  const [orderId, setOrderId] = useState(null);

  const [formData, setFormData] = useState({
    // Personal Info
    full_name: '',
    email: '',
    phone: '',
    
    // Billing Address
    street_address: '',
    city: '',
    state: '',
    zip_code: '',
    country: 'USA',
    
    // Payment Info (Demo)
    card_number: '',
    card_name: '',
    expiry: '',
    cvv: '',
  });

  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: () => base44.auth.me().catch(() => null),
  });

  const membershipTiers = {
    online: { 
      name: "Online Member", 
      monthly: 19.99, 
      yearly: 199,
      description: "Access to online community and curriculum"
    },
    tdh: { 
      name: "TDH Member", 
      monthly: 64.99, 
      yearly: 649,
      description: "The District House events + online access"
    },
    marquee: { 
      name: "Marquee Member", 
      monthly: 140, 
      yearly: 1499,
      description: "All marquee events + unlimited District House"
    },
    business: { 
      name: "Business Member", 
      monthly: 299, 
      yearly: 2999,
      description: "Full access + business benefits"
    },
  };

  const selectedTier = membershipTiers[tier];
  const amount = cycle === 'monthly' ? selectedTier.monthly : selectedTier.yearly;
  const tax = amount * 0.08; // 8% demo tax
  const total = amount + tax;

  const createSubscriptionMutation = useMutation({
    mutationFn: async (orderData) => {
      // Create subscription
      const subscription = await base44.entities.Subscription.create({
        user_email: orderData.email,
        membership_tier: tier,
        status: 'active',
        billing_cycle: cycle,
        amount: amount,
        start_date: new Date().toISOString().split('T')[0],
        end_date: new Date(Date.now() + (cycle === 'monthly' ? 30 : 365) * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        auto_renew: true
      });

      // Create order record
      const orderNumber = `ORD-${Date.now()}`;
      const order = await base44.entities.Order.create({
        user_email: orderData.email,
        order_number: orderNumber,
        items: [{
          name: `${selectedTier.name} - ${cycle}`,
          quantity: 1,
          price: amount
        }],
        total: total,
        status: 'completed',
        payment_method: 'demo_card'
      });

      // Create billing address
      await base44.entities.Address.create({
        user_email: orderData.email,
        type: 'billing',
        street_address: orderData.street_address,
        city: orderData.city,
        state: orderData.state,
        zip_code: orderData.zip_code,
        country: orderData.country,
        is_default: true
      });

      // Send welcome email
      try {
        await base44.functions.invoke('sendEmail', {
          type: 'welcome_member',
          data: {
            recipient_email: orderData.email,
            user_name: orderData.full_name,
            membership_tier: selectedTier.name,
            billing_cycle: cycle,
            order_number: orderNumber,
            app_url: window.location.origin
          }
        });

        // Create welcome notification
        await base44.entities.Notification.create({
          user_email: orderData.email,
          title: "Welcome to District 216! 🎉",
          message: `Your ${selectedTier.name} membership is now active. Start exploring events, videos, and the community!`,
          type: "membership",
          action_url: createPageUrl('Events')
        });
      } catch (emailError) {
        console.error('Failed to send welcome email:', emailError);
        // Don't fail the order if email fails
      }

      return { subscription, order, orderNumber };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['subscription'] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['addresses'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      setOrderId(data.orderNumber);
      setOrderComplete(true);
      toast.success('Welcome to District 216! 🎉');
    },
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (step === 1) {
      if (!formData.full_name || !formData.email) {
        toast.error('Please fill in all required fields');
        return;
      }
      setStep(2);
    } else if (step === 2) {
      if (!formData.street_address || !formData.city || !formData.state || !formData.zip_code) {
        toast.error('Please fill in all address fields');
        return;
      }
      setStep(3);
    } else if (step === 3) {
      if (!formData.card_number || !formData.card_name || !formData.expiry || !formData.cvv) {
        toast.error('Please fill in all payment details');
        return;
      }
      
      // Simulate payment processing
      setProcessing(true);
      setTimeout(() => {
        createSubscriptionMutation.mutate(formData);
        setProcessing(false);
      }, 2000);
    }
  };

  if (orderComplete) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-12">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-lg w-full"
        >
          <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/50 p-8 text-center">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2, type: "spring" }}
            >
              <CheckCircle className="w-20 h-20 text-green-500 mx-auto mb-6" />
            </motion.div>
            
            <h1 className="text-3xl font-bold text-white mb-2">Welcome to District 216!</h1>
            <p className="text-[#727CFF] mb-6">Your membership is now active</p>
            
            <div className="bg-[#3210FC]/20 rounded-lg p-6 mb-6 text-left">
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#727CFF]">Order Number:</span>
                  <span className="text-white font-mono">{orderId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#727CFF]">Membership:</span>
                  <span className="text-white">{selectedTier.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#727CFF]">Billing:</span>
                  <span className="text-white capitalize">{cycle}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#727CFF]">Amount:</span>
                  <span className="text-white font-bold">${total.toFixed(2)}</span>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <Button 
                onClick={() => navigate(createPageUrl("Events"))}
                className="w-full bg-[#3210FC] hover:bg-[#3210FC]/90 text-white"
              >
                Browse Events
              </Button>
              <Button 
                onClick={() => navigate(createPageUrl("Profile"))}
                variant="outline"
                className="w-full border-[#3210FC]/50 text-[#727CFF]"
              >
                View Profile
              </Button>
            </div>

            <p className="text-[#727CFF] text-sm mt-6">
              A confirmation email has been sent to {formData.email}
            </p>
          </Card>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-12 px-4">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <Button
            variant="ghost"
            onClick={() => navigate(createPageUrl("Memberships"))}
            className="text-[#727CFF] hover:text-white mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Memberships
          </Button>
          <h1 className="text-3xl font-bold text-white mb-2">Checkout</h1>
          <p className="text-[#727CFF]">Complete your membership purchase</p>
        </div>

        {/* Progress Steps */}
        <div className="flex items-center justify-center mb-8 gap-4">
          {[1, 2, 3].map((num) => (
            <React.Fragment key={num}>
              <div className="flex items-center gap-2">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${
                  step >= num ? 'bg-[#3210FC] text-white' : 'bg-[#3210FC]/20 text-[#727CFF]'
                }`}>
                  {num}
                </div>
                <span className={`hidden sm:inline ${step >= num ? 'text-white' : 'text-[#727CFF]'}`}>
                  {num === 1 ? 'Info' : num === 2 ? 'Address' : 'Payment'}
                </span>
              </div>
              {num < 3 && (
                <div className={`w-12 h-1 rounded ${step > num ? 'bg-[#3210FC]' : 'bg-[#3210FC]/20'}`} />
              )}
            </React.Fragment>
          ))}
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Main Form */}
          <div className="lg:col-span-2">
            <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/50 p-6">
              <form onSubmit={handleSubmit} className="space-y-6">
                <AnimatePresence mode="wait">
                  {/* Step 1: Personal Info */}
                  {step === 1 && (
                    <motion.div
                      key="step1"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      className="space-y-4"
                    >
                      <h2 className="text-xl font-bold text-white mb-4">Personal Information</h2>
                      
                      <div>
                        <label className="block text-sm text-[#727CFF] mb-2">Full Name *</label>
                        <Input
                          value={formData.full_name}
                          onChange={(e) => setFormData({...formData, full_name: e.target.value})}
                          className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white"
                          placeholder="John Doe"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm text-[#727CFF] mb-2">Email *</label>
                        <Input
                          type="email"
                          value={formData.email}
                          onChange={(e) => setFormData({...formData, email: e.target.value})}
                          className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white"
                          placeholder="john@example.com"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm text-[#727CFF] mb-2">Phone</label>
                        <Input
                          type="tel"
                          value={formData.phone}
                          onChange={(e) => setFormData({...formData, phone: e.target.value})}
                          className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white"
                          placeholder="(555) 123-4567"
                        />
                      </div>
                    </motion.div>
                  )}

                  {/* Step 2: Billing Address */}
                  {step === 2 && (
                    <motion.div
                      key="step2"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      className="space-y-4"
                    >
                      <h2 className="text-xl font-bold text-white mb-4">Billing Address</h2>
                      
                      <div>
                        <label className="block text-sm text-[#727CFF] mb-2">Street Address *</label>
                        <Input
                          value={formData.street_address}
                          onChange={(e) => setFormData({...formData, street_address: e.target.value})}
                          className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white"
                          placeholder="123 Main St"
                          required
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm text-[#727CFF] mb-2">City *</label>
                          <Input
                            value={formData.city}
                            onChange={(e) => setFormData({...formData, city: e.target.value})}
                            className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white"
                            placeholder="Chicago"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-sm text-[#727CFF] mb-2">State *</label>
                          <Input
                            value={formData.state}
                            onChange={(e) => setFormData({...formData, state: e.target.value})}
                            className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white"
                            placeholder="IL"
                            required
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm text-[#727CFF] mb-2">ZIP Code *</label>
                          <Input
                            value={formData.zip_code}
                            onChange={(e) => setFormData({...formData, zip_code: e.target.value})}
                            className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white"
                            placeholder="60601"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-sm text-[#727CFF] mb-2">Country *</label>
                          <Select 
                            value={formData.country} 
                            onValueChange={(val) => setFormData({...formData, country: val})}
                          >
                            <SelectTrigger className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="USA">United States</SelectItem>
                              <SelectItem value="Canada">Canada</SelectItem>
                              <SelectItem value="UK">United Kingdom</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {/* Step 3: Payment */}
                  {step === 3 && (
                    <motion.div
                      key="step3"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      className="space-y-4"
                    >
                      <div className="flex items-center justify-between mb-4">
                        <h2 className="text-xl font-bold text-white">Payment Information</h2>
                        <Lock className="w-5 h-5 text-green-500" />
                      </div>

                      <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-3 mb-4">
                        <p className="text-yellow-500 text-sm">
                          🔒 Demo Mode: Use any test card number (e.g., 4242 4242 4242 4242)
                        </p>
                      </div>
                      
                      <div>
                        <label className="block text-sm text-[#727CFF] mb-2">Card Number *</label>
                        <div className="relative">
                          <Input
                            value={formData.card_number}
                            onChange={(e) => setFormData({...formData, card_number: e.target.value})}
                            className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white pl-10"
                            placeholder="4242 4242 4242 4242"
                            maxLength={19}
                            required
                          />
                          <CreditCard className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#727CFF]" />
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm text-[#727CFF] mb-2">Cardholder Name *</label>
                        <Input
                          value={formData.card_name}
                          onChange={(e) => setFormData({...formData, card_name: e.target.value})}
                          className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white"
                          placeholder="John Doe"
                          required
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm text-[#727CFF] mb-2">Expiry Date *</label>
                          <Input
                            value={formData.expiry}
                            onChange={(e) => setFormData({...formData, expiry: e.target.value})}
                            className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white"
                            placeholder="MM/YY"
                            maxLength={5}
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-sm text-[#727CFF] mb-2">CVV *</label>
                          <Input
                            value={formData.cvv}
                            onChange={(e) => setFormData({...formData, cvv: e.target.value})}
                            className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white"
                            placeholder="123"
                            maxLength={4}
                            required
                          />
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Form Actions */}
                <div className="flex gap-3 pt-4">
                  {step > 1 && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setStep(step - 1)}
                      className="flex-1 border-[#3210FC]/50 text-[#727CFF]"
                      disabled={processing}
                    >
                      Back
                    </Button>
                  )}
                  <Button
                    type="submit"
                    className="flex-1 bg-[#3210FC] hover:bg-[#3210FC]/90 text-white"
                    disabled={processing}
                  >
                    {processing ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Processing...
                      </>
                    ) : step === 3 ? (
                      `Pay $${total.toFixed(2)}`
                    ) : (
                      'Continue'
                    )}
                  </Button>
                </div>
              </form>
            </Card>
          </div>

          {/* Order Summary Sidebar */}
          <div className="lg:col-span-1">
            <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/50 p-6 sticky top-24">
              <h2 className="text-xl font-bold text-white mb-4">Order Summary</h2>
              
              <div className="space-y-4">
                <div className="bg-[#3210FC]/20 rounded-lg p-4">
                  <h3 className="font-semibold text-white mb-1">{selectedTier.name}</h3>
                  <p className="text-sm text-[#727CFF] mb-2">{selectedTier.description}</p>
                  <Badge className="bg-[#3210FC] text-white capitalize">{cycle}</Badge>
                </div>

                <div className="space-y-3 text-sm border-t border-[#3210FC]/30 pt-4">
                  <div className="flex justify-between">
                    <span className="text-[#727CFF]">Subtotal</span>
                    <span className="text-white">${amount.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#727CFF]">Tax</span>
                    <span className="text-white">${tax.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-lg font-bold border-t border-[#3210FC]/30 pt-3">
                    <span className="text-white">Total</span>
                    <span className="text-white">${total.toFixed(2)}</span>
                  </div>
                </div>

                <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-3">
                  <p className="text-green-400 text-sm">
                    ✓ {cycle === 'yearly' ? 'Save 2 months!' : 'Cancel anytime'}
                  </p>
                </div>

                <div className="text-xs text-[#727CFF] space-y-1">
                  <p>• Instant access after payment</p>
                  <p>• Auto-renewal (cancel anytime)</p>
                  <p>• Secure encrypted payment</p>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
