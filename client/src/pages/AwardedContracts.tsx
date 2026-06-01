import { useState } from "react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import {
  Briefcase, Plus, Building2, Calendar, DollarSign, FileText,
  Trash2, Edit3, CheckCircle2, XCircle, ChevronRight, ArrowLeft,
  PackageOpen, BarChart3, Clock, Gem, ArrowRight
} from "lucide-react";

interface AwardedContract {
  id: number;
  userId: string;
  title: string;
  agency: string;
  solicitationNumber: string | null;
  naicsCode: string | null;
  awardValue: number | null;
  awardDate: string;
  startDate: string | null;
  endDate: string | null;
  status: string;
  notes: string | null;
  milestones: string[] | null;
  complianceItems: string[] | null;
  documents: string[] | null;
  createdAt: string;
  updatedAt: string;
}

export default function AwardedContracts() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<Partial<AwardedContract>>({
    title: "",
    agency: "",
    solicitationNumber: "",
    naicsCode: "",
    awardValue: undefined,
    startDate: "",
    endDate: "",
    status: "active",
    notes: "",
  });

  const { data: contracts, isLoading } = useQuery<AwardedContract[]>({
    queryKey: ["/api/awarded-contracts"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: Partial<AwardedContract>) => {
      const res = await apiRequest("POST", "/api/awarded-contracts", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/awarded-contracts"] });
      toast({ title: "Contract added" });
      setDialogOpen(false);
      resetForm();
    },
    onError: () => toast({ title: "Failed to add", variant: "destructive" }),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<AwardedContract> }) => {
      const res = await apiRequest("PATCH", `/api/awarded-contracts/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/awarded-contracts"] });
      toast({ title: "Contract updated" });
      setDialogOpen(false);
      resetForm();
    },
    onError: () => toast({ title: "Failed to update", variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/awarded-contracts/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/awarded-contracts"] });
      toast({ title: "Contract removed" });
    },
    onError: () => toast({ title: "Failed to remove", variant: "destructive" }),
  });

  function resetForm() {
    setEditingId(null);
    setForm({
      title: "",
      agency: "",
      solicitationNumber: "",
      naicsCode: "",
      awardValue: undefined,
      startDate: "",
      endDate: "",
      status: "active",
      notes: "",
    });
  }

  function openEdit(c: AwardedContract) {
    setEditingId(c.id);
    setForm({
      title: c.title,
      agency: c.agency,
      solicitationNumber: c.solicitationNumber || "",
      naicsCode: c.naicsCode || "",
      awardValue: c.awardValue || undefined,
      startDate: c.startDate ? c.startDate.split("T")[0] : "",
      endDate: c.endDate ? c.endDate.split("T")[0] : "",
      status: c.status,
      notes: c.notes || "",
    });
    setDialogOpen(true);
  }

  function handleSubmit() {
    if (!form.title || !form.agency) {
      toast({ title: "Title and Agency are required", variant: "destructive" });
      return;
    }
    const payload = {
      ...form,
      awardValue: form.awardValue ? Number(form.awardValue) : null,
      startDate: form.startDate ? new Date(form.startDate).toISOString() : null,
      endDate: form.endDate ? new Date(form.endDate).toISOString() : null,
    };
    if (editingId) {
      updateMutation.mutate({ id: editingId, data: payload });
    } else {
      createMutation.mutate(payload);
    }
  }

  const totalValue = contracts?.reduce((sum, c) => sum + (c.awardValue || 0), 0) || 0;
  const activeCount = contracts?.filter(c => c.status === "active").length || 0;
  const completedCount = contracts?.filter(c => c.status === "completed").length || 0;

  if (isLoading) {
    return (
      <div className="p-8 space-y-4">
        <div className="h-8 w-48 bg-muted rounded animate-pulse" />
        <div className="grid grid-cols-3 gap-4">
          {[1, 2, 3].map(i => <div key={i} className="h-24 bg-muted rounded animate-pulse" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Gem className="w-5 h-5 text-purple-500" />
            <h1 className="text-2xl font-serif font-bold text-primary">Awarded Contracts</h1>
          </div>
          <p className="text-muted-foreground text-sm">Track, manage, and fulfill your active federal contracts.</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => { resetForm(); setDialogOpen(true); }} className="gap-2">
              <Plus className="w-4 h-4" />
              Add Contract
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>{editingId ? "Edit Contract" : "Add Awarded Contract"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-2">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label>Title *</Label>
                  <Input value={form.title || ""} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Contract title" />
                </div>
                <div className="space-y-1">
                  <Label>Agency *</Label>
                  <Input value={form.agency || ""} onChange={e => setForm({ ...form, agency: e.target.value })} placeholder="Awarding agency" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label>Solicitation #</Label>
                  <Input value={form.solicitationNumber || ""} onChange={e => setForm({ ...form, solicitationNumber: e.target.value })} placeholder="e.g. W911QY-26-R-0012" />
                </div>
                <div className="space-y-1">
                  <Label>NAICS</Label>
                  <Input value={form.naicsCode || ""} onChange={e => setForm({ ...form, naicsCode: e.target.value })} placeholder="e.g. 541512" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-1">
                  <Label>Award Value ($)</Label>
                  <Input type="number" value={form.awardValue || ""} onChange={e => setForm({ ...form, awardValue: e.target.value ? Number(e.target.value) : undefined })} placeholder="0" />
                </div>
                <div className="space-y-1">
                  <Label>Start Date</Label>
                  <Input type="date" value={form.startDate || ""} onChange={e => setForm({ ...form, startDate: e.target.value })} />
                </div>
                <div className="space-y-1">
                  <Label>End Date</Label>
                  <Input type="date" value={form.endDate || ""} onChange={e => setForm({ ...form, endDate: e.target.value })} />
                </div>
              </div>
              <div className="space-y-1">
                <Label>Status</Label>
                <div className="flex gap-2">
                  {(["active", "completed", "terminated"] as const).map(s => (
                    <Button
                      key={s}
                      type="button"
                      variant={form.status === s ? "default" : "outline"}
                      size="sm"
                      onClick={() => setForm({ ...form, status: s })}
                    >
                      {s === "active" && <Clock className="w-3 h-3 mr-1" />}
                      {s === "completed" && <CheckCircle2 className="w-3 h-3 mr-1" />}
                      {s === "terminated" && <XCircle className="w-3 h-3 mr-1" />}
                      {s.charAt(0).toUpperCase() + s.slice(1)}
                    </Button>
                  ))}
                </div>
              </div>
              <div className="space-y-1">
                <Label>Notes</Label>
                <Textarea value={form.notes || ""} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="Key deliverables, contacts, compliance reminders..." rows={3} />
              </div>
              <div className="flex gap-2 justify-end">
                <Button variant="ghost" onClick={() => setDialogOpen(false)}>Cancel</Button>
                <Button onClick={handleSubmit} disabled={createMutation.isPending || updateMutation.isPending}>
                  {editingId ? "Save Changes" : "Add Contract"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <Card>
          <CardContent className="p-5 flex items-center gap-4">
            <div className="w-10 h-10 rounded-lg bg-green-50 flex items-center justify-center">
              <BarChart3 className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{activeCount}</p>
              <p className="text-xs text-muted-foreground">Active Contracts</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5 flex items-center gap-4">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <DollarSign className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">
                ${totalValue.toLocaleString()}
              </p>
              <p className="text-xs text-muted-foreground">Total Award Value</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5 flex items-center gap-4">
            <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{completedCount}</p>
              <p className="text-xs text-muted-foreground">Completed</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Contract List */}
      {contracts && contracts.length > 0 ? (
        <div className="space-y-3">
          <AnimatePresence>
            {contracts.map((c) => (
              <motion.div
                key={c.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
              >
                <Link href={`/awarded/${c.id}`} className="block">
                  <Card className="hover:shadow-md transition-shadow cursor-pointer">
                    <CardContent className="p-5">
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-semibold text-foreground">{c.title}</h3>
                            <Badge variant={c.status === "active" ? "default" : c.status === "completed" ? "secondary" : "destructive"}>
                              {c.status}
                            </Badge>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                            <span className="flex items-center gap-1"><Building2 className="w-3.5 h-3.5" /> {c.agency}</span>
                            {c.solicitationNumber && <span className="flex items-center gap-1"><FileText className="w-3.5 h-3.5" /> {c.solicitationNumber}</span>}
                            {c.naicsCode && <span>NAICS {c.naicsCode}</span>}
                            {c.awardValue && <span className="flex items-center gap-1 font-medium text-foreground"><DollarSign className="w-3.5 h-3.5" />{c.awardValue.toLocaleString()}</span>}
                          </div>
                          {(c.startDate || c.endDate) && (
                            <div className="flex items-center gap-1 text-xs text-muted-foreground mt-1">
                              <Calendar className="w-3.5 h-3.5" />
                              {c.startDate ? new Date(c.startDate).toLocaleDateString() : "N/A"}
                              {" — "}
                              {c.endDate ? new Date(c.endDate).toLocaleDateString() : "N/A"}
                            </div>
                          )}
                          {c.notes && (
                            <p className="text-sm text-muted-foreground mt-2 line-clamp-2">{c.notes}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          <Button variant="ghost" size="icon" onClick={(e) => { e.preventDefault(); openEdit(c); }} data-testid={`edit-contract-${c.id}`}>
                            <Edit3 className="w-4 h-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" onClick={(e) => { e.preventDefault(); deleteMutation.mutate(c.id); }} data-testid={`delete-contract-${c.id}`}>
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      ) : (
        <Card className="border-dashed">
          <CardContent className="p-12 text-center">
            <PackageOpen className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-foreground mb-1">No awarded contracts yet</h3>
            <p className="text-muted-foreground text-sm max-w-md mx-auto mb-4">
              When you win a federal contract, add it here to track milestones, compliance deadlines, and overall performance.
            </p>
            <Button onClick={() => { resetForm(); setDialogOpen(true); }} className="gap-2">
              <Plus className="w-4 h-4" />
              Add Your First Contract
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
