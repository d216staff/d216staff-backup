
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar, PlayCircle, Users, BookOpen, ArrowRight, Sparkles, Edit } from "lucide-react";
import { motion } from "framer-motion";
import { format } from "date-fns";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import ImageUpload from "../components/shared/ImageUpload"; // Assuming this path for ImageUpload component

export default function Home() {
  const [editingMembership, setEditingMembership] = useState(null);
  const queryClient = useQueryClient();

  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: () => base44.auth.me().catch(() => null),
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

  const isAdmin = user?.role === 'admin';

  // Helper function for static content editing, navigating to a generic admin content page
  const handleEditStaticContent = (e, sectionIdentifier) => {
    e.preventDefault();
    e.stopPropagation(); // Prevent parent link/event from firing
    // In a real application, this would navigate to a CMS/admin page
    // tailored for editing the specific static content.
    // For this example, we'll navigate to a conceptual 'AdminContent' page
    // and log the identifier.
    console.log(`Admin clicked edit on static content: ${sectionIdentifier}. Navigating to /admin/content`);
    window.location.href = createPageUrl("AdminContent", { section: sectionIdentifier });
  };

  // This array is currently static. In a real application, you might fetch this from an API
  // and manage its state with react-query or similar for dynamic updates.
  // For the purpose of this task, we will simulate editing by updating the local state (editingMembership)
  // and showing a toast, without actually modifying this static array.
  const membershipTiers = [
    {
      name: "ONLINE",
      subtitle: "Member",
      price: "$19.99",
      period: "month",
      yearlyPrice: "$199",
      description: "Online Community & Curriculum with the added benefit of discount codes to all District216 Events.",
      image: "https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/68f7fc9d2aadfb3dbee6232e/c34167748_District216_Header_OnlineMember-1-1536x864.jpg"
    },
    {
      name: "TDH",
      subtitle: "Member",
      price: "$64.99",
      period: "month",
      yearlyPrice: "$649",
      description: "Select evenings at The District House, 50% off Marquee Events, and access the online community & curriculum.",
      image: "https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/68f7fc9d2aadfb3dbee6232e/e22c00135_District216_Header_TDHMember-1-300x300.jpg"
    },
    {
      name: "MARQUEE",
      subtitle: "Member",
      price: "$140",
      period: "month",
      yearlyPrice: "$1,499",
      description: "All Marquee Events, all evenings The District House, co-create an evening, and access the online curriculum.",
      image: "https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/68f7fc9d2aadfb3dbee6232e/dac0a8ec_District216_Header_MarqueeMember-1-300x300.jpg"
    },
    {
      name: "BUSINESS",
      subtitle: "Member",
      price: "$299",
      period: "month",
      yearlyPrice: "$2,999",
      description: "Access to all Marquee Events, evenings at The District House, co-create an evening, bring guests and be promoted!",
      image: "https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/68f7fc9d2aadfb3dbee6232e/03d647ed1_District216_Header_BusinessMember-1-300x300.jpg"
    }
  ];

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

  const MembershipEditDialog = () => {
    const [formData, setFormData] = useState(editingMembership);

    if (!editingMembership) return null; // Should not happen if rendered conditionally

    return (
      <Dialog open={!!editingMembership} onOpenChange={setEditingMembership}>
        <DialogContent className="bg-[#20124D] border-[#3210FC]/50 max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-white">Edit Membership Tier: {editingMembership.name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div>
              <label htmlFor="membership-name" className="block text-sm text-[#727CFF] mb-2">Name</label>
              <Input
                id="membership-name"
                value={formData?.name || ''}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white"
              />
            </div>
            <div>
              <label htmlFor="membership-monthly-price" className="block text-sm text-[#727CFF] mb-2">Monthly Price</label>
              <Input
                id="membership-monthly-price"
                value={formData?.price || ''}
                onChange={(e) => setFormData({...formData, price: e.target.value})}
                className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white"
              />
            </div>
            <div>
              <label htmlFor="membership-yearly-price" className="block text-sm text-[#727CFF] mb-2">Yearly Price</label>
              <Input
                id="membership-yearly-price"
                value={formData?.yearlyPrice || ''}
                onChange={(e) => setFormData({...formData, yearlyPrice: e.target.value})}
                className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white"
              />
            </div>
            <div>
              <label htmlFor="membership-description" className="block text-sm text-[#727CFF] mb-2">Description</label>
              <Textarea
                id="membership-description"
                value={formData?.description || ''}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                className="bg-[#3210FC]/20 border-[#3210FC]/50 text-white h-24"
              />
            </div>
            <ImageUpload
              value={formData?.image || ''}
              onChange={(url) => setFormData({...formData, image: url})}
              label="Membership Image"
            />
            <div className="flex gap-3 pt-4">
              <Button
                variant="outline"
                onClick={() => setEditingMembership(null)}
                className="flex-1 border-[#3210FC]/50 text-[#727CFF] hover:bg-transparent hover:text-white"
              >
                Cancel
              </Button>
              <Button
                onClick={() => {
                  // In a real application, you would send formData to your backend via a mutation.
                  // For this example, we just simulate the save.
                  console.log("Saving membership changes:", formData);
                  toast.success(`Membership "${formData.name}" updated!`);
                  setEditingMembership(null);
                  // If membershipTiers was dynamic and fetched via react-query, you'd invalidate here:
                  // queryClient.invalidateQueries(['membership-tiers']);
                }}
                className="flex-1 bg-[#3210FC] hover:bg-[#3210FC]/90 text-white"
              >
                Save Changes
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  };

  return (
    <div className="pb-6">
      {/* Hero Section */}
      <div className="px-4 pt-6 pb-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center"
        >
          {/* Hero Title */}
          <div className="relative inline-block group">
            <h1 className="text-2xl md:text-3xl font-bold text-white mb-3 leading-tight">
              A Membership Driven<br/>Psychedelic Social Club<br/>for Thinkers, Creators<br/>& Trailblazers.
            </h1>
            {isAdmin && (
              <Button
                size="icon"
                variant="ghost"
                className="absolute -top-2 right-0 z-10 opacity-0 group-hover:opacity-100 transition-opacity bg-black/50 hover:bg-black/70 text-white h-7 w-7"
                onClick={(e) => handleEditStaticContent(e, "hero-title")}
              >
                <Edit className="w-3 h-3" />
              </Button>
            )}
          </div>

          {/* Hero Description */}
          <div className="relative inline-block group">
            <p className="text-[#FEFEFE] text-sm mb-6 leading-relaxed">
              Join our community dedicated to connection, healing, learning, and expanding consciousness through art, music, cannabis, and psychedelics.
            </p>
            {isAdmin && (
              <Button
                size="icon"
                variant="ghost"
                className="absolute -top-2 right-0 z-10 opacity-0 group-hover:opacity-100 transition-opacity bg-black/50 hover:bg-black/70 text-white h-7 w-7"
                onClick={(e) => handleEditStaticContent(e, "hero-description")}
              >
                <Edit className="w-3 h-3" />
              </Button>
            )}
          </div>
          
          {!user && (
            <Link to={createPageUrl("Memberships")}>
              <Button className="bg-gradient-to-r from-[#3210FC] to-[#727CFF] hover:from-[#2808d4] hover:to-[#5a6ce6] text-white w-full max-w-xs font-semibold">
                BECOME A MEMBER
                <ArrowRight className="ml-2 w-4 h-4" />
              </Button>
            </Link>
          )}
        </motion.div>
      </div>

      {/* Mission & Vision */}
      <section className="px-4 mb-8">
        <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/30 p-6 mb-4">
          <div className="relative inline-block group">
            <h2 className="text-2xl font-bold text-white mb-4 text-center border-b-4 border-[#3210FC] inline-block pb-1">
              OUR MISSION
            </h2>
            {isAdmin && (
              <Button
                size="icon"
                variant="ghost"
                className="absolute -top-2 right-0 z-10 opacity-0 group-hover:opacity-100 transition-opacity bg-black/50 hover:bg-black/70 text-white h-7 w-7"
                onClick={(e) => handleEditStaticContent(e, "mission-title")}
              >
                <Edit className="w-3 h-3" />
              </Button>
            )}
          </div>
          <div className="relative inline-block group">
            <p className="text-[#FEFEFE] leading-relaxed text-center mt-4">
              Cultivate lively communities of psychedelics pioneers that exchange ideas, explore health innovations, author new policies, and grow the ecosystem into a mindful industry.
            </p>
            {isAdmin && (
              <Button
                size="icon"
                variant="ghost"
                className="absolute -top-2 right-0 z-10 opacity-0 group-hover:opacity-100 transition-opacity bg-black/50 hover:bg-black/70 text-white h-7 w-7"
                onClick={(e) => handleEditStaticContent(e, "mission-text")}
              >
                <Edit className="w-3 h-3" />
              </Button>
            )}
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/30 p-6">
          <div className="relative inline-block group">
            <h2 className="text-2xl font-bold text-white mb-4 text-center border-b-4 border-[#3210FC] inline-block pb-1">
              OUR VISION
            </h2>
            {isAdmin && (
              <Button
                size="icon"
                variant="ghost"
                className="absolute -top-2 right-0 z-10 opacity-0 group-hover:opacity-100 transition-opacity bg-black/50 hover:bg-black/70 text-white h-7 w-7"
                onClick={(e) => handleEditStaticContent(e, "vision-title")}
              >
                <Edit className="w-3 h-3" />
              </Button>
            )}
          </div>
          <div className="relative inline-block group">
            <p className="text-[#FEFEFE] leading-relaxed text-center mt-4">
              Advance the full legalization and normalization of healthy psychedelics use in our daily lives, worldwide.
            </p>
            {isAdmin && (
              <Button
                size="icon"
                variant="ghost"
                className="absolute -top-2 right-0 z-10 opacity-0 group-hover:opacity-100 transition-opacity bg-black/50 hover:bg-black/70 text-white h-7 w-7"
                onClick={(e) => handleEditStaticContent(e, "vision-text")}
              >
                <Edit className="w-3 h-3" />
              </Button>
            )}
          </div>
        </Card>
      </section>

      {/* Why District216 */}
      <section className="mb-8">
        <div className="bg-gradient-to-r from-[#3210FC] to-[#727CFF] py-8 px-4 mb-6 relative group">
          {isAdmin && ( // Edit button for the whole 'Why District216' section text
            <Button
              size="icon"
              variant="ghost"
              className="absolute top-2 right-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity bg-black/50 hover:bg-black/70 text-white h-7 w-7"
              onClick={(e) => handleEditStaticContent(e, "why-district216-section")}
            >
              <Edit className="w-3 h-3" />
            </Button>
          )}
          <h2 className="text-3xl font-bold text-white text-center mb-6">
            WHY DISTRICT216?
          </h2>
          <div className="max-w-3xl mx-auto space-y-4 text-white">
            <p className="leading-relaxed">
              The prohibition on cannabis and psychedelics has stunted society for decades. As laws catch up, consciousness expansion gives hope to our future. Clinical trials are finally bringing psychedelics back to mainstream mental health, continuing to prove to be effective alternatives to traditional pharmaceutical treatments. People are taking their health into their own hands, particularly through education and community.
            </p>
            <ul className="space-y-3 pl-4">
              <li className="flex items-start gap-2">
                <span className="text-[#FEFEFE] mt-1">•</span>
                <span>We are a forward thinking space for such dialogue, information sharing, policy making, and futurism.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-[#FEFEFE] mt-1">•</span>
                <span>Meaningful relationships are the foundation of co-creation and rich community.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-[#FEFEFE] mt-1">•</span>
                <span>And with over 25% of all professional jobs now being work-from-home, a deep sense of place and community is desired.</span>
              </li>
            </ul>
            <p className="leading-relaxed font-medium pt-2">
              Make meaningful connections, take healing into your own hands, learn & grow, share & build, explore consciousness, and expand.
            </p>
          </div>
        </div>
      </section>

      {/* Member Benefits */}
      <section className="bg-gradient-to-r from-[#3210FC] to-[#727CFF] py-8 px-4 mb-8 relative group">
        {isAdmin && ( // Edit button for Member Benefits text
          <Button
            size="icon"
            variant="ghost"
            className="absolute top-2 right-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity bg-black/50 hover:bg-black/70 text-white h-7 w-7"
            onClick={(e) => handleEditStaticContent(e, "member-benefits-text")}
          >
            <Edit className="w-3 h-3" />
          </Button>
        )}
        <p className="text-white italic text-center mb-4">
          <span className="font-semibold">MEMBER BENEFITS:</span> Attend our Marquee Events • Meet World Class Speakers, Participate in Roundtable Conversations, Enjoy Film Screenings & Experience Workshops at The District House • Co-Create your own Event with our Members • Access Online Curriculum Globally
        </p>
      </section>

      {/* Quick Stats - No edit icon needed as these are dynamic counts */}
      <div className="px-4 mb-8">
        <div className="grid grid-cols-3 gap-3">
          <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/30 p-4 text-center">
            <PlayCircle className="w-6 h-6 text-[#3210FC] mx-auto mb-2" />
            <div className="text-2xl font-bold text-white">100+</div>
            <div className="text-xs text-[#727CFF]">Videos</div>
          </Card>
          <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/30 p-4 text-center">
            <Calendar className="w-6 h-6 text-[#3210FC] mx-auto mb-2" />
            <div className="text-2xl font-bold text-white">{upcomingEvents.length}</div>
            <div className="text-xs text-[#727CFF]">Events</div>
          </Card>
          <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/30 p-4 text-center">
            <Users className="w-6 h-6 text-[#3210FC] mx-auto mb-2" />
            <div className="text-2xl font-bold text-white">500+</div>
            <div className="text-xs text-[#727CFF]">Members</div>
          </Card>
        </div>
      </div>

      {/* Purchase Membership */}
      <section className="mb-8">
        <div className="px-4 mb-4 relative group">
          <h2 className="text-xl font-bold text-white mb-2">Purchase A Membership</h2>
          {isAdmin && (
            <Button
              size="icon"
              variant="ghost"
              className="absolute top-0 right-0 z-10 opacity-0 group-hover:opacity-100 transition-opacity bg-black/50 hover:bg-black/70 text-white h-7 w-7"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                window.location.href = createPageUrl("Memberships", { section: "admin" }); // Link to memberships admin page
              }}
            >
              <Edit className="w-3 h-3" />
            </Button>
          )}
        </div>
        
        <div className="px-4 space-y-3">
          {membershipTiers.map((tier, index) => (
            <motion.div
              key={tier.name}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/30 overflow-hidden hover:border-[#3210FC] transition-all relative group">
                {isAdmin && (
                  <Button
                    size="icon"
                    variant="ghost"
                    className="absolute top-2 right-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity bg-black/50 hover:bg-black/70 text-white h-7 w-7"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setEditingMembership(tier);
                    }}
                  >
                    <Edit className="w-3 h-3" />
                  </Button>
                )}
                <Link to={createPageUrl("Memberships")}>
                  <div className="flex gap-3 p-3">
                    <div className="w-20 h-20 rounded-lg overflow-hidden flex-shrink-0">
                      <img src={tier.image} alt={`${tier.name} Member`} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-white mb-1">{tier.name} {tier.subtitle}</h3>
                      <p className="text-xs text-[#727CFF] mb-2">
                        FROM: {tier.price} / {tier.period}
                      </p>
                      <p className="text-xs text-[#727CFF]">
                        or {tier.yearlyPrice} / year
                      </p>
                    </div>
                    <ArrowRight className="w-5 h-5 text-[#3210FC] self-center" />
                  </div>
                </Link>
              </Card>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Upcoming Events */}
      {upcomingEvents.length > 0 && (
        <section className="mb-8">
          <div className="flex justify-between items-center px-4 mb-4 relative group">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Calendar className="w-5 h-5 text-[#3210FC]" />
              Upcoming Events
            </h2>
            {isAdmin && (
              <Button
                size="icon"
                variant="ghost"
                className="absolute top-0 right-[7.5rem] z-10 opacity-0 group-hover:opacity-100 transition-opacity bg-black/50 hover:bg-black/70 text-white h-7 w-7" // Adjusted right position to not overlap "View All" button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  window.location.href = createPageUrl("Events", { section: "admin" }); // Link to events admin page
                }}
              >
                <Edit className="w-3 h-3" />
              </Button>
            )}
            <Link to={createPageUrl("Events")}>
              <Button variant="ghost" size="sm" className="text-[#727CFF] text-sm">
                View All
              </Button>
            </Link>
          </div>
          
          <div className="px-4 space-y-3">
            {upcomingEvents.slice(0, 2).map((event) => (
              <Link key={event.id} to={createPageUrl("Events")}>
                <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/30 overflow-hidden hover:border-[#3210FC] transition-all relative group">
                  {isAdmin && (
                    <Button
                      size="icon"
                      variant="ghost"
                      className="absolute top-2 right-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity bg-black/50 hover:bg-black/70 text-white h-7 w-7"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        window.location.href = createPageUrl("Events", { editId: event.id }); // Link to edit specific event
                      }}
                    >
                      <Edit className="w-3 h-3" />
                    </Button>
                  )}
                  <div className="flex gap-3 p-3">
                    {event.image_url && (
                      <div className="w-20 h-20 rounded-lg overflow-hidden flex-shrink-0">
                        <img src={event.image_url} alt={event.title} className="w-full h-full object-cover" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-white text-sm mb-1 line-clamp-2">{event.title}</h3>
                      <p className="text-xs text-[#727CFF] mb-2">
                        {format(new Date(event.date), "MMM d • h:mm a")}
                      </p>
                      <Badge className="text-xs bg-[#3210FC]/50 text-white border-0">
                        {event.event_type === 'district_house' ? 'TDH' : event.event_type === 'marquee' ? 'Marquee' : 'Online'}
                      </Badge>
                    </div>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Change Your Lens Series */}
      {recentVideos.length > 0 && (
        <section className="mb-8">
          <div className="px-4 mb-4 relative group">
            <h2 className="text-xl font-bold text-white flex items-center gap-2 mb-2">
              <PlayCircle className="w-5 h-5 text-[#3210FC]" />
              "Change Your Lens Series" Video Library
            </h2>
            {isAdmin && (
              <Button
                size="icon"
                variant="ghost"
                className="absolute top-0 right-0 z-10 opacity-0 group-hover:opacity-100 transition-opacity bg-black/50 hover:bg-black/70 text-white h-7 w-7"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  window.location.href = createPageUrl("Videos", { section: "admin" }); // Link to videos admin page
                }}
              >
                <Edit className="w-3 h-3" />
              </Button>
            )}
            <p className="text-sm text-[#727CFF]">
              Explore dozens of full length interviews, presentations and discussion panels from both our evenings at The District House and our Marquee Events.
            </p>
          </div>
          
          <div className="overflow-x-auto px-4">
            <div className="flex gap-3 pb-2">
              {recentVideos.map((video) => (
                <Link key={video.id} to={createPageUrl("Videos")}>
                  <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/30 overflow-hidden w-40 flex-shrink-0 hover:border-[#3210FC] transition-all relative group">
                    {isAdmin && (
                      <Button
                        size="icon"
                        variant="ghost"
                        className="absolute top-1 right-1 z-10 opacity-0 group-hover:opacity-100 transition-opacity bg-black/50 hover:bg-black/70 text-white h-7 w-7"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          window.location.href = createPageUrl("Videos", { editId: video.id }); // Link to edit specific video
                        }}
                      >
                        <Edit className="w-3 h-3" />
                      </Button>
                    )}
                    <div className="relative h-24">
                      {video.thumbnail_url ? (
                        <img src={video.thumbnail_url} alt={video.title} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-[#3210FC] to-[#727CFF] flex items-center justify-center">
                          <PlayCircle className="w-8 h-8 text-white" />
                        </div>
                      )}
                      {video.duration_minutes && (
                        <div className="absolute bottom-1 right-1 bg-black/80 text-white text-xs px-1 rounded">
                          {video.duration_minutes}min
                        </div>
                      )}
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
      )}

      {/* Articles & Research */}
      {latestArticles.length > 0 && (
        <section className="mb-8">
          <div className="px-4 mb-4 relative group">
            <h2 className="text-xl font-bold text-white flex items-center gap-2 mb-2">
              <BookOpen className="w-5 h-5 text-[#3210FC]" />
              Articles & Research
            </h2>
            {isAdmin && (
              <Button
                size="icon"
                variant="ghost"
                className="absolute top-0 right-0 z-10 opacity-0 group-hover:opacity-100 transition-opacity bg-black/50 hover:bg-black/70 text-white h-7 w-7"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  window.location.href = createPageUrl("Journal", { section: "admin" }); // Link to articles admin page
                }}
              >
                <Edit className="w-3 h-3" />
              </Button>
            )}
            <p className="text-sm text-[#727CFF]">
              Stay up to date with articles and research curated and shared by the community for the community.
            </p>
          </div>
          
          <div className="px-4 space-y-3">
            {latestArticles.map((article) => (
              <Link key={article.id} to={createPageUrl(`ArticleView?id=${article.id}`)}>
                <Card className="bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm border-[#3210FC]/30 p-3 hover:border-[#3210FC] transition-all relative group">
                  {isAdmin && (
                    <Button
                      size="icon"
                      variant="ghost"
                      className="absolute top-2 right-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity bg-black/50 hover:bg-black/70 text-white h-7 w-7"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        window.location.href = createPageUrl("Journal", { editId: article.id }); // Link to edit specific article
                      }}
                    >
                      <Edit className="w-3 h-3" />
                    </Button>
                  )}
                  <h3 className="font-semibold text-white text-sm mb-2 line-clamp-2">{article.title}</h3>
                  <p className="text-xs text-[#727CFF] line-clamp-2 mb-2">{article.excerpt}</p>
                  <div className="flex items-center gap-2 text-xs text-[#727CFF]">
                    {article.published_date && format(new Date(article.published_date), "MMM d, yyyy")}
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* District216 Manifesto */}
      <section className="px-4 mb-8">
        <div className="bg-[#20124D]/80 rounded-2xl p-6 mb-6 border border-[#3210FC]/30 relative group">
          {isAdmin && ( // Edit button for the whole Manifesto section text
            <Button
              size="icon"
              variant="ghost"
              className="absolute top-2 right-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity bg-black/50 hover:bg-black/70 text-white h-7 w-7"
              onClick={(e) => handleEditStaticContent(e, "manifesto-section")}
            >
              <Edit className="w-3 h-3" />
            </Button>
          )}
          <h2 className="text-3xl font-bold text-white text-center mb-6">
            DISTRICT216 MANIFESTO
          </h2>
          <p className="text-[#FEFEFE] leading-relaxed mb-6">
            Humans are in the midst of a confluence of paradigm shifts: political, technological, spiritual, and medical. The dogmatic systems that have ruled the land – dictating what to believe and how to behave on each of these fronts – are constraining our collective consciousness. Psychedelics are the key to break free from these old, ingrained patterns of thought. By altering our state of mind, we will craft new policies, unlock and integrate new technologies, and connect more fully to ourselves, our healing, and others. We will rediscover the properties of ancient medicinal plants and extrapolate to new pharmaceutical applications. It is time to unlock our potential and establish new paradigms for the next generation.
          </p>
          <p className="text-[#727CFF] leading-relaxed mb-6">
            The District216 Manifesto lays out guideposts for our community as we come together to pursue these new pathways. It encourages us to surrender to the flow and bridge the gap between what has been and what will be.
          </p>
          
          <div className="space-y-4">
            {manifestoPoints.map((point, index) => (
              <div key={index} className="border-l-4 border-[#3210FC] pl-4 relative group">
                {isAdmin && (
                  <Button
                    size="icon"
                    variant="ghost"
                    className="absolute -top-2 right-0 z-10 opacity-0 group-hover:opacity-100 transition-opacity bg-black/50 hover:bg-black/70 text-white h-7 w-7"
                    onClick={(e) => handleEditStaticContent(e, `manifesto-point-${index}`)}
                  >
                    <Edit className="w-3 h-3" />
                  </Button>
                )}
                <h3 className="text-white font-bold text-lg mb-1">
                  {index + 1}. {point.title}
                </h3>
                <p className="text-[#727CFF] text-sm leading-relaxed">
                  {point.text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Wellness Concierge */}
      <div className="px-4">
        <Card className="bg-gradient-to-r from-[#3210FC]/60 to-[#727CFF]/60 backdrop-blur-sm border-[#3210FC]/50 p-6 text-center relative group">
          {isAdmin && ( // Edit button for Wellness Concierge text
            <Button
              size="icon"
              variant="ghost"
              className="absolute top-2 right-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity bg-black/50 hover:bg-black/70 text-white h-7 w-7"
              onClick={(e) => handleEditStaticContent(e, "wellness-concierge-section")}
            >
              <Edit className="w-3 h-3" />
            </Button>
          )}
          <Sparkles className="w-10 h-10 text-white mx-auto mb-3" />
          <h3 className="text-lg font-bold text-white mb-2">
            Wellness Concierge Service
          </h3>
          <p className="text-sm text-[#FEFEFE] mb-4">
            Connect to JourneyŌM for vetted guides, compassionate support, expert advice, and valuable insights to help you navigate your journey with confidence.
          </p>
          <Link to={createPageUrl("Concierge")}>
            <Button className="bg-white text-[#20124D] hover:bg-[#FEFEFE] w-full font-semibold">
              Connect with Concierge
            </Button>
          </Link>
        </Card>
      </div>

      {editingMembership && <MembershipEditDialog />}
    </div>
  );
}
