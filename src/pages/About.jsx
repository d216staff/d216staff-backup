import React from "react";
import { Card } from "@/components/ui/card";
import { Sparkles, Heart, Users, Compass } from "lucide-react";
import { motion } from "framer-motion";

export default function About() {
  const manifestoPoints = [
    { icon: Sparkles, title: "PRESENCE", text: "Be here now and fully experience life. Turn off your mind, relax, and float downstream." },
    { icon: Users, title: "COMMUNITY", text: "Show up fully and join in wholeheartedly, for the sum of us is greater than each of us alone." },
    { icon: Compass, title: "AWARENESS", text: "Move with curiosity to explore within and without for greater wisdom." },
    { icon: Heart, title: "AUTHENTICITY", text: "Allow identity constructs to melt away so we can each reveal our true self." },
    { icon: Sparkles, title: "HONOR", text: "Know who and what have come before and carry their wisdom into the future." },
    { icon: Users, title: "EXPANSION", text: "Escape the feedback loop with diverse perspectives that usher new ideas." },
    { icon: Heart, title: "LOVE", text: "Open your heart to the people, experiences, ideas, and vulnerabilities that show up." },
    { icon: Compass, title: "COURAGE", text: "Transmute fear to courageous acts of consciousness expansion." },
  ];

  return (
    <div className="min-h-screen py-12 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <h1 className="text-5xl md:text-6xl font-bold text-white mb-6">
              About District216
            </h1>
            <p className="text-xl text-purple-300 max-w-3xl mx-auto">
              A membership driven psychedelic social club for thinkers, creators & trailblazers
            </p>
          </motion.div>
        </div>

        {/* Mission & Vision */}
        <div className="grid md:grid-cols-2 gap-8 mb-16">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
          >
            <Card className="border-purple-700/50 bg-gradient-to-br from-purple-900/40 to-transparent backdrop-blur-sm p-8 h-full">
              <h2 className="text-3xl font-bold text-white mb-4">Our Mission</h2>
              <p className="text-purple-200 text-lg leading-relaxed">
                Cultivate lively communities of psychedelics pioneers that exchange ideas, 
                explore health innovations, author new policies, and grow the ecosystem into 
                a mindful industry.
              </p>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
          >
            <Card className="border-purple-700/50 bg-gradient-to-br from-blue-900/40 to-transparent backdrop-blur-sm p-8 h-full">
              <h2 className="text-3xl font-bold text-white mb-4">Our Vision</h2>
              <p className="text-purple-200 text-lg leading-relaxed">
                Advance the full legalization and normalization of healthy psychedelics use 
                in our daily lives, worldwide.
              </p>
            </Card>
          </motion.div>
        </div>

        {/* Why D216 */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-16"
        >
          <Card className="border-purple-700/50 bg-gradient-to-br from-purple-900/40 to-transparent backdrop-blur-sm p-8">
            <h2 className="text-3xl font-bold text-white mb-6">Why District216?</h2>
            <div className="text-purple-200 space-y-4 leading-relaxed">
              <p>
                The prohibition on cannabis and psychedelics has stunted society for decades. 
                As laws catch up, consciousness expansion gives hope to our future. Clinical 
                trials are finally bringing psychedelics back to mainstream mental health, 
                continuing to prove to be effective alternatives to traditional pharmaceutical treatments.
              </p>
              <p>
                People are taking their health into their own hands, particularly through 
                education and community. We are a forward thinking space for such dialogue, 
                information sharing, policy making, and futurism.
              </p>
              <p>
                Meaningful relationships are the foundation of co-creation and rich community. 
                And with over 25% of all professional jobs now being work-from-home, a deep 
                sense of place and community is desired.
              </p>
              <p className="text-xl font-semibold text-purple-100 mt-6">
                Make meaningful connections, take healing into your own hands, learn & grow, 
                share & build, explore consciousness, and expand.
              </p>
            </div>
          </Card>
        </motion.div>

        {/* Manifesto */}
        <div className="mb-16">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-white mb-4">District216 Manifesto</h2>
            <p className="text-purple-300 text-lg max-w-3xl mx-auto">
              Guideposts for our community as we come together to pursue new pathways
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {manifestoPoints.map((point, index) => (
              <motion.div
                key={point.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.05 }}
              >
                <Card className="border-purple-700/50 bg-gradient-to-br from-purple-900/30 to-transparent backdrop-blur-sm p-6 h-full hover:scale-105 transition-transform">
                  <point.icon className="w-8 h-8 text-purple-400 mb-4" />
                  <h3 className="text-lg font-bold text-white mb-2">{point.title}</h3>
                  <p className="text-purple-300 text-sm">{point.text}</p>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Community Guidelines */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <Card className="border-purple-700/50 bg-gradient-to-br from-blue-900/40 to-transparent backdrop-blur-sm p-8">
            <h2 className="text-3xl font-bold text-white mb-6">Community Guidelines</h2>
            <div className="space-y-6">
              <div>
                <h3 className="text-xl font-bold text-purple-200 mb-3 flex items-center gap-2">
                  🧠 Open Minds, Open Hearts
                </h3>
                <p className="text-purple-300">
                  We welcome diverse experiences and perspectives. Approach each moment with 
                  curiosity, humility, and a willingness to learn from one another.
                </p>
              </div>

              <div>
                <h3 className="text-xl font-bold text-purple-200 mb-3 flex items-center gap-2">
                  🤝 Respect & Safety
                </h3>
                <p className="text-purple-300">
                  Create a brave, intentional space rooted in mutual respect, cognitive liberty, 
                  and collective growth. Everyone belongs here.
                </p>
              </div>

              <div>
                <h3 className="text-xl font-bold text-purple-200 mb-3 flex items-center gap-2">
                  ✨ Authentic Engagement
                </h3>
                <p className="text-purple-300">
                  Show up fully and join in wholeheartedly. Allow identity constructs to melt 
                  away so we can each reveal our true self.
                </p>
              </div>

              <div>
                <h3 className="text-xl font-bold text-purple-200 mb-3 flex items-center gap-2">
                  🌟 Leave Judgment at the Door
                </h3>
                <p className="text-purple-300">
                  What will be revealed, is. It's all understood. Embrace the flow and honor 
                  each person's unique journey.
                </p>
              </div>
            </div>
          </Card>
        </motion.div>

        {/* Footer Quote */}
        <div className="text-center mt-16">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
          >
            <p className="text-2xl text-purple-300 italic mb-2">
              "The trick was to surrender to the flow"
            </p>
            <p className="text-purple-500">
              Manifesto dedicated to Darryl Tell, written by Jacob Tell
            </p>
          </motion.div>
        </div>
      </div>
    </div>
  );
}