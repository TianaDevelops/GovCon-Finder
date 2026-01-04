import { useSavedOpportunities, useDeleteSavedOpportunity } from "@/hooks/use-opportunities";
import { Link } from "wouter";
import { format } from "date-fns";
import { Loader2, Trash2, ArrowRight, BookmarkX, Building } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";

export default function Saved() {
  const { data: savedItems, isLoading } = useSavedOpportunities();
  const { mutate: removeSaved } = useDeleteSavedOpportunity();

  return (
    <div className="max-w-5xl mx-auto px-4 py-12">
      <div className="mb-8">
        <h1 className="text-3xl font-serif font-bold text-primary mb-2">Saved Opportunities</h1>
        <p className="text-muted-foreground">Manage your bookmarked contracts and track potential bids.</p>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
        </div>
      ) : savedItems?.length === 0 ? (
        <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl p-12 text-center">
          <BookmarkX className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-slate-700">No saved opportunities yet</h3>
          <p className="text-slate-500 mb-6">Start searching to find contracts to add to your list.</p>
          <Link href="/" className="btn-primary">Browse Opportunities</Link>
        </div>
      ) : (
        <div className="grid gap-4">
          <AnimatePresence>
            {savedItems?.map((item) => (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white border border-border rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col md:flex-row gap-4 justify-between items-start md:items-center group"
              >
                <div className="flex-1 space-y-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-medium text-muted-foreground bg-slate-100 px-2 py-0.5 rounded">
                      Saved {format(new Date(item.createdAt || Date.now()), "MMM d")}
                    </span>
                    {item.opportunity.active ? (
                      <span className="text-xs font-bold text-green-600 uppercase tracking-wider">Active</span>
                    ) : (
                      <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Inactive</span>
                    )}
                  </div>
                  <h3 className="text-lg font-bold text-primary group-hover:text-indigo-900 transition-colors">
                    {item.opportunity.title}
                  </h3>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Building className="w-4 h-4" />
                    {item.opportunity.agency}
                  </div>
                </div>

                <div className="flex items-center gap-3 w-full md:w-auto">
                  <Link 
                    href={`/opportunity/${item.opportunityId}`}
                    className="flex-1 md:flex-none btn-outline h-10 px-4 text-sm gap-2"
                  >
                    View Details
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-muted-foreground hover:text-red-600 hover:bg-red-50"
                    onClick={() => removeSaved(item.id)}
                    title="Remove from saved"
                  >
                    <Trash2 className="w-5 h-5" />
                  </Button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
