import { Search, SlidersHorizontal } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface SearchFiltersProps {
  onSearch: (filters: { search?: string; agency?: string; naics?: string }) => void;
  isLoading?: boolean;
}

export function SearchFilters({ onSearch, isLoading }: SearchFiltersProps) {
  const [search, setSearch] = useState("");
  const [agency, setAgency] = useState("");
  const [naics, setNaics] = useState("");
  const [showAdvanced, setShowAdvanced] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch({ search, agency, naics });
  };

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-3xl mx-auto">
      <div className="relative flex items-center">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
        <input
          type="text"
          placeholder="Search opportunities (e.g. 'Cybersecurity', 'Construction')"
          className="w-full pl-12 pr-32 py-4 rounded-xl border border-border bg-white shadow-sm text-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all placeholder:text-muted-foreground/50"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="absolute right-2 flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className={showAdvanced ? "bg-muted text-primary" : "text-muted-foreground"}
            title="Advanced Filters"
          >
            <SlidersHorizontal className="w-5 h-5" />
          </Button>
          <Button 
            type="submit" 
            disabled={isLoading}
            className="rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground font-medium px-4 h-10"
          >
            {isLoading ? "Searching..." : "Search"}
          </Button>
        </div>
      </div>

      <AnimatePresence>
        {showAdvanced && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="pt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Agency</label>
                <input
                  type="text"
                  placeholder="e.g. Department of Defense"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm"
                  value={agency}
                  onChange={(e) => setAgency(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">NAICS Code</label>
                <input
                  type="text"
                  placeholder="e.g. 541512"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm font-mono"
                  value={naics}
                  onChange={(e) => setNaics(e.target.value)}
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </form>
  );
}
