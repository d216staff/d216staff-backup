import React from "react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar, PlayCircle, Users, BookOpen, ArrowRight, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import { format } from "date-fns";

export default function Home() {
  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: () => base44.auth.me(),
  });

  const { data: upcomingEvents } = useQuery({
    queryKey: ['upcoming-events'],
    queryFn: async () => {
      const events = await base44.entities.Event.list("-date", 3);
      return events.filter(e => new Date(e.date) >= new Date());
    },
    initialData: [],
  });

  const { data: recentVideos } = useQuery({
    queryKey: ['recent-videos'],
    queryFn: () => base44.entities.Video.list("-created_date", 4),
    initialData: [],
  });

  const { data: latestArticles } = useQuery({
    queryKey: ['latest-articles'],
    queryFn: () => base44.entities.Article.list("-published_date", 3),
    initialData: [],
  });

  const membershipTiers = [
    {
      name: "Online",
      price: "$19.99",
      period: "month",
      yearlyPrice: "$199",
      image: "https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/68f7fc9d2aadfb3dbee6232e/c34167748_District216_Header_OnlineMember-1-1536x864.jpg"
    },
    {
      name: "TDH",
      price: "$64.99",
      period: "month",
      yearlyPrice: "$649",
      image: "https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/68f7fc9d2aadfb3dbee6232e/e22c00135_District216_Header_TDHMember-1-300x300.jpg"
    },
    {
      name: "Marquee",
      price: "$140",
      period: "month",
      yearlyPrice: "$1,499",
      image: "https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/68f7fc9d2aadfb3dbee6232e/dacd0a8ec_District216_Header_MarqueeMember-1-300x300.jpg"
    },
    {
      name: "Business",
      price: "$299",
      period: "month",
      yearlyPrice: "$2,999",
      image: "https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/68f7fc9d2aadfb3dbee6232e/03d647ed1_District216_Header_BusinessMember-1-300x300.jpg"
    }
  ];

  return (
    <div className="pb-6">
      {/* Hero Section */}
      <div className="px-4 pt-6 pb-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center"
        >
          <h1 className="text-2xl md:text-3xl font-bold text-white mb-3 leading-tight">
            A Membership Driven<br/>Psychedelic Social Club<br/>for Thinkers, Creators<br/>& Trailblazers.
          </h1>
          <p className="text-purple-300 text-sm mb-6 leading-relaxed">
            Join our community dedicated to connection, healing, learning, and expanding consciousness through art, music, cannabis, and psychedelics.
          </p>
          
          {!user && (
            <Button className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white w-full max-w-xs">
              Become a Member
              <ArrowRight className="ml-2 w-4 h-4" />
            </Button>
          )}
        </motion.div>
      </div>

      {/* Quick Stats */}
      <div className="px-4 mb-8">
        <div className="grid grid-cols-3 gap-3">
          <Card className="bg-gradient-to-br from-purple-900/40 to-transparent backdrop-blur-sm border-purple-700/50 p-4 text-center">
            <PlayCircle className="w-6 h-6 text-purple-400 mx-auto mb-2" />
            <div className="text-2xl font-bold text-white">100+</div>
            <div className="text-xs text-purple-300">Videos</div>
          </Card>
          <Card className="bg-gradient-to-br from-blue-900/40 to-transparent backdrop-blur-sm border-blue-700/50 p-4 text-center">
            <Calendar className="w-6 h-6 text-blue-400 mx-auto mb-2" />
            <div className="text-2xl font-bold text-white">{upcomingEvents.length}</div>
            <div className="text-xs text-blue-300">Events</div>
          </Card>
          <Card className="bg-gradient-to-br from-pink-900/40 to-transparent backdrop-blur-sm border-pink-700/50 p-4 text-center">
            <Users className="w-6 h-6 text-pink-400 mx-auto mb-2" />
            <div className="text-2xl font-bold text-white">500+</div>
            <div className="text-xs text-pink-300">Members</div>
          </Card>
        </div>
      </div>

      {/* Purchase Membership */}
      <section className="mb-8">
        <div className="px-4 mb-4">
          <h2 className="text-xl font-bold text-white mb-2">Purchase A Membership</h2>
        </div>
        
        <div className="px-4 space-y-3">
          {membershipTiers.map((tier, index) => (
            <Link key={tier.name} to={createPageUrl("Memberships")}>
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <Card className="bg-gradient-to-br from-purple-900/40 to-transparent backdrop-blur-sm border-purple-700/50 overflow-hidden">
                  <div className="flex gap-3 p-3">
                    <div className="w-20 h-20 rounded-lg overflow-hidden flex-shrink-0">
                      <img src={tier.image} alt={`${tier.name} Member`} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-white mb-1">{tier.name} Members</h3>
                      <p className="text-xs text-purple-300 mb-2">
                        FROM: {tier.price} / {tier.period}
                      </p>
                      <p className="text-xs text-purple-400">
                        or {tier.yearlyPrice} / year
                      </p>
                    </div>
                    <ArrowRight className="w-5 h-5 text-purple-400 self-center" />
                  </div>
                </Card>
              </motion.div>
            </Link>
          ))}
        </div>
      </section>

      {/* Upcoming Events */}
      <section className="mb-8">
        <div className="flex justify-between items-center px-4 mb-4">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Calendar className="w-5 h-5 text-purple-400" />
            Upcoming Events
          </h2>
          <Link to={createPageUrl("Events")}>
            <Button variant="ghost" size="sm" className="text-purple-300 text-sm">
              View All
            </Button>
          </Link>
        </div>
        
        <div className="px-4 space-y-3">
          {upcomingEvents.slice(0, 2).map((event) => (
            <Link key={event.id} to={createPageUrl(`Events`)}>
              <Card className="bg-gradient-to-br from-purple-900/40 to-transparent backdrop-blur-sm border-purple-700/50 overflow-hidden">
                <div className="flex gap-3 p-3">
                  {event.image_url && (
                    <div className="w-20 h-20 rounded-lg overflow-hidden flex-shrink-0">
                      <img src={event.image_url} alt={event.title} className="w-full h-full object-cover" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-white text-sm mb-1 line-clamp-2">{event.title}</h3>
                    <p className="text-xs text-purple-300 mb-2">
                      {format(new Date(event.date), "MMM d • h:mm a")}
                    </p>
                    <Badge className="text-xs bg-purple-600/50 text-white border-0">
                      {event.event_type === 'district_house' ? 'TDH' : event.event_type === 'marquee' ? 'Marquee' : 'Online'}
                    </Badge>
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* Change Your Lens Series */}
      <section className="mb-8">
        <div className="px-4 mb-4">
          <h2 className="text-xl font-bold text-white flex items-center gap-2 mb-2">
            <PlayCircle className="w-5 h-5 text-purple-400" />
            "Change Your Lens Series" Video Library
          </h2>
          <p className="text-sm text-purple-300">
            Explore dozens of full length interviews, presentations and discussion panels from both our evenings at The District House and our Marquee Events.
          </p>
        </div>
        
        <div className="overflow-x-auto px-4">
          <div className="flex gap-3 pb-2">
            {recentVideos.map((video) => (
              <Link key={video.id} to={createPageUrl(`Videos`)}>
                <Card className="bg-gradient-to-br from-blue-900/40 to-transparent backdrop-blur-sm border-blue-700/50 overflow-hidden w-40 flex-shrink-0">
                  <div className="relative h-24">
                    {video.thumbnail_url ? (
                      <img src={video.thumbnail_url} alt={video.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-purple-600 to-blue-600 flex items-center justify-center">
                        <PlayCircle className="w-8 h-8 text-white" />
                      </div>
                    )}
                    <div className="absolute bottom-1 right-1 bg-black/80 text-white text-xs px-1 rounded">
                      {video.duration_minutes}min
                    </div>
                  </div>
                  <div className="p-2">
                    <h3 className="text-sm font-medium text-white line-clamp-2">{video.title}</h3>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Articles & Research */}
      <section className="mb-8">
        <div className="px-4 mb-4">
          <h2 className="text-xl font-bold text-white flex items-center gap-2 mb-2">
            <BookOpen className="w-5 h-5 text-purple-400" />
            Articles & Research
          </h2>
          <p className="text-sm text-purple-300">
            Stay up to date with articles and research curated and shared by the community for the community.
          </p>
        </div>
        
        <div className="px-4 space-y-3">
          {latestArticles.map((article) => (
            <Link key={article.id} to={createPageUrl(`ArticleView?id=${article.id}`)}>
              <Card className="bg-gradient-to-br from-purple-900/40 to-transparent backdrop-blur-sm border-purple-700/50 p-3">
                <h3 className="font-semibold text-white text-sm mb-2 line-clamp-2">{article.title}</h3>
                <p className="text-xs text-purple-300 line-clamp-2 mb-2">{article.excerpt}</p>
                <div className="flex items-center gap-2 text-xs text-purple-400">
                  {article.published_date && format(new Date(article.published_date), "MMM d, yyyy")}
                </div>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* Wellness Concierge */}
      <div className="px-4">
        <Card className="bg-gradient-to-r from-purple-900/60 to-blue-900/60 backdrop-blur-sm border-purple-700/50 p-6 text-center">
          <Sparkles className="w-10 h-10 text-purple-400 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-white mb-2">
            Wellness Concierge Service
          </h3>
          <p className="text-sm text-purple-200 mb-4">
            Connect to JourneyŌM for vetted guides, compassionate support, expert advice, and valuable insights to help you navigate your journey with confidence.
          </p>
          <Link to={createPageUrl("Concierge")}>
            <Button className="bg-white text-purple-900 hover:bg-purple-100 w-full">
              Connect with Concierge
            </Button>
          </Link>
        </Card>
      </div>
    </div>
  );
}