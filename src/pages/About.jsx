import React from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Users, Target, Eye, Heart, Lightbulb, Globe } from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function About() {
  const manifestoPoints = [
    { 
      title: "PRESENCE", 
      text: "Be here now and fully experience life. Turn off your mind, relax, and float downstream." 
    },
    { 
      title: "COMMUNITY", 
      text: "Show up fully and join in wholeheartedly, for the sum of us is greater than each of us alone, and we all belong here." 
    },
    { 
      title: "AWARENESS", 
      text: "Move with curiosity to explore within and without for greater wisdom." 
    },
    { 
      title: "AUTHENTICITY", 
      text: "Allow identity constructs to melt away so we can each reveal our true self." 
    },
    { 
      title: "HONOR", 
      text: "Know who and what have come before – cultures, traditions, and lifeways – and carry their wisdom into the future." 
    },
    { 
      title: "ART & SCIENCE", 
      text: "Unravel the most effective answers at the intersection of intuition and data." 
    },
    { 
      title: "DISRUPTION", 
      text: "Challenge the status quo to inspire our greater good." 
    },
    { 
      title: "NATURAL SELECTION", 
      text: "Evolve through constant refinement, looking to nature for answers while recognizing the imperfection of human systems." 
    },
    { 
      title: "EXPANSION", 
      text: "Escape the feedback loop of our own bubble with diverse perspectives that dissolve preconceptions and usher new ideas, networks, and people into our lives." 
    },
    { 
      title: "PATIENCE", 
      text: "Pause, as it is the silence between the notes that makes music." 
    },
    { 
      title: "PLAY", 
      text: "Channel your inner child's lighthearted wonder, curiosity, and thirst for fun to create elevated experiences and solutions." 
    },
    { 
      title: "ONENESS", 
      text: "Look to the stars to honor our cosmic blueprint; gravity's got ahold of us all, and we are all starstuff." 
    },
    { 
      title: "LOVE", 
      text: "Open your heart to the people, experiences, ideas, and vulnerabilities that show up." 
    },
    { 
      title: "COURAGE", 
      text: "Transmute fear to courageous acts of consciousness expansion." 
    },
    { 
      title: "LET IT BE", 
      text: "Leave judgment at the door; what will be revealed, is. It's all understood." 
    }
  ];

  return (
    <div className="pb-6">
      {/* Hero Section */}
      <div className="relative h-64 overflow-hidden mb-8">
        <img 
          src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/68f7fc9d2aadfb3dbee6232e/8684a1058_District216_Header_MailChimp.png"
          alt="About District216"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent to-[#20124D]" />
        <div className="absolute inset-0 flex items-center justify-center">
          <h1 className="text-4xl md:text-5xl font-bold text-white text-center">
            ABOUT DISTRICT216
          </h1>
        </div>
      </div>

      {/* Mission & Vision */}
      <section className="px-4 mb-12">
        <div className="max-w-4xl mx-auto space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/30 p-8">
              <div className="flex items-center gap-3 mb-4">
                <Target className="w-8 h-8 text-[#3210FC]" />
                <h2 className="text-3xl font-bold text-white">OUR MISSION</h2>
              </div>
              <p className="text-[#FEFEFE] text-lg leading-relaxed">
                Cultivate lively communities of psychedelics pioneers that exchange ideas, explore health innovations, author new policies, and grow the ecosystem into a mindful industry.
              </p>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/30 p-8">
              <div className="flex items-center gap-3 mb-4">
                <Eye className="w-8 h-8 text-[#3210FC]" />
                <h2 className="text-3xl font-bold text-white">OUR VISION</h2>
              </div>
              <p className="text-[#FEFEFE] text-lg leading-relaxed">
                Advance the full legalization and normalization of healthy psychedelics use in our daily lives, worldwide.
              </p>
            </Card>
          </motion.div>
        </div>
      </section>

      {/* Why District216 */}
      <section className="bg-gradient-to-r from-[#3210FC] to-[#727CFF] py-12 px-4 mb-12">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl font-bold text-white text-center mb-8">
            WHY DISTRICT216?
          </h2>
          <div className="space-y-6 text-white text-lg">
            <p className="leading-relaxed">
              The prohibition on cannabis and psychedelics has stunted society for decades. As laws catch up, consciousness expansion gives hope to our future. Clinical trials are finally bringing psychedelics back to mainstream mental health, continuing to prove to be effective alternatives to traditional pharmaceutical treatments. People are taking their health into their own hands, particularly through education and community.
            </p>
            <ul className="space-y-4 pl-4">
              <li className="flex items-start gap-3">
                <Lightbulb className="w-6 h-6 mt-1 flex-shrink-0" />
                <span>We are a forward thinking space for such dialogue, information sharing, policy making, and futurism.</span>
              </li>
              <li className="flex items-start gap-3">
                <Heart className="w-6 h-6 mt-1 flex-shrink-0" />
                <span>Meaningful relationships are the foundation of co-creation and rich community.</span>
              </li>
              <li className="flex items-start gap-3">
                <Globe className="w-6 h-6 mt-1 flex-shrink-0" />
                <span>And with over 25% of all professional jobs now being work-from-home, a deep sense of place and community is desired.</span>
              </li>
            </ul>
            <p className="leading-relaxed font-semibold pt-4 text-center">
              Make meaningful connections, take healing into your own hands, learn & grow, share & build, explore consciousness, and expand.
            </p>
          </div>
        </div>
      </section>

      {/* Manifesto */}
      <section className="px-4 mb-12">
        <div className="max-w-4xl mx-auto">
          <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/30 p-8">
            <h2 className="text-3xl font-bold text-white text-center mb-6">
              DISTRICT216 MANIFESTO
            </h2>
            <p className="text-[#FEFEFE] text-lg leading-relaxed mb-6">
              Humans are in the midst of a confluence of paradigm shifts: political, technological, spiritual, and medical. The dogmatic systems that have ruled the land – dictating what to believe and how to behave on each of these fronts – are constraining our collective consciousness. Psychedelics are the key to break free from these old, ingrained patterns of thought. By altering our state of mind, we will craft new policies, unlock and integrate new technologies, and connect more fully to ourselves, our healing, and others. We will rediscover the properties of ancient medicinal plants and extrapolate to new pharmaceutical applications. It is time to unlock our potential and establish new paradigms for the next generation.
            </p>
            <p className="text-[#727CFF] leading-relaxed mb-8">
              The District216 Manifesto lays out guideposts for our community as we come together to pursue these new pathways. It encourages us to surrender to the flow and bridge the gap between what has been and what will be.
            </p>
            
            <div className="space-y-6">
              {manifestoPoints.map((point, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="border-l-4 border-[#3210FC] pl-6"
                >
                  <h3 className="text-white font-bold text-xl mb-2">
                    {index + 1}. {point.title}
                  </h3>
                  <p className="text-[#727CFF] leading-relaxed">
                    {point.text}
                  </p>
                </motion.div>
              ))}
            </div>
          </Card>
        </div>
      </section>

      {/* CTA */}
      <section className="px-4">
        <div className="max-w-2xl mx-auto text-center">
          <Card className="bg-gradient-to-r from-[#3210FC]/40 to-[#727CFF]/40 backdrop-blur-sm border-[#3210FC]/50 p-8">
            <Users className="w-16 h-16 text-white mx-auto mb-4" />
            <h3 className="text-2xl font-bold text-white mb-4">
              Join Our Community
            </h3>
            <p className="text-[#FEFEFE] mb-6">
              Become part of a movement dedicated to consciousness expansion, healing, and building a mindful psychedelic industry.
            </p>
            <Link to={createPageUrl("Memberships")}>
              <Button className="bg-white text-[#20124D] hover:bg-[#FEFEFE] font-semibold px-8 py-6 text-lg">
                BECOME A MEMBER
              </Button>
            </Link>
          </Card>
        </div>
      </section>
    </div>
  );
}