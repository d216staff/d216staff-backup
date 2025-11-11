
import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, CreditCard, Lock, ArrowLeft, Loader2, Check } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function Checkout() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const urlParams = new URLSearchParams(window.location.search);
  const checkoutType = urlParams.get('type') || 'membership';
  const tier = urlParams.get('tier') || 'online';
  const cycle = urlParams.get('cycle') || 'monthly';

  const [step, setStep] = useState(1);
  const [processing, setProcessing] = useState(false);
  const [orderComplete, setOrderComplete] = useState(false);
  const [orderId, setOrderId] = useState(null);

  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    phone: '',
    street_address: '',
    city: '',
    state: '',
    zip_code: '',
    country: 'USA',
    card_number: '',
    card_name: '',
    expiry: '',
    cvv: '',
  });

  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: () => base44.auth.me().catch(() => null),
  });

  // Fetch the actual subscription plan from database
  const { data: selectedPlan, isLoading: planLoading } = useQuery({
    queryKey: ['selected-plan', tier],
    queryFn: async () => {
      const plans = await base44.entities.SubscriptionPlan.filter({ tier_id: tier, is_active: true });
      return plans[0] || null;
    },
    enabled: checkoutType === 'membership',
  });

  const { data: cartItems } = useQuery({
    queryKey: ['cart-items', user?.email],
    queryFn: () => base44.entities.CartItem.filter({ user_email: user.email }),
    initialData: [],
    enabled: !!user && checkoutType === 'shop',
  });

  // Calculate totals based on checkout type
  let amount, tax, total, orderDescription;
  
  if (checkoutType === 'shop') {
    const subtotal = cartItems.reduce((sum, item) => sum + (item.product_price * item.quantity), 0);
    amount = subtotal;
    tax = amount * 0.08;
    total = amount + tax;
    orderDescription = `${cartItems.length} item${cartItems.length !== 1 ? 's' : ''}`;
  } else if (selectedPlan) {
    amount = cycle === 'monthly' ? selectedPlan.monthly_price : selectedPlan.yearly_price;
    tax = amount * 0.08;
    total = amount + tax;
    orderDescription = `${selectedPlan.name} - ${cycle}`;
  }

  const createSubscriptionMutation = useMutation({
    mutationFn: async (orderData) => {
      if (checkoutType === 'shop') {
        const orderNumber = `ORD-${Date.now()}`;
        const order = await base44.entities.Order.create({
          user_email: orderData.email,
          order_number: orderNumber,
          items: cartItems.map(item => ({
            name: `${item.product_name}${item.size ? ` (${item.size})` : ''}${item.color ? ` - ${item.color}` : ''}`,
            quantity: item.quantity,
            price: item.product_price
          })),
          total: total,
          status: 'completed',
          payment_method: 'demo_card'
        });

        await Promise.all(cartItems.map(item => base44.entities.CartItem.delete(item.id)));

        await base44.entities.Address.create({
          user_email: orderData.email,
          type: 'billing',
          street_address: orderData.street_address,
          city: orderData.city,
          state: orderData.state,
          zip_code: orderData.zip_code,
          country: orderData.country,
          is_default: false
        });

        // Send shop order confirmation notification
        await base44.entities.Notification.create({
          user_email: orderData.email,
          title: "Order Confirmed! 🎉",
          message: `Your order (${orderNumber}) has been placed successfully. Track your items in your profile.`,
          type: "system",
          action_url: createPageUrl('Profile')
        });

        return { order, orderNumber };
      } else {
        // Process membership subscription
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

        const orderNumber = `SUB-${Date.now()}`;
        const order = await base44.entities.Order.create({
          user_email: orderData.email,
          order_number: orderNumber,
          items: [{
            name: orderDescription,
            quantity: 1,
            price: amount
          }],
          total: total,
          status: 'completed',
          payment_method: 'demo_card'
        });

        await base44.entities.Address.create({
          user_email: orderData.email,
          type: 'billing',
          street_address: orderData.street_address,
          city: orderData.city,
          state: orderData.state,
          zip_code: orderData.zip_code,
          country: orderData.country,
          is_default: false
        });

        // CRITICAL: Update/Create Member record with tier
        try {
          const members = await base44.asServiceRole.entities.Member.filter({ created_by: orderData.email });
          if (members && members.length > 0) {
            await base44.asServiceRole.entities.Member.update(members[0].id, {
              membership_tier: tier,
              joined_date: members[0].joined_date || new Date().toISOString().split('T')[0] // Preserve existing date if any
            });
          } else {
            await base44.asServiceRole.entities.Member.create({
              created_by: orderData.email, // Assuming created_by is user's email
              membership_tier: tier,
              joined_date: new Date().toISOString().split('T')[0]
            });
          }
        } catch (memberError) {
          console.error('Failed to update member tier:', memberError);
          // Continue anyway - admin can fix manually if needed
        }

        // Send welcome email and notifications
        try {
          await base44.functions.invoke('sendEmail', {
            type: 'welcome_member',
            data: {
              recipient_email: orderData.email,
              user_name: orderData.full_name,
              membership_tier: selectedPlan.name,
              billing_cycle: cycle,
              order_number: orderNumber,
              app_url: window.location.origin
            }
          });

          // Create welcome notification
          await base44.entities.Notification.create({
            user_email: orderData.email,
            title: "Welcome to District 216! 🎉",
            message: `Your ${selectedPlan.name} membership is now active. Start exploring events, videos, and the community!`,
            type: "membership",
            action_url: createPageUrl('Events')
          });

          // Create benefits notification
          await base44.entities.Notification.create({
            user_email: orderData.email,
            title: "Membership Benefits Unlocked",
            message: `Check out all the exclusive benefits available with your ${selectedPlan.name} membership.`,
            type: "membership",
            action_url: createPageUrl('Profile')
          });
        } catch (emailError) {
          console.error('Failed to send communications:', emailError);
          // Non-critical - continue with success
        }

        return { subscription, order, orderNumber };
      }
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['subscription'] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['addresses'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['cart-items'] });
      queryClient.invalidateQueries({ queryKey: ['member-data'] });
      queryClient.invalidateQueries({ queryKey: ['user'] }); // Invalidate user to refetch member data
      setOrderId(data.orderNumber);
      setOrderComplete(true);
      toast.success(checkoutType === 'shop' ? 'Order placed successfully! 🎉' : 'Welcome to District 216! 🎉');
    },
    onError: (error) => {
      toast.error(`Failed to process order: ${error.message}`);
      setProcessing(false);
    }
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
      
      setProcessing(true);
      setTimeout(() => {
        createSubscriptionMutation.mutate(formData);
      }, 2000);
    }
  };

  if (planLoading && checkoutType === 'membership') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-[#727CFF]">Loading...</div>
      </div>
    );
  }

  if (checkoutType === 'membership' && !selectedPlan) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/50 p-8 text-center">
          <h1 className="text-2xl font-bold text-white mb-2">Plan Not Found</h1>
          <p className="text-[#727CFF] mb-6">The selected membership plan is not available.</p>
          <Button onClick={() => navigate(createPageUrl("Memberships"))} className="bg-[#3210FC] hover:bg-[#3210FC]/90 text-white">
            View Memberships
          </Button>
        </Card>
      </div>
    );
  }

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
            
            <h1 className="text-3xl font-bold text-white mb-2">
              {checkoutType === 'shop' ? 'Order Confirmed!' : 'Welcome to District 216!'}
            </h1>
            <p className="text-[#727CFF] mb-6">
              {checkoutType === 'shop' 
                ? 'Your order has been placed successfully' 
                : 'Your membership is now active and ready to explore'}
            </p>
            
            <div className="bg-[#3210FC]/20 rounded-lg p-6 mb-6 text-left">
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#727CFF]">Order Number:</span>
                  <span className="text-white font-mono font-bold">{orderId}</span>
                </div>
                {checkoutType === 'shop' ? (
                  <div className="flex justify-between">
                    <span className="text-[#727CFF]">Items:</span>
                    <span className="text-white">{orderDescription}</span>
                  </div>
                ) : (
                  <>
                    <div className="flex justify-between">
                      <span className="text-[#727CFF]">Membership:</span>
                      <span className="text-white font-bold">{selectedPlan?.name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#727CFF]">Billing:</span>
                      <span className="text-white capitalize">{cycle}</span>
                    </div>
                  </>
                )}
                <div className="flex justify-between pt-2 border-t border-[#3210FC]/30">
                  <span className="text-[#727CFF]">Total Paid:</span>
                  <span className="text-white font-bold text-lg">${total?.toFixed(2)}</span>
                </div>
              </div>
            </div>

            {checkoutType === 'membership' && (
              <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4 mb-6">
                <p className="text-green-400 text-sm font-medium">
                  ✓ Welcome email sent to {formData.email}<br/>
                  ✓ In-app notifications created<br/>
                  ✓ Membership tier activated<br/>
                  ✓ Full access unlocked
                </p>
              </div>
            )}

            {checkoutType === 'shop' && (
              <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4 mb-6">
                <p className="text-blue-400 text-sm font-medium">
                  ✓ Order confirmation sent<br/>
                  ✓ Processing your items<br/>
                  ✓ Track order in your profile
                </p>
              </div>
            )}

            <div className="space-y-3">
              <Button 
                onClick={() => navigate(checkoutType === 'shop' ? createPageUrl("Shop") : createPageUrl("Events"))}
                className="w-full bg-[#3210FC] hover:bg-[#3210FC]/90 text-white font-semibold py-6 text-base"
              >
                {checkoutType === 'shop' ? 'Continue Shopping' : 'Browse Events'}
              </Button>
              <Button 
                onClick={() => navigate(createPageUrl("Profile"))}
                variant="outline"
                className="w-full border-[#3210FC]/50 text-[#727CFF] hover:bg-[#3210FC]/10 py-6 text-base"
              >
                View Profile
              </Button>
            </div>

            <div className="mt-6 pt-6 border-t border-[#3210FC]/30">
              <p className="text-[#727CFF] text-sm">
                📧 Confirmation sent to <span className="text-white font-medium">{formData.email}</span>
              </p>
            </div>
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
            onClick={() => navigate(checkoutType === 'shop' ? createPageUrl("Shop") : createPageUrl("Memberships"))}
            className="text-[#727CFF] hover:text-white mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            {checkoutType === 'shop' ? 'Back to Shop' : 'Back to Memberships'}
          </Button>
          <h1 className="text-3xl font-bold text-white mb-2">Checkout</h1>
          <p className="text-[#727CFF]">
            {checkoutType === 'shop' ? 'Complete your purchase' : 'Complete your membership purchase'}
          </p>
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
                </AnanimatePresence>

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
                      `Pay $${total?.toFixed(2) || '0.00'}`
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
              
              {checkoutType === 'shop' ? (
                <div className="space-y-4">
                  {cartItems.length > 0 ? (
                    <div className="space-y-3 max-h-64 overflow-y-auto pr-2">
                      {cartItems.map(item => (
                        <div key={item.id} className="bg-[#3210FC]/20 rounded-lg p-3">
                          <div className="flex gap-3 items-center">
                            {item.product_image && (
                              <img src={item.product_image} alt={item.product_name} className="w-12 h-12 rounded object-cover" />
                            )}
                            <div className="flex-1 min-w-0">
                              <p className="text-sm text-white font-medium truncate">{item.product_name}</p>
                              {(item.size || item.color) && (
                                <p className="text-xs text-[#727CFF]">
                                  {item.size && `Size: ${item.size}`}
                                  {item.size && item.color && ' • '}
                                  {item.color && `Color: ${item.color}`}
                                </p>
                              )}
                              <p className="text-xs text-[#727CFF]">Qty: {item.quantity} × ${item.product_price.toFixed(2)}</p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[#727CFF] text-sm">Your cart is empty.</p>
                  )}
                </div>
              ) : selectedPlan ? (
                <div className="space-y-4">
                  <div className="bg-[#3210FC]/20 rounded-lg p-4">
                    <h3 className="font-semibold text-white text-lg mb-2">{selectedPlan.name}</h3>
                    <p className="text-sm text-[#FEFEFE] mb-3">{selectedPlan.description}</p>
                    <Badge className="bg-[#3210FC] text-white capitalize mb-3">{cycle}</Badge>
                    
                    {selectedPlan.features && selectedPlan.features.length > 0 && (
                      <div className="border-t border-[#3210FC]/30 pt-3 mt-3">
                        <p className="text-xs text-[#727CFF] font-semibold mb-2">Includes:</p>
                        <ul className="space-y-2">
                          {selectedPlan.features.map((feature, i) => (
                            <li key={i} className="flex items-start gap-2 text-xs text-[#FEFEFE]">
                              <Check className="w-3 h-3 text-green-400 flex-shrink-0 mt-0.5" />
                              <span>{feature}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              ) : null}

              <div className="space-y-3 text-sm border-t border-[#3210FC]/30 pt-4 mt-4">
                <div className="flex justify-between">
                  <span className="text-[#727CFF]">Subtotal</span>
                  <span className="text-white">${amount?.toFixed(2) || '0.00'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#727CFF]">Tax</span>
                  <span className="text-white">${tax?.toFixed(2) || '0.00'}</span>
                </div>
                <div className="flex justify-between text-lg font-bold border-t border-[#3210FC]/30 pt-3">
                  <span className="text-white">Total</span>
                  <span className="text-white">${total?.toFixed(2) || '0.00'}</span>
                </div>
              </div>

              {checkoutType === 'membership' && (
                <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-3 mt-4">
                  <p className="text-green-400 text-sm">
                    ✓ {cycle === 'yearly' ? 'Save 2 months!' : 'Cancel anytime'}
                  </p>
                </div>
              )}

              <div className="text-xs text-[#727CFF] space-y-1 mt-4">
                <p>• Instant access after payment</p>
                {checkoutType === 'membership' && (
                  <>
                    <p>• Welcome email & notifications</p>
                    <p>• Auto-renewal (cancel anytime)</p>
                  </>
                )}
                <p>• Secure encrypted payment</p>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
