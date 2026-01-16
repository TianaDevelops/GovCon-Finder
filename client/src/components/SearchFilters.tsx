import { Search, SlidersHorizontal, ArrowUpDown } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQuery } from "@tanstack/react-query";

interface SearchFiltersProps {
  onSearch: (filters: { 
    search?: string; 
    agency?: string; 
    naics?: string;
    setAside?: string;
    sortBy?: 'recent' | 'deadline' | 'agency';
  }) => void;
  isLoading?: boolean;
}

export function SearchFilters({ onSearch, isLoading }: SearchFiltersProps) {
  const [search, setSearch] = useState("");
  const [agency, setAgency] = useState("");
  const [naics, setNaics] = useState("");
  const [setAside, setSetAside] = useState("");
  const [sortBy, setSortBy] = useState<'recent' | 'deadline' | 'agency'>('recent');
  const [showAdvanced, setShowAdvanced] = useState(false);

  const { data: agencies } = useQuery({
    queryKey: ['/api/filter-options/agencies'],
    queryFn: async () => {
      const res = await fetch('/api/filter-options/agencies');
      return res.json() as Promise<string[]>;
    },
  });

  const { data: setAsides } = useQuery({
    queryKey: ['/api/filter-options/set-asides'],
    queryFn: async () => {
      const res = await fetch('/api/filter-options/set-asides');
      return res.json() as Promise<string[]>;
    },
  });

  const { data: naicsCodes } = useQuery({
    queryKey: ['/api/filter-options/naics'],
    queryFn: async () => {
      const res = await fetch('/api/filter-options/naics');
      return res.json() as Promise<string[]>;
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch({ search, agency, naics, setAside, sortBy });
  };

  const handleSortChange = (value: 'recent' | 'deadline' | 'agency') => {
    setSortBy(value);
    onSearch({ search, agency, naics, setAside, sortBy: value });
  };

  const clearFilters = () => {
    setSearch("");
    setAgency("");
    setNaics("");
    setSetAside("");
    setSortBy('recent');
    onSearch({ search: "", agency: "", naics: "", setAside: "", sortBy: 'recent' });
  };

  const hasActiveFilters = agency || naics || setAside;

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-4xl mx-auto">
      <div className="relative flex items-center">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
        <input
          type="text"
          placeholder="Search opportunities (e.g. 'Cybersecurity', 'Construction')"
          className="w-full pl-12 pr-32 py-4 rounded-xl border border-border bg-white shadow-sm text-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all placeholder:text-muted-foreground/50"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          data-testid="input-search"
        />
        <div className="absolute right-2 flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className={showAdvanced ? "bg-muted text-primary" : "text-muted-foreground"}
            title="Advanced Filters"
            data-testid="button-toggle-filters"
          >
            <SlidersHorizontal className="w-5 h-5" />
            {hasActiveFilters && (
              <span className="absolute -top-1 -right-1 w-2 h-2 bg-primary rounded-full" />
            )}
          </Button>
          <Button 
            type="submit" 
            disabled={isLoading}
            className="rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground font-medium px-4 h-10"
            data-testid="button-search"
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
            <div className="pt-4 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Sort By</label>
                  <Select value={sortBy} onValueChange={handleSortChange}>
                    <SelectTrigger data-testid="select-sort">
                      <ArrowUpDown className="w-4 h-4 mr-2" />
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="recent">Recently Added</SelectItem>
                      <SelectItem value="deadline">Deadline (Soonest)</SelectItem>
                      <SelectItem value="agency">Agency (A-Z)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Agency</label>
                  <Select value={agency || "all"} onValueChange={(v) => setAgency(v === "all" ? "" : v)}>
                    <SelectTrigger data-testid="select-agency">
                      <SelectValue placeholder="All Agencies" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Agencies</SelectItem>
                      {agencies?.slice(0, 50).map((a) => (
                        <SelectItem key={a} value={a}>{a}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Set-Aside</label>
                  <Select value={setAside || "all"} onValueChange={(v) => setSetAside(v === "all" ? "" : v)}>
                    <SelectTrigger data-testid="select-set-aside">
                      <SelectValue placeholder="All Types" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Types</SelectItem>
                      {setAsides?.map((s) => (
                        <SelectItem key={s} value={s}>{s}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">NAICS Code</label>
                  <Select value={naics || "all"} onValueChange={(v) => setNaics(v === "all" ? "" : v)}>
                    <SelectTrigger data-testid="select-naics">
                      <SelectValue placeholder="All Codes" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Codes</SelectItem>
                      {naicsCodes?.slice(0, 100).map((n) => (
                        <SelectItem key={n} value={n}>{n}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                {hasActiveFilters && (
                  <Button 
                    type="button" 
                    variant="ghost" 
                    size="sm" 
                    onClick={clearFilters}
                    className="text-muted-foreground"
                    data-testid="button-clear-filters"
                  >
                    Clear all filters
                  </Button>
                )}
                <Button 
                  type="submit" 
                  disabled={isLoading}
                  className="ml-auto"
                  data-testid="button-apply-filters"
                >
                  Apply Filters
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </form>
  );
}
