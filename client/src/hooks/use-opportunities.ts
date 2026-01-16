import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl, type OpportunityInput, type SaveOpportunityInput, type SummarizeInput } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";

// ============================================
// OPPORTUNITIES
// ============================================

interface OpportunityFilters {
  search?: string;
  agency?: string;
  naics?: string;
  setAside?: string;
  sortBy?: 'recent' | 'deadline' | 'agency';
  limit?: number;
}

export function useOpportunities(filters?: OpportunityFilters) {
  const params = new URLSearchParams();
  if (filters?.search) params.append("search", filters.search);
  if (filters?.agency) params.append("agency", filters.agency);
  if (filters?.naics) params.append("naics", filters.naics);
  if (filters?.setAside) params.append("setAside", filters.setAside);
  if (filters?.sortBy) params.append("sortBy", filters.sortBy);
  if (filters?.limit) params.append("limit", String(filters.limit));
  
  const queryString = params.toString();
  const path = `${api.opportunities.list.path}${queryString ? `?${queryString}` : ""}`;

  return useQuery({
    queryKey: [api.opportunities.list.path, filters],
    queryFn: async () => {
      const res = await fetch(path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch opportunities");
      return api.opportunities.list.responses[200].parse(await res.json());
    },
  });
}

export function useOpportunity(id: number) {
  return useQuery({
    queryKey: [api.opportunities.get.path, id],
    queryFn: async () => {
      const url = buildUrl(api.opportunities.get.path, { id });
      const res = await fetch(url, { credentials: "include" });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to fetch opportunity");
      return api.opportunities.get.responses[200].parse(await res.json());
    },
    enabled: !!id,
  });
}

// For Admin/Seeding purposes mostly
export function useCreateOpportunity() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: OpportunityInput) => {
      const res = await fetch(api.opportunities.create.path, {
        method: api.opportunities.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to create opportunity");
      return api.opportunities.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.opportunities.list.path] });
      toast({ title: "Success", description: "Opportunity created" });
    },
  });
}

// ============================================
// SAVED OPPORTUNITIES
// ============================================

export function useSavedOpportunities() {
  return useQuery({
    queryKey: [api.saved.list.path],
    queryFn: async () => {
      const res = await fetch(api.saved.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch saved opportunities");
      return api.saved.list.responses[200].parse(await res.json());
    },
  });
}

export function useSaveOpportunity() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: SaveOpportunityInput) => {
      const res = await fetch(api.saved.create.path, {
        method: api.saved.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to save opportunity");
      return api.saved.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.saved.list.path] });
      toast({ title: "Bookmarked", description: "Opportunity saved to your list" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to save opportunity", variant: "destructive" });
    }
  });
}

export function useDeleteSavedOpportunity() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.saved.delete.path, { id });
      const res = await fetch(url, { method: api.saved.delete.method, credentials: "include" });
      if (!res.ok) throw new Error("Failed to remove saved opportunity");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.saved.list.path] });
      toast({ title: "Removed", description: "Opportunity removed from saved list" });
    },
  });
}

// ============================================
// AI SUMMARY
// ============================================

export function useSummarizeOpportunity() {
  return useMutation({
    mutationFn: async (data: SummarizeInput) => {
      const res = await fetch(api.ai.summarize.path, {
        method: api.ai.summarize.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("AI summarization failed");
      return api.ai.summarize.responses[200].parse(await res.json());
    },
  });
}
