import { useOpportunity, useSaveOpportunity } from "@/hooks/use-opportunities";
import { useRoute, Link } from "wouter";
import { AiSummary } from "@/components/AiSummary";
import { Loader2, ArrowLeft, Building2, Calendar, FileText, Globe, Bookmark, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { motion } from "framer-motion";

export default function OpportunityDetail() {
  const [, params] = useRoute("/opportunity/:id");
  const id = params?.id ? parseInt(params.id) : 0;
  
  const { data: opportunity, isLoading, isError } = useOpportunity(id);
  const { mutate: saveOpportunity, isPending: isSaving } = useSaveOpportunity();

  const handleSave = () => {
    if (opportunity) {
      saveOpportunity({ 
        opportunityId: opportunity.id,
        notes: "",
        status: "saved"
      });
    }
  };

  if (isLoading) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-20">
        <Loader2 className="w-10 h-10 text-primary animate-spin mb-4" />
        <p className="text-muted-foreground animate-pulse">Retrieving contract details...</p>
      </div>
    );
  }

  if (isError || !opportunity) {
    return (
      <div className="p-8 text-center max-w-md mx-auto mt-20">
        <h2 className="text-2xl font-bold text-primary mb-2">Opportunity Not Found</h2>
        <p className="text-muted-foreground mb-6">The contract you are looking for may have been removed or does not exist.</p>
        <Link href="/" className="btn-primary">Return Home</Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-8">
      {/* Header Navigation */}
      <Link href="/" className="inline-flex items-center text-sm font-medium text-muted-foreground hover:text-primary transition-colors">
        <ArrowLeft className="w-4 h-4 mr-1" />
        Back to Search
      </Link>

      {/* Main Header Card */}
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-2xl border border-border shadow-sm p-6 md:p-8"
      >
        <div className="flex flex-col md:flex-row gap-6 justify-between items-start">
          <div className="flex-1 space-y-4">
            <div className="flex flex-wrap gap-2">
              {opportunity.active ? (
                <span className="bg-green-100 text-green-700 px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wide">
                  Active
                </span>
              ) : (
                <span className="bg-slate-100 text-slate-600 px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wide">
                  Inactive
                </span>
              )}
              {opportunity.setAside && (
                <span className="bg-amber-100 text-amber-800 px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wide">
                  {opportunity.setAside}
                </span>
              )}
            </div>

            <h1 className="text-2xl md:text-3xl font-serif font-bold text-primary leading-tight">
              {opportunity.title}
            </h1>

            <div className="flex flex-wrap gap-6 text-sm text-muted-foreground pt-2">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-primary/60" />
                <span className="font-medium text-foreground">{opportunity.agency}</span>
              </div>
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-primary/60" />
                <span className="font-mono">Solicitation #: {opportunity.solicitationNumber || 'N/A'}</span>
              </div>
            </div>
          </div>

          <div className="flex gap-3 w-full md:w-auto">
             <Button 
                onClick={handleSave} 
                disabled={isSaving}
                className="flex-1 md:flex-none gap-2 bg-white text-primary border border-input hover:bg-slate-50 hover:text-primary shadow-sm"
              >
                <Bookmark className="w-4 h-4" />
                {isSaving ? "Saving..." : "Save"}
              </Button>
              <Button className="flex-1 md:flex-none gap-2 bg-primary hover:bg-primary/90">
                <Share2 className="w-4 h-4" />
                Share
              </Button>
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content Column */}
        <div className="lg:col-span-2 space-y-8">
          {/* AI Section */}
          <section>
            <AiSummary text={`${opportunity.title}\n\n${opportunity.description}`} />
          </section>

          {/* Description */}
          <section className="bg-white rounded-xl border border-border p-6 shadow-sm">
            <h3 className="text-lg font-bold font-serif text-primary mb-4 flex items-center gap-2">
              <FileText className="w-5 h-5 text-accent" />
              Full Description
            </h3>
            <div className="prose prose-sm prose-slate max-w-none text-slate-600">
              <p className="whitespace-pre-wrap leading-relaxed">{opportunity.description}</p>
            </div>
            
            {opportunity.link && (
              <div className="mt-6 pt-6 border-t border-border">
                <a 
                  href={opportunity.link} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="inline-flex items-center text-primary font-medium hover:underline gap-1"
                >
                  View original source on SAM.gov
                  <Globe className="w-4 h-4" />
                </a>
              </div>
            )}
          </section>
        </div>

        {/* Sidebar Info Column */}
        <div className="space-y-6">
          <section className="bg-white rounded-xl border border-border p-6 shadow-sm">
            <h3 className="text-sm font-bold uppercase tracking-wide text-muted-foreground mb-4">Key Dates</h3>
            
            <div className="space-y-4">
              <div className="flex gap-3">
                <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center flex-shrink-0">
                  <Calendar className="w-5 h-5 text-slate-500" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground font-medium">Posted Date</p>
                  <p className="text-sm font-semibold text-foreground">
                    {format(new Date(opportunity.postedDate), "MMMM d, yyyy")}
                  </p>
                </div>
              </div>

              {opportunity.responseDeadline && (
                <div className="flex gap-3">
                  <div className="w-10 h-10 rounded-lg bg-orange-50 flex items-center justify-center flex-shrink-0">
                    <Calendar className="w-5 h-5 text-orange-600" />
                  </div>
                  <div>
                    <p className="text-xs text-orange-600/80 font-medium">Response Deadline</p>
                    <p className="text-sm font-semibold text-orange-700">
                      {format(new Date(opportunity.responseDeadline), "MMMM d, yyyy")}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </section>

          <section className="bg-white rounded-xl border border-border p-6 shadow-sm">
             <h3 className="text-sm font-bold uppercase tracking-wide text-muted-foreground mb-4">Classifications</h3>
             <div className="space-y-3">
               {opportunity.naicsCode && (
                 <div>
                   <p className="text-xs text-muted-foreground mb-1">NAICS Code</p>
                   <p className="font-mono text-sm bg-muted p-2 rounded">{opportunity.naicsCode}</p>
                 </div>
               )}
               {opportunity.tags && opportunity.tags.length > 0 && (
                 <div>
                   <p className="text-xs text-muted-foreground mb-2">Keywords</p>
                   <div className="flex flex-wrap gap-2">
                     {opportunity.tags.map(tag => (
                       <span key={tag} className="text-xs bg-slate-100 text-slate-700 px-2 py-1 rounded-md border border-slate-200">
                         {tag}
                       </span>
                     ))}
                   </div>
                 </div>
               )}
             </div>
          </section>
        </div>
      </div>
    </div>
  );
}
