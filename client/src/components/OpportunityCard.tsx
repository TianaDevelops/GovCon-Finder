import { Link } from "wouter";
import { format } from "date-fns";
import { Building, Calendar, ArrowRight, Tag } from "lucide-react";
import { motion } from "framer-motion";
import type { Opportunity } from "@shared/schema";

interface OpportunityCardProps {
  opportunity: Opportunity;
  index?: number;
}

export function OpportunityCard({ opportunity, index = 0 }: OpportunityCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, duration: 0.3 }}
      className="group bg-white rounded-xl border border-border p-5 hover:shadow-lg hover:border-primary/20 transition-all duration-300 relative overflow-hidden"
    >
      <div className="absolute top-0 left-0 w-1 h-full bg-primary opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      
      <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
        <div className="flex-1 space-y-3">
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground uppercase tracking-wider">
            {opportunity.naicsCode && (
              <span className="bg-muted px-2 py-1 rounded-md font-mono text-primary/80">
                NAICS: {opportunity.naicsCode}
              </span>
            )}
            {opportunity.setAside && (
              <span className="bg-amber-50 text-amber-700 px-2 py-1 rounded-md border border-amber-100">
                {opportunity.setAside}
              </span>
            )}
          </div>
          
          <h3 className="text-lg md:text-xl font-bold font-serif text-foreground group-hover:text-primary transition-colors">
            {opportunity.title}
          </h3>

          <div className="flex flex-wrap items-center gap-y-2 gap-x-6 text-sm text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <Building className="w-4 h-4" />
              <span>{opportunity.agency}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Calendar className="w-4 h-4" />
              <span>Posted: {format(new Date(opportunity.postedDate), "MMM d, yyyy")}</span>
            </div>
            {opportunity.responseDeadline && (
              <div className="flex items-center gap-1.5 text-orange-600 font-medium bg-orange-50 px-2 py-0.5 rounded">
                <Calendar className="w-4 h-4" />
                <span>Due: {format(new Date(opportunity.responseDeadline), "MMM d")}</span>
              </div>
            )}
          </div>
        </div>

        <div className="flex md:flex-col items-center md:items-end justify-between md:justify-center gap-3 mt-2 md:mt-0">
          <Link 
            href={`/opportunity/${opportunity.id}`}
            className="btn-outline w-full md:w-auto gap-2 group/btn hover:border-primary hover:text-primary"
          >
            View Details
            <ArrowRight className="w-4 h-4 transition-transform group-hover/btn:translate-x-0.5" />
          </Link>
        </div>
      </div>
    </motion.div>
  );
}
