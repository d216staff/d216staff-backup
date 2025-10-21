import React from "react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowRight, Calendar, Users, BookOpen, Sparkles } from "lucide-react";
import { motion } from "framer-motion";

export default function Home() {
  const membershipTiers = [
    {
      name: "Online",
      color: "from-pink-500 to-purple-600",
      price: "$19.99/month",
      image: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800&q=80"
    },
    {
      name: "TDH",
      color: "from-blue-500 to-cyan-600",
      price: "$64.99/month",
      image: "https://images.unsplash.com/photo-1419242902214-272b3f66ee7a?w=800&q=80"
    },
    {
      name: "Marquee",
      color: "from-purple-500 to-pink-600",
      price: "$140/month",
      image: "https://images.unsplash.com/photo-1462331940025-496dfbfc7564?w=800&q=80"
    },
    {
      name: "Business",
      color: "from-indigo-600 to-purple-700",
      price: "$299/month",
      image: "https://images.unsplash.com/photo-1506318137071-a8e063b4bec0?w=800&q=80"
    }
  ];

  return (
    <div className="relative">
      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-purple-900/20 to-[#0A0118]" />
        <div className="relative z-10 max-w-5xl mx-auto px-4 text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1 }}
          >
            <h1 className="text-5xl md:text-7xl font-bold text-white mb-6 leading-tight">
              A Membership Driven<br/>
              <span className="bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                Psychedelic Social Club
              </span><br/>
              for Thinkers, Creators &<br/>
              Trailblazers.
            </h1>
            <p className="text-xl md:text-2xl text-purple-200 mb-12 max-w-3xl mx-auto">
              Join our community dedicated to connection, healing, learning, and expanding 
              consciousness through art, music, cannabis, and psychedelics.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button 
                size="lg"
                className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white text-lg px-8 py-6"
              >
                Become A Member
                <ArrowRight className="ml-2 w-5 h-5" />
              </Button>
              <Button 
                size="lg"
                variant="outline"
                className="border-purple-400 text-purple-300 hover:bg-purple-900/30 text-lg px-8 py-6"
              >
                View Upcoming Events
              </Button>
            </div>
          </motion.div>
        </div>
        
        {/* Floating particles effect */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {[...Array(20)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute w-2 h-2 bg-purple-400 rounded-full"
              style={{
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
              }}
              animate={{
                y: [0, -30, 0],
                opacity: [0.2, 0.8, 0.2],
                scale: [1, 1.5, 1],
              }}
              transition={{
                duration: 3 + Math.random() * 2,
                repeat: Infinity,
                delay: Math.random() * 2,
              }}
            />
          ))}
        </div>
      </section>

      {/* Membership Tiers */}
      <section className="py-24 px-4">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl md:text-5xl font-bold text-white mb-4">
              Purchase A Membership
            </h2>
            <p className="text-purple-300 text-lg">
              Choose the experience that resonates with your journey
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {membershipTiers.map((tier, index) => (
              <motion.div
                key={tier.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
              >
                <Card className="overflow-hidden border-purple-700/50 bg-gradient-to-br from-purple-900/40 to-transparent backdrop-blur-sm hover:scale-105 transition-transform duration-300">
                  <div className="relative h-48 overflow-hidden">
                    <div className={`absolute inset-0 bg-gradient-to-br ${tier.color} opacity-70`} />
                    <img 
                      src={tier.image} 
                      alt={tier.name}
                      className="w-full h-full object-cover mix-blend-overlay"
                    />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="text-center">
                        <div className="text-white text-3xl font-bold mb-2">{tier.name}</div>
                        <div className="text-white text-sm uppercase tracking-wider">Member</div>
                      </div>
                    </div>
                  </div>
                  <div className="p-6 text-center">
                    <div className="text-2xl font-bold text-white mb-4">{tier.price}</div>
                    <Button className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700">
                      Select options
                    </Button>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>

          <div className="text-center mt-12">
            <Link to={createPageUrl("Memberships")}>
              <Button 
                variant="outline"
                size="lg"
                className="border-purple-400 text-purple-300 hover:bg-purple-900/30"
              >
                Compare All Plans
                <ArrowRight className="ml-2 w-5 h-5" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-24 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-3 gap-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center"
            >
              <div className="w-16 h-16 mx-auto mb-6 bg-gradient-to-br from-purple-600 to-blue-600 rounded-full flex items-center justify-center">
                <Calendar className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-2xl font-bold text-white mb-4">Weekly Events</h3>
              <p className="text-purple-300">
                Attend interviews, roundtables, screenings, and workshops at The District House
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
              className="text-center"
            >
              <div className="w-16 h-16 mx-auto mb-6 bg-gradient-to-br from-pink-600 to-purple-600 rounded-full flex items-center justify-center">
                <Users className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-2xl font-bold text-white mb-4">Vibrant Community</h3>
              <p className="text-purple-300">
                Connect with fellow thinkers, creators, and psychedelics pioneers
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 }}
              className="text-center"
            >
              <div className="w-16 h-16 mx-auto mb-6 bg-gradient-to-br from-blue-600 to-cyan-600 rounded-full flex items-center justify-center">
                <BookOpen className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-2xl font-bold text-white mb-4">Knowledge Hub</h3>
              <p className="text-purple-300">
                Access exclusive curriculum, research, and insights from thought leaders
              </p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Mission Section */}
      <section className="py-24 px-4 bg-gradient-to-b from-transparent to-purple-900/20">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
          >
            <Sparkles className="w-12 h-12 text-purple-400 mx-auto mb-6" />
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-6">
              Our Mission
            </h2>
            <p className="text-xl text-purple-200 leading-relaxed mb-8">
              Cultivate lively communities of psychedelics pioneers that exchange ideas, 
              explore health innovations, author new policies, and grow the ecosystem into 
              a mindful industry.
            </p>
            <p className="text-lg text-purple-300 italic">
              "Healing for the 21st Century"
            </p>
          </motion.div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="bg-gradient-to-r from-purple-900/60 to-blue-900/60 backdrop-blur-sm border border-purple-700/50 rounded-3xl p-12"
          >
            <h2 className="text-4xl font-bold text-white mb-6">
              You are a creator. You are a thinker.<br/>
              You are a psychonaut.
            </h2>
            <p className="text-xl text-purple-200 mb-8">
              You're tired of bars and empty conversations. You're in search of places to 
              expand, network, play, learn, create, and thrive.
            </p>
            <Button 
              size="lg"
              className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white text-lg px-12 py-6"
            >
              Join District216 Today
              <ArrowRight className="ml-2 w-5 h-5" />
            </Button>
          </motion.div>
        </div>
      </section>
    </div>
  );
}