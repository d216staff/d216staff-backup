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
    community: "bg-purple-600",
    healing: "bg-green-600",
    policy: "bg-orange-600",
    culture: "bg-pink-600",
    science: "bg-cyan-600"
  };

  return (
    <div className="min-h-screen py-12 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <BookOpen className="w-12 h-12 text-purple-400 mx-auto mb-4" />
            <h1 className="text-5xl font-bold text-white mb-4">
              From The Journal
            </h1>
            <p className="text-xl text-purple-300">
              Insights, research, and stories from the psychedelic community
            </p>
          </motion.div>
        </div>

        {/* Category Filter */}
        <div className="flex justify-center mb-12">
          <Tabs value={selectedCategory} onValueChange={setSelectedCategory}>
            <TabsList className="bg-purple-900/30 border border-purple-700/50 flex-wrap">
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="research">Research</TabsTrigger>
              <TabsTrigger value="community">Community</TabsTrigger>
              <TabsTrigger value="healing">Healing</TabsTrigger>
              <TabsTrigger value="policy">Policy</TabsTrigger>
              <TabsTrigger value="culture">Culture</TabsTrigger>
              <TabsTrigger value="science">Science</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {/* Articles Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredArticles.map((article, index) => (
            <motion.div
              key={article.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Link to={createPageUrl(`ArticleView?id=${article.id}`)}>
                <Card className="overflow-hidden border-purple-700/50 bg-gradient-to-br from-purple-900/40 to-transparent backdrop-blur-sm hover:scale-105 transition-all duration-300 h-full">
                  {article.cover_image_url && (
                    <div className="relative h-48 overflow-hidden">
                      <img 
                        src={article.cover_image_url}
                        alt={article.title}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0A0118] to-transparent" />
                    </div>
                  )}
                  
                  <div className="p-6">
                    {article.category && (
                      <Badge className={`${categoryColors[article.category]} text-white border-0 mb-3`}>
                        {article.category}
                      </Badge>
                    )}
                    
                    <h3 className="text-xl font-bold text-white mb-3 line-clamp-2">
                      {article.title}
                    </h3>
                    
                    <p className="text-purple-200 text-sm mb-4 line-clamp-3">
                      {article.excerpt}
                    </p>
                    
                    <div className="flex items-center gap-4 text-xs text-purple-400">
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
            <BookOpen className="w-16 h-16 text-purple-400 mx-auto mb-4" />
            <p className="text-xl text-purple-300">No articles found</p>
          </div>
        )}
      </div>
    </div>
  );
}