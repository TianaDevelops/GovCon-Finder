import { useState } from "react";
import { useOpportunities } from "@/hooks/use-opportunities";
import { OpportunityCard } from "@/components/OpportunityCard";
import { SearchFilters } from "@/components/SearchFilters";
import { Loader2, Briefcase, TrendingUp, Search } from "lucide-react";
import { motion } from "framer-motion";

interface Filters {
  search?: string;
  agency?: string;
  naics?: string;
  setAside?: string;
  sortBy?: 'recent' | 'deadline' | 'agency';
}

export default function Home() {
  const [filters, setFilters] = useState<Filters>({ search: "", agency: "", naics: "", setAside: "", sortBy: 'recent' });
  const { data: opportunities, isLoading, isError } = useOpportunities(filters);

  return (
    <div className="space-y-8 pb-10">
      {/* Hero Section */}
      <section className="bg-white border-b border-border -mx-4 md:-mx-8 px-4 md:px-8 py-12 md:py-16 text-center bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-50 via-white to-white">
        <motion.div 
          initial={{ opacity: 0, y: 10 }} 
          animate={{ opacity: 1, y: 0 }} 
          className="max-w-3xl mx-auto space-y-6"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/5 text-primary text-xs font-bold uppercase tracking-wider">
            <TrendingUp className="w-3 h-3" />
            Federal Contracting Intelligence
          </div>
          <h1 className="text-4xl md:text-5xl font-serif font-bold text-primary tracking-tight">
            Find Your Next Government Opportunity
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Search thousands of active federal contracts. Use AI to analyze requirements and find the perfect match for your business.
          </p>
          
          <div className="pt-4">
            <SearchFilters onSearch={setFilters} isLoading={isLoading} />
          </div>
        </motion.div>
      </section>

      {/* Results Section */}
      <section className="max-w-5xl mx-auto px-4">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold font-serif flex items-center gap-2 text-primary">
            <Briefcase className="w-5 h-5 text-accent" />
            {filters.search || filters.agency ? "Search Results" : "Recent Opportunities"}
          </h2>
          {!isLoading && opportunities && (
            <span className="text-sm text-muted-foreground font-medium bg-muted px-2 py-1 rounded-md">
              {opportunities.length} found
            </span>
          )}
        </div>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <Loader2 className="w-10 h-10 text-primary animate-spin mb-4" />
            <p className="text-muted-foreground">Scanning federal databases...</p>
          </div>
        ) : isError ? (
          <div className="bg-red-50 border border-red-100 rounded-xl p-8 text-center text-red-800">
            <p className="font-semibold">Something went wrong fetching opportunities.</p>
            <p className="text-sm mt-2 opacity-80">Please check your connection and try again.</p>
          </div>
        ) : opportunities?.length === 0 ? (
          <div className="bg-muted/30 border-2 border-dashed border-muted rounded-xl p-12 text-center text-muted-foreground">
            <Search className="w-12 h-12 mx-auto mb-4 opacity-20" />
            <p className="text-lg font-medium">No opportunities found matching your criteria</p>
            <p className="text-sm">Try adjusting your filters or search terms.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {opportunities?.map((opp, index) => (
              <OpportunityCard key={opp.id} opportunity={opp} index={index} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
