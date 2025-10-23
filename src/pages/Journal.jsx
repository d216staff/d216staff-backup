import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BookOpen, Calendar, User } from "lucide-react";
import { format } from "date-fns";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function Journal() {
  const [selectedCategory, setSelectedCategory] = useState("all");

  const { data: articles, isLoading } = useQuery({
    queryKey: ['articles'],
    queryFn: () => base44.entities.Article.list("-published_date"),
    initialData: [],
  });

  const filteredArticles = selectedCategory === "all"
    ? articles
    : articles.filter(article => article.category === selectedCategory);

  const categoryColors = {
    research: "bg-blue-600",
    community: "bg-[#3210FC]",
    healing: "bg-green-600",
    policy: "bg-orange-600",
    culture: "bg-pink-600",
    science: "bg-cyan-600"
  };

  return (
    <div className="pb-6">
      {/* Header */}
      <div className="px-4 pt-6 pb-6 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <BookOpen className="w-12 h-12 text-[#3210FC] mx-auto mb-4" />
          <h1 className="text-3xl md:text-4xl font-bold text-white mb-4">
            From The Journal
          </h1>
          <p className="text-[#FEFEFE] text-lg">
            Insights, research, and stories from the psychedelic community
          </p>
        </motion.div>
      </div>

      {/* Category Filter */}
      <div className="px-4 mb-8 overflow-x-auto">
        <Tabs value={selectedCategory} onValueChange={setSelectedCategory}>
          <TabsList className="bg-[#3210FC]/20 border border-[#3210FC]/50 flex-wrap justify-center">
            <TabsTrigger value="all" className="text-xs data-[state=active]:bg-[#3210FC] data-[state=active]:text-white text-[#727CFF]">All</TabsTrigger>
            <TabsTrigger value="research" className="text-xs data-[state=active]:bg-[#3210FC] data-[state=active]:text-white text-[#727CFF]">Research</TabsTrigger>
            <TabsTrigger value="community" className="text-xs data-[state=active]:bg-[#3210FC] data-[state=active]:text-white text-[#727CFF]">Community</TabsTrigger>
            <TabsTrigger value="healing" className="text-xs data-[state=active]:bg-[#3210FC] data-[state=active]:text-white text-[#727CFF]">Healing</TabsTrigger>
            <TabsTrigger value="policy" className="text-xs data-[state=active]:bg-[#3210FC] data-[state=active]:text-white text-[#727CFF]">Policy</TabsTrigger>
            <TabsTrigger value="culture" className="text-xs data-[state=active]:bg-[#3210FC] data-[state=active]:text-white text-[#727CFF]">Culture</TabsTrigger>
            <TabsTrigger value="science" className="text-xs data-[state=active]:bg-[#3210FC] data-[state=active]:text-white text-[#727CFF]">Science</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Articles Grid */}
      <div className="px-4 space-y-4">
        {filteredArticles.map((article, index) => (
          <motion.div
            key={article.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
          >
            <Link to={createPageUrl(`ArticleView?id=${article.id}`)}>
              <Card className="overflow-hidden border-[#3210FC]/50 bg-gradient-to-br from-[#3210FC]/20 to-transparent backdrop-blur-sm hover:border-[#3210FC] transition-all">
                {article.cover_image_url && (
                  <div className="relative h-48 overflow-hidden">
                    <img 
                      src={article.cover_image_url}
                      alt={article.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#20124D] to-transparent" />
                  </div>
                )}
                
                <div className="p-4">
                  {article.category && (
                    <Badge className={`${categoryColors[article.category]} text-white border-0 mb-3`}>
                      {article.category}
                    </Badge>
                  )}
                  
                  <h3 className="text-xl font-bold text-white mb-3 line-clamp-2">
                    {article.title}
                  </h3>
                  
                  <p className="text-[#FEFEFE] text-sm mb-4 line-clamp-3">
                    {article.excerpt}
                  </p>
                  
                  <div className="flex items-center gap-4 text-xs text-[#727CFF]">
                    {article.author_name && (
                      <div className="flex items-center gap-1">
                        <User className="w-3 h-3" />
                        {article.author_name}
                      </div>
                    )}
                    {article.published_date && (
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {format(new Date(article.published_date), "MMM d, yyyy")}
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            </Link>
          </motion.div>
        ))}
      </div>

      {filteredArticles.length === 0 && !isLoading && (
        <div className="text-center py-20">
          <BookOpen className="w-16 h-16 text-[#727CFF] mx-auto mb-4" />
          <p className="text-[#FEFEFE] text-xl">No articles found</p>
        </div>
      )}
    </div>
  );
}