import { useState } from "react";
import { useParams, Link } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { motion } from "framer-motion";
import {
  ArrowLeft, Briefcase, Building2, Calendar, DollarSign, FileText,
  CheckCircle2, XCircle, Clock, AlertTriangle, Users, FileCheck,
  Receipt, ClipboardList, TrendingUp, Pencil, Trash2, Plus,
  PackageOpen, Gem, AlertCircle, BarChart3, Shield, Wrench,
  Banknote, CreditCard, History, FilePen, ListChecks, Star,
  ChevronDown, ChevronUp
} from "lucide-react";

// --- Types ---
interface AwardedContract {
  id: number; title: string; agency: string; solicitationNumber: string | null;
  naicsCode: string | null; awardValue: number | null; awardDate: string;
  startDate: string | null; endDate: string | null; status: string; notes: string | null;
}
interface CDRL {
  id: number; contractId: number; cdrlNumber: string | null; title: string;
  description: string | null; dueDate: string | null; frequency: string | null;
  status: string; submittedAt: string | null; acceptedAt: string | null;
  deliverableType: string | null; notes: string | null;
}
interface Invoice {
  id: number; contractId: number; invoiceNumber: string; clins: string[] | null;
  amount: number; submittedDate: string; paidDate: string | null; status: string;
  paymentMethod: string | null; retainageAmount: number | null; notes: string | null;
}
interface Modification {
  id: number; contractId: number; modNumber: string; modType: string;
  description: string; valueChange: number; effectiveDate: string | null;
  approvedDate: string | null; status: string; notes: string | null;
}
interface ComplianceItem {
  id: number; contractId: number; itemType: string; title: string;
  description: string | null; dueDate: string | null; frequency: string | null;
  status: string; completedAt: string | null; notes: string | null;
}
interface TeamMember {
  id: number; contractId: number; name: string; role: string;
  email: string | null; phone: string | null; clearanceLevel: string | null;
  laborCategory: string | null; hourlyRate: number | null; isActive: boolean; notes: string | null;
}
interface Budget {
  id: number; contractId: number; totalBudget: number; spentToDate: number;
  laborBudget: number | null; laborSpent: number;
  materialBudget: number | null; materialSpent: number;
  overheadBudget: number | null; overheadSpent: number;
  feeBudget: number | null; feeSpent: number;
}

// --- Helpers ---
const statusColor = (s: string) => {
  const map: Record<string, string> = {
    active: "bg-green-100 text-green-700", completed: "bg-blue-100 text-blue-700", terminated: "bg-red-100 text-red-700",
    pending: "bg-yellow-100 text-yellow-700", submitted: "bg-indigo-100 text-indigo-700", accepted: "bg-green-100 text-green-700",
    overdue: "bg-red-100 text-red-700", approved: "bg-green-100 text-green-700", paid: "bg-green-100 text-green-700",
    rejected: "bg-red-100 text-red-700", executed: "bg-green-100 text-green-700", "in_progress": "bg-blue-100 text-blue-700",
  };
  return map[s] || "bg-muted text-muted-foreground";
};
const formatDate = (d: string | null) => d ? new Date(d).toLocaleDateString() : "—";
const formatCurrency = (n: number) => `$${n.toLocaleString()}`;
const daysUntil = (d: string | null) => {
  if (!d) return null;
  const diff = new Date(d).getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
};

// --- Main Page ---
export default function ContractDetail() {
  const { id } = useParams<{ id: string }>();
  const contractId = parseInt(id || "0");
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("overview");

  const { data: contract, isLoading: cLoading } = useQuery<AwardedContract>({
    queryKey: [`/api/awarded-contracts/${contractId}`], enabled: !!contractId,
  });
  const { data: deliverables, isLoading: dLoading } = useQuery<CDRL[]>({
    queryKey: [`/api/awarded-contracts/${contractId}/deliverables`], enabled: !!contractId,
  });
  const { data: invoices, isLoading: iLoading } = useQuery<Invoice[]>({
    queryKey: [`/api/awarded-contracts/${contractId}/invoices`], enabled: !!contractId,
  });
  const { data: modifications, isLoading: mLoading } = useQuery<Modification[]>({
    queryKey: [`/api/awarded-contracts/${contractId}/modifications`], enabled: !!contractId,
  });
  const { data: compliance, isLoading: compLoading } = useQuery<ComplianceItem[]>({
    queryKey: [`/api/awarded-contracts/${contractId}/compliance`], enabled: !!contractId,
  });
  const { data: team, isLoading: tLoading } = useQuery<TeamMember[]>({
    queryKey: [`/api/awarded-contracts/${contractId}/team`], enabled: !!contractId,
  });
  const { data: budget, isLoading: bLoading } = useQuery<Budget>({
    queryKey: [`/api/awarded-contracts/${contractId}/budget`], enabled: !!contractId,
  });

  if (cLoading) return <div className="p-8"><div className="h-8 w-64 bg-muted rounded animate-pulse" /></div>;
  if (!contract) return <div className="p-8 text-center"><PackageOpen className="w-12 h-12 mx-auto mb-4 text-muted-foreground" /><h2 className="text-lg font-semibold">Contract not found</h2><Link href="/awarded"><Button className="mt-4">Back to Contracts</Button></Link></div>;

  const overdueDeliverables = deliverables?.filter(d => d.status === "overdue" || (d.dueDate && daysUntil(d.dueDate)! < 0 && d.status !== "accepted")).length || 0;
  const overdueCompliance = compliance?.filter(c => c.dueDate && daysUntil(c.dueDate)! < 0 && c.status !== "completed").length || 0;
  const totalInvoiced = invoices?.reduce((sum, i) => sum + i.amount, 0) || 0;
  const totalPaid = invoices?.filter(i => i.status === "paid").reduce((sum, i) => sum + i.amount, 0) || 0;
  const pendingPayment = totalInvoiced - totalPaid;
  const currentValue = (contract.awardValue || 0) + (modifications?.reduce((sum, m) => sum + m.valueChange, 0) || 0);
  const budgetPct = budget && budget.totalBudget > 0 ? Math.min(100, Math.round((budget.spentToDate / budget.totalBudget) * 100)) : 0;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <Link href="/awarded" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-3">
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to Awarded Contracts
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h1 className="text-2xl font-serif font-bold text-primary">{contract.title}</h1>
              <Badge className={statusColor(contract.status)}>{contract.status}</Badge>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
              <span className="flex items-center gap-1"><Building2 className="w-3.5 h-3.5" /> {contract.agency}</span>
              {contract.solicitationNumber && <span className="flex items-center gap-1"><FileText className="w-3.5 h-3.5" /> {contract.solicitationNumber}</span>}
              {contract.naicsCode && <span>NAICS {contract.naicsCode}</span>}
              {contract.awardValue && <span className="flex items-center gap-1 font-medium text-foreground"><DollarSign className="w-3.5 h-3.5" />{contract.awardValue.toLocaleString()}</span>}
            </div>
            {(contract.startDate || contract.endDate) && (
              <div className="flex items-center gap-1 text-xs text-muted-foreground mt-1">
                <Calendar className="w-3.5 h-3.5" />
                {formatDate(contract.startDate)} — {formatDate(contract.endDate)}
              </div>
            )}
            {contract.notes && <p className="text-sm text-muted-foreground mt-2 max-w-2xl">{contract.notes}</p>}
          </div>
          <div className="flex gap-2">
            {overdueDeliverables > 0 && <Badge variant="destructive" className="gap-1"><AlertTriangle className="w-3 h-3" />{overdueDeliverables} Overdue Deliverables</Badge>}
            {overdueCompliance > 0 && <Badge variant="destructive" className="gap-1"><AlertCircle className="w-3 h-3" />{overdueCompliance} Overdue Compliance</Badge>}
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        <Card><CardContent className="p-4"><div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-green-50 flex items-center justify-center"><Receipt className="w-4 h-4 text-green-600" /></div>
          <div><p className="text-lg font-bold">{formatCurrency(totalPaid)}</p><p className="text-xs text-muted-foreground">Paid to Date</p></div>
        </div></CardContent></Card>
        <Card><CardContent className="p-4"><div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-yellow-50 flex items-center justify-center"><Clock className="w-4 h-4 text-yellow-600" /></div>
          <div><p className="text-lg font-bold">{formatCurrency(pendingPayment)}</p><p className="text-xs text-muted-foreground">Pending Payment</p></div>
        </div></CardContent></Card>
        <Card><CardContent className="p-4"><div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center"><BarChart3 className="w-4 h-4 text-blue-600" /></div>
          <div><p className="text-lg font-bold">{formatCurrency(currentValue)}</p><p className="text-xs text-muted-foreground">Current Value</p></div>
        </div></CardContent></Card>
        <Card><CardContent className="p-4"><div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-purple-50 flex items-center justify-center"><ListChecks className="w-4 h-4 text-purple-600" /></div>
          <div><p className="text-lg font-bold">{deliverables?.filter(d => d.status === "accepted").length || 0}/{deliverables?.length || 0}</p><p className="text-xs text-muted-foreground">Deliverables Accepted</p></div>
        </div></CardContent></Card>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="mb-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="deliverables">Deliverables {overdueDeliverables > 0 && <span className="ml-1 text-red-500">({overdueDeliverables})</span>}</TabsTrigger>
          <TabsTrigger value="financials">Financials</TabsTrigger>
          <TabsTrigger value="compliance">Compliance {overdueCompliance > 0 && <span className="ml-1 text-red-500">({overdueCompliance})</span>}</TabsTrigger>
          <TabsTrigger value="team">Team</TabsTrigger>
          <TabsTrigger value="mods">Modifications</TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <OverviewTab contract={contract} budget={budget} budgetPct={budgetPct} modifications={modifications || []} deliverables={deliverables || []} compliance={compliance || []} invoices={invoices || []} />
        </TabsContent>
        <TabsContent value="deliverables">
          <DeliverablesTab contractId={contractId} items={deliverables || []} loading={dLoading} />
        </TabsContent>
        <TabsContent value="financials">
          <FinancialsTab contractId={contractId} budget={budget} invoices={invoices || []} loading={bLoading || iLoading} />
        </TabsContent>
        <TabsContent value="compliance">
          <ComplianceTab contractId={contractId} items={compliance || []} loading={compLoading} />
        </TabsContent>
        <TabsContent value="team">
          <TeamTab contractId={contractId} members={team || []} loading={tLoading} />
        </TabsContent>
        <TabsContent value="mods">
          <ModificationsTab contractId={contractId} mods={modifications || []} loading={mLoading} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

// ========== OVERVIEW TAB ==========
function OverviewTab({ contract, budget, budgetPct, modifications, deliverables, compliance, invoices }: {
  contract: AwardedContract; budget?: Budget; budgetPct: number; modifications: Modification[];
  deliverables: CDRL[]; compliance: ComplianceItem[]; invoices: Invoice[];
}) {
  return (
    <div className="space-y-4">
      {/* Budget Progress */}
      {budget && (
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium flex items-center gap-2"><BarChart3 className="w-4 h-4" />Budget Burn</CardTitle></CardHeader>
          <CardContent>
            <div className="flex justify-between text-sm mb-2">
              <span className="text-muted-foreground">Spent: {formatCurrency(budget.spentToDate)}</span>
              <span className="font-medium">{budgetPct}% of {formatCurrency(budget.totalBudget)}</span>
            </div>
            <Progress value={budgetPct} className="h-2" />
            {budgetPct > 85 && <p className="text-xs text-red-600 mt-2 flex items-center gap-1"><AlertTriangle className="w-3 h-3" />Budget is at {budgetPct}% — watch for overruns</p>}
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Recent Deliverables */}
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium flex items-center gap-2"><ClipboardList className="w-4 h-4" />Upcoming Deliverables</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {deliverables.filter(d => d.status !== "accepted").slice(0, 5).map(d => (
              <div key={d.id} className="flex items-center justify-between text-sm py-1 border-b last:border-0">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-xs">{d.cdrlNumber || "CDRL"}</Badge>
                  <span className="truncate max-w-[200px]">{d.title}</span>
                </div>
                <span className={d.dueDate && daysUntil(d.dueDate)! < 7 ? "text-red-600 font-medium" : "text-muted-foreground"}>{formatDate(d.dueDate)}</span>
              </div>
            ))}
            {deliverables.filter(d => d.status !== "accepted").length === 0 && <p className="text-sm text-muted-foreground">No upcoming deliverables</p>}
          </CardContent>
        </Card>

        {/* Recent Invoices */}
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium flex items-center gap-2"><Receipt className="w-4 h-4" />Recent Invoices</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {invoices.slice(0, 5).map(i => (
              <div key={i.id} className="flex items-center justify-between text-sm py-1 border-b last:border-0">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-xs">{i.invoiceNumber}</Badge>
                  <span className={i.status === "paid" ? "text-green-600" : i.status === "rejected" ? "text-red-600" : "text-muted-foreground"}>{i.status}</span>
                </div>
                <span className="font-medium">{formatCurrency(i.amount)}</span>
              </div>
            ))}
            {invoices.length === 0 && <p className="text-sm text-muted-foreground">No invoices submitted yet</p>}
          </CardContent>
        </Card>

        {/* Compliance Items */}
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium flex items-center gap-2"><Shield className="w-4 h-4" />Compliance Status</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {compliance.slice(0, 5).map(c => (
              <div key={c.id} className="flex items-center justify-between text-sm py-1 border-b last:border-0">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-xs">{c.itemType.replace(/_/g, " ")}</Badge>
                  <span className="truncate max-w-[200px]">{c.title}</span>
                </div>
                <span className={c.dueDate && daysUntil(c.dueDate)! < 7 ? "text-red-600 font-medium" : "text-muted-foreground"}>{formatDate(c.dueDate)}</span>
              </div>
            ))}
            {compliance.length === 0 && <p className="text-sm text-muted-foreground">No compliance items</p>}
          </CardContent>
        </Card>

        {/* Modifications */}
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium flex items-center gap-2"><FilePen className="w-4 h-4" />Recent Modifications</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {modifications.slice(0, 5).map(m => (
              <div key={m.id} className="flex items-center justify-between text-sm py-1 border-b last:border-0">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-xs">{m.modNumber}</Badge>
                  <span className="truncate max-w-[200px]">{m.description}</span>
                </div>
                <span className={m.valueChange > 0 ? "text-green-600" : m.valueChange < 0 ? "text-red-600" : "text-muted-foreground"}>{m.valueChange !== 0 ? formatCurrency(m.valueChange) : "—"}</span>
              </div>
            ))}
            {modifications.length === 0 && <p className="text-sm text-muted-foreground">No modifications</p>}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// ========== DELIVERABLES TAB ==========
function DeliverablesTab({ contractId, items, loading }: { contractId: number; items: CDRL[]; loading: boolean }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<CDRL | null>(null);
  const [form, setForm] = useState<Partial<CDRL>>({ title: "", cdrlNumber: "", description: "", dueDate: "", frequency: "one_time", status: "pending", deliverableType: "report", notes: "" });

  const create = useMutation({
    mutationFn: (data: Partial<CDRL>) => apiRequest("POST", `/api/awarded-contracts/${contractId}/deliverables`, data).then(r => r.json()),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: [`/api/awarded-contracts/${contractId}/deliverables`] }); toast({ title: "Deliverable added" }); setDialogOpen(false); setForm({ title: "", cdrlNumber: "", description: "", dueDate: "", frequency: "one_time", status: "pending", deliverableType: "report", notes: "" }); },
    onError: () => toast({ title: "Failed to add", variant: "destructive" }),
  });
  const update = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<CDRL> }) => apiRequest("PATCH", `/api/deliverables/${id}`, data).then(r => r.json()),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: [`/api/awarded-contracts/${contractId}/deliverables`] }); toast({ title: "Deliverable updated" }); setDialogOpen(false); setEditing(null); },
    onError: () => toast({ title: "Failed to update", variant: "destructive" }),
  });
  const del = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/deliverables/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: [`/api/awarded-contracts/${contractId}/deliverables`] }); toast({ title: "Deliverable removed" }); },
    onError: () => toast({ title: "Failed to delete", variant: "destructive" }),
  });

  function openEdit(item: CDRL) {
    setEditing(item);
    setForm({ ...item, dueDate: item.dueDate ? item.dueDate.split("T")[0] : "" });
    setDialogOpen(true);
  }
  function handleSubmit() {
    if (!form.title) { toast({ title: "Title is required", variant: "destructive" }); return; }
    const payload = { ...form, dueDate: form.dueDate ? new Date(form.dueDate).toISOString() : null };
    if (editing) update.mutate({ id: editing.id, data: payload });
    else create.mutate(payload);
  }

  if (loading) return <div className="h-64 bg-muted rounded animate-pulse" />;

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold">Contract Data Requirements (CDRLs)</h2>
        <Button onClick={() => { setEditing(null); setForm({ title: "", cdrlNumber: "", description: "", dueDate: "", frequency: "one_time", status: "pending", deliverableType: "report", notes: "" }); setDialogOpen(true); }} size="sm"><Plus className="w-4 h-4 mr-1" />Add Deliverable</Button>
      </div>
      <div className="space-y-3">
        {items.map(d => {
          const overdue = d.dueDate && daysUntil(d.dueDate)! < 0 && d.status !== "accepted";
          return (
            <Card key={d.id} className={overdue ? "border-red-300" : ""}>
              <CardContent className="p-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      {d.cdrlNumber && <Badge variant="outline">{d.cdrlNumber}</Badge>}
                      <h3 className="font-semibold">{d.title}</h3>
                      <Badge className={statusColor(d.status)}>{d.status}</Badge>
                      {overdue && <Badge variant="destructive" className="gap-1"><AlertTriangle className="w-3 h-3" />Overdue</Badge>}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                      {d.deliverableType && <span className="capitalize">{d.deliverableType.replace(/_/g, " ")}</span>}
                      {d.frequency && <span className="capitalize">{d.frequency.replace(/_/g, " ")}</span>}
                      {d.dueDate && <span className={overdue ? "text-red-600 font-medium" : ""}>Due: {formatDate(d.dueDate)}</span>}
                      {d.submittedAt && <span>Submitted: {formatDate(d.submittedAt)}</span>}
                      {d.acceptedAt && <span>Accepted: {formatDate(d.acceptedAt)}</span>}
                    </div>
                    {d.description && <p className="text-sm text-muted-foreground mt-1">{d.description}</p>}
                  </div>
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="sm" onClick={() => openEdit(d)}><Pencil className="w-4 h-4" /></Button>
                    <Button variant="ghost" size="sm" className="text-destructive" onClick={() => del.mutate(d.id)}><Trash2 className="w-4 h-4" /></Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
        {items.length === 0 && (
          <Card className="border-dashed"><CardContent className="p-8 text-center"><ClipboardList className="w-10 h-10 mx-auto mb-3 text-muted-foreground" /><p className="text-muted-foreground">No deliverables added yet. Add CDRLs to track contract requirements.</p></CardContent></Card>
        )}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editing ? "Edit Deliverable" : "Add Deliverable"}</DialogTitle></DialogHeader>
          <div className="space-y-3 mt-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label>Title *</Label><Input value={form.title || ""} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Deliverable title" /></div>
              <div className="space-y-1"><Label>CDRL Number</Label><Input value={form.cdrlNumber || ""} onChange={e => setForm({ ...form, cdrlNumber: e.target.value })} placeholder="e.g., A001" /></div>
            </div>
            <div className="space-y-1"><Label>Description</Label><Textarea value={form.description || ""} onChange={e => setForm({ ...form, description: e.target.value })} rows={2} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label>Due Date</Label><Input type="date" value={form.dueDate || ""} onChange={e => setForm({ ...form, dueDate: e.target.value })} /></div>
              <div className="space-y-1"><Label>Frequency</Label>
                <Select value={form.frequency || "one_time"} onValueChange={v => setForm({ ...form, frequency: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="one_time">One Time</SelectItem>
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="quarterly">Quarterly</SelectItem>
                    <SelectItem value="event_triggered">Event Triggered</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label>Status</Label>
                <Select value={form.status || "pending"} onValueChange={v => setForm({ ...form, status: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="submitted">Submitted</SelectItem>
                    <SelectItem value="accepted">Accepted</SelectItem>
                    <SelectItem value="overdue">Overdue</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1"><Label>Type</Label>
                <Select value={form.deliverableType || "report"} onValueChange={v => setForm({ ...form, deliverableType: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="report">Report</SelectItem>
                    <SelectItem value="data">Data</SelectItem>
                    <SelectItem value="software">Software</SelectItem>
                    <SelectItem value="inspection">Inspection</SelectItem>
                    <SelectItem value="material">Material</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1"><Label>Notes</Label><Textarea value={form.notes || ""} onChange={e => setForm({ ...form, notes: e.target.value })} rows={2} /></div>
            <div className="flex gap-2 justify-end"><Button variant="ghost" onClick={() => setDialogOpen(false)}>Cancel</Button><Button onClick={handleSubmit} disabled={create.isPending || update.isPending}>{editing ? "Save" : "Add"}</Button></div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ========== FINANCIALS TAB ==========
function FinancialsTab({ contractId, budget, invoices, loading }: { contractId: number; budget?: Budget; invoices: Invoice[]; loading: boolean }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [invoiceDialog, setInvoiceDialog] = useState(false);
  const [budgetDialog, setBudgetDialog] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);
  const [invoiceForm, setInvoiceForm] = useState<Partial<Invoice>>({ invoiceNumber: "", amount: undefined, clins: [], paymentMethod: "WAWF", status: "submitted", retainageAmount: undefined, notes: "" });
  const [budgetForm, setBudgetForm] = useState<Partial<Budget>>({ totalBudget: undefined, laborBudget: undefined, materialBudget: undefined, overheadBudget: undefined, feeBudget: undefined });

  const createInvoice = useMutation({
    mutationFn: (data: Partial<Invoice>) => apiRequest("POST", `/api/awarded-contracts/${contractId}/invoices`, data).then(r => r.json()),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: [`/api/awarded-contracts/${contractId}/invoices`] }); toast({ title: "Invoice added" }); setInvoiceDialog(false); setInvoiceForm({ invoiceNumber: "", amount: undefined, clins: [], paymentMethod: "WAWF", status: "submitted", retainageAmount: undefined, notes: "" }); },
    onError: () => toast({ title: "Failed", variant: "destructive" }),
  });
  const updateInvoice = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<Invoice> }) => apiRequest("PATCH", `/api/invoices/${id}`, data).then(r => r.json()),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: [`/api/awarded-contracts/${contractId}/invoices`] }); toast({ title: "Invoice updated" }); setInvoiceDialog(false); setEditingInvoice(null); },
    onError: () => toast({ title: "Failed", variant: "destructive" }),
  });
  const delInvoice = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/invoices/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: [`/api/awarded-contracts/${contractId}/invoices`] }); toast({ title: "Invoice removed" }); },
    onError: () => toast({ title: "Failed", variant: "destructive" }),
  });
  const setBudget = useMutation({
    mutationFn: (data: Partial<Budget>) => apiRequest("POST", `/api/awarded-contracts/${contractId}/budget`, data).then(r => r.json()),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: [`/api/awarded-contracts/${contractId}/budget`] }); toast({ title: "Budget set" }); setBudgetDialog(false); },
    onError: () => toast({ title: "Failed", variant: "destructive" }),
  });
  const updateBudget = useMutation({
    mutationFn: (data: Partial<Budget>) => apiRequest("PATCH", `/api/awarded-contracts/${contractId}/budget`, data).then(r => r.json()),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: [`/api/awarded-contracts/${contractId}/budget`] }); toast({ title: "Budget updated" }); setBudgetDialog(false); },
    onError: () => toast({ title: "Failed", variant: "destructive" }),
  });

  function openEditInvoice(i: Invoice) {
    setEditingInvoice(i);
    setInvoiceForm({ ...i, amount: i.amount, retainageAmount: i.retainageAmount || undefined });
    setInvoiceDialog(true);
  }
  function handleInvoiceSubmit() {
    if (!invoiceForm.invoiceNumber || !invoiceForm.amount) { toast({ title: "Number and amount required", variant: "destructive" }); return; }
    const payload = { ...invoiceForm, amount: Number(invoiceForm.amount), retainageAmount: invoiceForm.retainageAmount ? Number(invoiceForm.retainageAmount) : null };
    if (editingInvoice) updateInvoice.mutate({ id: editingInvoice.id, data: payload });
    else createInvoice.mutate(payload);
  }
  function handleBudgetSubmit() {
    const payload = {
      totalBudget: Number(budgetForm.totalBudget || 0),
      laborBudget: budgetForm.laborBudget ? Number(budgetForm.laborBudget) : null,
      materialBudget: budgetForm.materialBudget ? Number(budgetForm.materialBudget) : null,
      overheadBudget: budgetForm.overheadBudget ? Number(budgetForm.overheadBudget) : null,
      feeBudget: budgetForm.feeBudget ? Number(budgetForm.feeBudget) : null,
    };
    if (budget) updateBudget.mutate(payload);
    else setBudget.mutate(payload);
  }

  const totalInvoiced = invoices.reduce((sum, i) => sum + i.amount, 0);
  const totalPaid = invoices.filter(i => i.status === "paid").reduce((sum, i) => sum + i.amount, 0);
  const totalPending = totalInvoiced - totalPaid;
  const totalRetainage = invoices.reduce((sum, i) => sum + (i.retainageAmount || 0), 0);

  if (loading) return <div className="h-64 bg-muted rounded animate-pulse" />;

  return (
    <div className="space-y-4">
      {/* Budget Card */}
      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-sm font-medium flex items-center gap-2"><BarChart3 className="w-4 h-4" />Budget Overview</CardTitle></CardHeader>
        <CardContent>
          {budget ? (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <div><p className="text-sm text-muted-foreground">Total Budget</p><p className="text-2xl font-bold">{formatCurrency(budget.totalBudget)}</p></div>
                <div><p className="text-sm text-muted-foreground">Spent to Date</p><p className="text-2xl font-bold">{formatCurrency(budget.spentToDate)}</p></div>
                <div><p className="text-sm text-muted-foreground">Remaining</p><p className="text-2xl font-bold">{formatCurrency(budget.totalBudget - budget.spentToDate)}</p></div>
              </div>
              <Progress value={budget.totalBudget > 0 ? (budget.spentToDate / budget.totalBudget) * 100 : 0} className="h-2" />
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-sm">
                {budget.laborBudget !== null && <div className="p-2 bg-muted rounded"><p className="text-xs text-muted-foreground">Labor</p><p className="font-medium">{formatCurrency(budget.laborSpent)} / {formatCurrency(budget.laborBudget)}</p></div>}
                {budget.materialBudget !== null && <div className="p-2 bg-muted rounded"><p className="text-xs text-muted-foreground">Material</p><p className="font-medium">{formatCurrency(budget.materialSpent)} / {formatCurrency(budget.materialBudget)}</p></div>}
                {budget.overheadBudget !== null && <div className="p-2 bg-muted rounded"><p className="text-xs text-muted-foreground">Overhead</p><p className="font-medium">{formatCurrency(budget.overheadSpent)} / {formatCurrency(budget.overheadBudget)}</p></div>}
                {budget.feeBudget !== null && <div className="p-2 bg-muted rounded"><p className="text-xs text-muted-foreground">Fee</p><p className="font-medium">{formatCurrency(budget.feeSpent)} / {formatCurrency(budget.feeBudget)}</p></div>}
              </div>
              <Button variant="outline" size="sm" onClick={() => { setBudgetForm({ totalBudget: budget.totalBudget, laborBudget: budget.laborBudget, materialBudget: budget.materialBudget, overheadBudget: budget.overheadBudget, feeBudget: budget.feeBudget }); setBudgetDialog(true); }}>Update Budget</Button>
            </div>
          ) : (
            <div className="text-center py-4">
              <p className="text-muted-foreground mb-2">No budget set for this contract.</p>
              <Button size="sm" onClick={() => setBudgetDialog(true)}>Set Budget</Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Invoice Summary */}
      <div className="grid grid-cols-3 gap-4">
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Total Invoiced</p><p className="text-xl font-bold">{formatCurrency(totalInvoiced)}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Paid</p><p className="text-xl font-bold text-green-600">{formatCurrency(totalPaid)}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Pending</p><p className="text-xl font-bold text-yellow-600">{formatCurrency(totalPending)}</p></CardContent></Card>
      </div>
      {totalRetainage > 0 && <p className="text-sm text-muted-foreground">Total retainage held: {formatCurrency(totalRetainage)}</p>}

      {/* Invoice List */}
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold">Invoices</h2>
        <Button size="sm" onClick={() => { setEditingInvoice(null); setInvoiceForm({ invoiceNumber: "", amount: undefined, clins: [], paymentMethod: "WAWF", status: "submitted", retainageAmount: undefined, notes: "" }); setInvoiceDialog(true); }}><Plus className="w-4 h-4 mr-1" />Add Invoice</Button>
      </div>
      <div className="space-y-3">
        {invoices.map(i => (
          <Card key={i.id}>
            <CardContent className="p-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold">{i.invoiceNumber}</h3>
                    <Badge className={statusColor(i.status)}>{i.status}</Badge>
                    {i.paymentMethod && <Badge variant="outline">{i.paymentMethod}</Badge>}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                    <span className="font-medium text-foreground">{formatCurrency(i.amount)}</span>
                    {i.retainageAmount && <span>Retainage: {formatCurrency(i.retainageAmount)}</span>}
                    <span>Submitted: {formatDate(i.submittedDate)}</span>
                    {i.paidDate && <span className="text-green-600">Paid: {formatDate(i.paidDate)}</span>}
                    {i.clins && i.clins.length > 0 && <span>CLINs: {i.clins.join(", ")}</span>}
                  </div>
                  {i.notes && <p className="text-sm text-muted-foreground mt-1">{i.notes}</p>}
                </div>
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="sm" onClick={() => openEditInvoice(i)}><Pencil className="w-4 h-4" /></Button>
                  <Button variant="ghost" size="sm" className="text-destructive" onClick={() => delInvoice.mutate(i.id)}><Trash2 className="w-4 h-4" /></Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
        {invoices.length === 0 && <Card className="border-dashed"><CardContent className="p-8 text-center"><Receipt className="w-10 h-10 mx-auto mb-3 text-muted-foreground" /><p className="text-muted-foreground">No invoices yet. Track your government payments here.</p></CardContent></Card>}
      </div>

      {/* Invoice Dialog */}
      <Dialog open={invoiceDialog} onOpenChange={setInvoiceDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editingInvoice ? "Edit Invoice" : "Add Invoice"}</DialogTitle></DialogHeader>
          <div className="space-y-3 mt-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label>Invoice Number *</Label><Input value={invoiceForm.invoiceNumber || ""} onChange={e => setInvoiceForm({ ...invoiceForm, invoiceNumber: e.target.value })} placeholder="INV-001" /></div>
              <div className="space-y-1"><Label>Amount ($) *</Label><Input type="number" value={invoiceForm.amount || ""} onChange={e => setInvoiceForm({ ...invoiceForm, amount: e.target.value ? Number(e.target.value) : undefined })} placeholder="0" /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label>Status</Label>
                <Select value={invoiceForm.status || "submitted"} onValueChange={v => setInvoiceForm({ ...invoiceForm, status: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="submitted">Submitted</SelectItem>
                    <SelectItem value="approved">Approved</SelectItem>
                    <SelectItem value="paid">Paid</SelectItem>
                    <SelectItem value="rejected">Rejected</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1"><Label>Payment Method</Label>
                <Select value={invoiceForm.paymentMethod || "WAWF"} onValueChange={v => setInvoiceForm({ ...invoiceForm, paymentMethod: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="WAWF">WAWF</SelectItem>
                    <SelectItem value="IPP">IPP</SelectItem>
                    <SelectItem value="direct">Direct</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1"><Label>Retainage Amount ($)</Label><Input type="number" value={invoiceForm.retainageAmount || ""} onChange={e => setInvoiceForm({ ...invoiceForm, retainageAmount: e.target.value ? Number(e.target.value) : undefined })} placeholder="0" /></div>
            <div className="space-y-1"><Label>Notes</Label><Textarea value={invoiceForm.notes || ""} onChange={e => setInvoiceForm({ ...invoiceForm, notes: e.target.value })} rows={2} /></div>
            <div className="flex gap-2 justify-end"><Button variant="ghost" onClick={() => setInvoiceDialog(false)}>Cancel</Button><Button onClick={handleInvoiceSubmit} disabled={createInvoice.isPending || updateInvoice.isPending}>{editingInvoice ? "Save" : "Add"}</Button></div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Budget Dialog */}
      <Dialog open={budgetDialog} onOpenChange={setBudgetDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{budget ? "Update Budget" : "Set Budget"}</DialogTitle></DialogHeader>
          <div className="space-y-3 mt-2">
            <div className="space-y-1"><Label>Total Budget ($) *</Label><Input type="number" value={budgetForm.totalBudget || ""} onChange={e => setBudgetForm({ ...budgetForm, totalBudget: e.target.value ? Number(e.target.value) : undefined })} placeholder="0" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label>Labor Budget ($)</Label><Input type="number" value={budgetForm.laborBudget || ""} onChange={e => setBudgetForm({ ...budgetForm, laborBudget: e.target.value ? Number(e.target.value) : undefined })} placeholder="0" /></div>
              <div className="space-y-1"><Label>Material Budget ($)</Label><Input type="number" value={budgetForm.materialBudget || ""} onChange={e => setBudgetForm({ ...budgetForm, materialBudget: e.target.value ? Number(e.target.value) : undefined })} placeholder="0" /></div>
              <div className="space-y-1"><Label>Overhead Budget ($)</Label><Input type="number" value={budgetForm.overheadBudget || ""} onChange={e => setBudgetForm({ ...budgetForm, overheadBudget: e.target.value ? Number(e.target.value) : undefined })} placeholder="0" /></div>
              <div className="space-y-1"><Label>Fee Budget ($)</Label><Input type="number" value={budgetForm.feeBudget || ""} onChange={e => setBudgetForm({ ...budgetForm, feeBudget: e.target.value ? Number(e.target.value) : undefined })} placeholder="0" /></div>
            </div>
            <div className="flex gap-2 justify-end"><Button variant="ghost" onClick={() => setBudgetDialog(false)}>Cancel</Button><Button onClick={handleBudgetSubmit} disabled={setBudget.isPending || updateBudget.isPending}>{budget ? "Update" : "Set"}</Button></div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ========== COMPLIANCE TAB ==========
function ComplianceTab({ contractId, items, loading }: { contractId: number; items: ComplianceItem[]; loading: boolean }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ComplianceItem | null>(null);
  const [form, setForm] = useState<Partial<ComplianceItem>>({ itemType: "small_business_report", title: "", description: "", dueDate: "", frequency: "one_time", status: "pending", notes: "" });

  const create = useMutation({
    mutationFn: (data: Partial<ComplianceItem>) => apiRequest("POST", `/api/awarded-contracts/${contractId}/compliance`, data).then(r => r.json()),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: [`/api/awarded-contracts/${contractId}/compliance`] }); toast({ title: "Compliance item added" }); setDialogOpen(false); setForm({ itemType: "small_business_report", title: "", description: "", dueDate: "", frequency: "one_time", status: "pending", notes: "" }); },
    onError: () => toast({ title: "Failed", variant: "destructive" }),
  });
  const update = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<ComplianceItem> }) => apiRequest("PATCH", `/api/compliance/${id}`, data).then(r => r.json()),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: [`/api/awarded-contracts/${contractId}/compliance`] }); toast({ title: "Compliance item updated" }); setDialogOpen(false); setEditing(null); },
    onError: () => toast({ title: "Failed", variant: "destructive" }),
  });
  const del = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/compliance/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: [`/api/awarded-contracts/${contractId}/compliance`] }); toast({ title: "Compliance item removed" }); },
    onError: () => toast({ title: "Failed", variant: "destructive" }),
  });

  function openEdit(item: ComplianceItem) {
    setEditing(item);
    setForm({ ...item, dueDate: item.dueDate ? item.dueDate.split("T")[0] : "" });
    setDialogOpen(true);
  }
  function handleSubmit() {
    if (!form.title) { toast({ title: "Title is required", variant: "destructive" }); return; }
    const payload = { ...form, dueDate: form.dueDate ? new Date(form.dueDate).toISOString() : null };
    if (editing) update.mutate({ id: editing.id, data: payload });
    else create.mutate(payload);
  }

  if (loading) return <div className="h-64 bg-muted rounded animate-pulse" />;

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold">Compliance & Reporting</h2>
        <Button size="sm" onClick={() => { setEditing(null); setForm({ itemType: "small_business_report", title: "", description: "", dueDate: "", frequency: "one_time", status: "pending", notes: "" }); setDialogOpen(true); }}><Plus className="w-4 h-4 mr-1" />Add Item</Button>
      </div>
      <div className="space-y-3">
        {items.map(c => {
          const overdue = c.dueDate && daysUntil(c.dueDate)! < 0 && c.status !== "completed";
          return (
            <Card key={c.id} className={overdue ? "border-red-300" : ""}>
              <CardContent className="p-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant="outline" className="text-xs capitalize">{c.itemType.replace(/_/g, " ")}</Badge>
                      <h3 className="font-semibold">{c.title}</h3>
                      <Badge className={statusColor(c.status)}>{c.status}</Badge>
                      {overdue && <Badge variant="destructive" className="gap-1"><AlertTriangle className="w-3 h-3" />Overdue</Badge>}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                      {c.frequency && <span className="capitalize">{c.frequency.replace(/_/g, " ")}</span>}
                      {c.dueDate && <span className={overdue ? "text-red-600 font-medium" : ""}>Due: {formatDate(c.dueDate)}</span>}
                      {c.completedAt && <span className="text-green-600">Completed: {formatDate(c.completedAt)}</span>}
                    </div>
                    {c.description && <p className="text-sm text-muted-foreground mt-1">{c.description}</p>}
                  </div>
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="sm" onClick={() => openEdit(c)}><Pencil className="w-4 h-4" /></Button>
                    <Button variant="ghost" size="sm" className="text-destructive" onClick={() => del.mutate(c.id)}><Trash2 className="w-4 h-4" /></Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
        {items.length === 0 && <Card className="border-dashed"><CardContent className="p-8 text-center"><Shield className="w-10 h-10 mx-auto mb-3 text-muted-foreground" /><p className="text-muted-foreground">No compliance items. Add small business reports, CPARS, FISMA audits, etc.</p></CardContent></Card>}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editing ? "Edit" : "Add"} Compliance Item</DialogTitle></DialogHeader>
          <div className="space-y-3 mt-2">
            <div className="space-y-1"><Label>Type</Label>
              <Select value={form.itemType || "small_business_report"} onValueChange={v => setForm({ ...form, itemType: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="small_business_report">Small Business Report</SelectItem>
                  <SelectItem value="cpars">CPARS</SelectItem>
                  <SelectItem value="fisma">FISMA</SelectItem>
                  <SelectItem value="fedramp">FedRAMP</SelectItem>
                  <SelectItem value="sam_update">SAM Update</SelectItem>
                  <SelectItem value="safety">Safety</SelectItem>
                  <SelectItem value="eeo">EEO</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1"><Label>Title *</Label><Input value={form.title || ""} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Item title" /></div>
            <div className="space-y-1"><Label>Description</Label><Textarea value={form.description || ""} onChange={e => setForm({ ...form, description: e.target.value })} rows={2} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label>Due Date</Label><Input type="date" value={form.dueDate || ""} onChange={e => setForm({ ...form, dueDate: e.target.value })} /></div>
              <div className="space-y-1"><Label>Frequency</Label>
                <Select value={form.frequency || "one_time"} onValueChange={v => setForm({ ...form, frequency: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="one_time">One Time</SelectItem>
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="quarterly">Quarterly</SelectItem>
                    <SelectItem value="annual">Annual</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1"><Label>Status</Label>
              <Select value={form.status || "pending"} onValueChange={v => setForm({ ...form, status: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="submitted">Submitted</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1"><Label>Notes</Label><Textarea value={form.notes || ""} onChange={e => setForm({ ...form, notes: e.target.value })} rows={2} /></div>
            <div className="flex gap-2 justify-end"><Button variant="ghost" onClick={() => setDialogOpen(false)}>Cancel</Button><Button onClick={handleSubmit} disabled={create.isPending || update.isPending}>{editing ? "Save" : "Add"}</Button></div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ========== TEAM TAB ==========
function TeamTab({ contractId, members, loading }: { contractId: number; members: TeamMember[]; loading: boolean }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<TeamMember | null>(null);
  const [form, setForm] = useState<Partial<TeamMember>>({ name: "", role: "PM", email: "", phone: "", clearanceLevel: "None", laborCategory: "", hourlyRate: undefined, isActive: true, notes: "" });

  const create = useMutation({
    mutationFn: (data: Partial<TeamMember>) => apiRequest("POST", `/api/awarded-contracts/${contractId}/team`, data).then(r => r.json()),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: [`/api/awarded-contracts/${contractId}/team`] }); toast({ title: "Team member added" }); setDialogOpen(false); setForm({ name: "", role: "PM", email: "", phone: "", clearanceLevel: "None", laborCategory: "", hourlyRate: undefined, isActive: true, notes: "" }); },
    onError: () => toast({ title: "Failed", variant: "destructive" }),
  });
  const update = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<TeamMember> }) => apiRequest("PATCH", `/api/team/${id}`, data).then(r => r.json()),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: [`/api/awarded-contracts/${contractId}/team`] }); toast({ title: "Team member updated" }); setDialogOpen(false); setEditing(null); },
    onError: () => toast({ title: "Failed", variant: "destructive" }),
  });
  const del = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/team/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: [`/api/awarded-contracts/${contractId}/team`] }); toast({ title: "Team member removed" }); },
    onError: () => toast({ title: "Failed", variant: "destructive" }),
  });

  function openEdit(m: TeamMember) {
    setEditing(m);
    setForm({ ...m, hourlyRate: m.hourlyRate || undefined });
    setDialogOpen(true);
  }
  function handleSubmit() {
    if (!form.name) { toast({ title: "Name is required", variant: "destructive" }); return; }
    const payload = { ...form, hourlyRate: form.hourlyRate ? Number(form.hourlyRate) : null };
    if (editing) update.mutate({ id: editing.id, data: payload });
    else create.mutate(payload);
  }

  if (loading) return <div className="h-64 bg-muted rounded animate-pulse" />;

  const active = members.filter(m => m.isActive);
  const inactive = members.filter(m => !m.isActive);

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold">Contract Team</h2>
        <Button size="sm" onClick={() => { setEditing(null); setForm({ name: "", role: "PM", email: "", phone: "", clearanceLevel: "None", laborCategory: "", hourlyRate: undefined, isActive: true, notes: "" }); setDialogOpen(true); }}><Plus className="w-4 h-4 mr-1" />Add Member</Button>
      </div>
      <div className="space-y-3">
        {active.map(m => (
          <Card key={m.id}>
            <CardContent className="p-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold">{m.name}</h3>
                    <Badge variant="outline">{m.role}</Badge>
                    {m.clearanceLevel && m.clearanceLevel !== "None" && <Badge variant="secondary">{m.clearanceLevel}</Badge>}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                    {m.laborCategory && <span>{m.laborCategory}</span>}
                    {m.hourlyRate && <span className="font-medium">${m.hourlyRate}/hr</span>}
                    {m.email && <span>{m.email}</span>}
                    {m.phone && <span>{m.phone}</span>}
                  </div>
                  {m.notes && <p className="text-sm text-muted-foreground mt-1">{m.notes}</p>}
                </div>
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="sm" onClick={() => openEdit(m)}><Pencil className="w-4 h-4" /></Button>
                  <Button variant="ghost" size="sm" className="text-destructive" onClick={() => del.mutate(m.id)}><Trash2 className="w-4 h-4" /></Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
        {inactive.length > 0 && (
          <>
            <p className="text-sm font-medium text-muted-foreground mt-4">Inactive</p>
            {inactive.map(m => (
              <Card key={m.id} className="opacity-60">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold">{m.name}</h3>
                      <Badge variant="outline">{m.role}</Badge>
                      <Badge variant="secondary">Inactive</Badge>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => openEdit(m)}><Pencil className="w-4 h-4" /></Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </>
        )}
        {members.length === 0 && <Card className="border-dashed"><CardContent className="p-8 text-center"><Users className="w-10 h-10 mx-auto mb-3 text-muted-foreground" /><p className="text-muted-foreground">No team members added. Track your PM, COR, technical leads, and key personnel.</p></CardContent></Card>}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editing ? "Edit" : "Add"} Team Member</DialogTitle></DialogHeader>
          <div className="space-y-3 mt-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label>Name *</Label><Input value={form.name || ""} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Full name" /></div>
              <div className="space-y-1"><Label>Role</Label>
                <Select value={form.role || "PM"} onValueChange={v => setForm({ ...form, role: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PM">Program Manager</SelectItem>
                    <SelectItem value="COR">Contracting Officer Rep</SelectItem>
                    <SelectItem value="technical_lead">Technical Lead</SelectItem>
                    <SelectItem value="subcontractor">Subcontractor</SelectItem>
                    <SelectItem value="key_personnel">Key Personnel</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label>Email</Label><Input type="email" value={form.email || ""} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="email@example.com" /></div>
              <div className="space-y-1"><Label>Phone</Label><Input value={form.phone || ""} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="(555) 123-4567" /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label>Clearance</Label>
                <Select value={form.clearanceLevel || "None"} onValueChange={v => setForm({ ...form, clearanceLevel: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="None">None</SelectItem>
                    <SelectItem value="Secret">Secret</SelectItem>
                    <SelectItem value="Top Secret">Top Secret</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1"><Label>Hourly Rate ($)</Label><Input type="number" value={form.hourlyRate || ""} onChange={e => setForm({ ...form, hourlyRate: e.target.value ? Number(e.target.value) : undefined })} placeholder="0" /></div>
            </div>
            <div className="space-y-1"><Label>Labor Category</Label><Input value={form.laborCategory || ""} onChange={e => setForm({ ...form, laborCategory: e.target.value })} placeholder="e.g., Senior Software Engineer" /></div>
            <div className="space-y-1"><Label>Notes</Label><Textarea value={form.notes || ""} onChange={e => setForm({ ...form, notes: e.target.value })} rows={2} /></div>
            <div className="flex gap-2 justify-end"><Button variant="ghost" onClick={() => setDialogOpen(false)}>Cancel</Button><Button onClick={handleSubmit} disabled={create.isPending || update.isPending}>{editing ? "Save" : "Add"}</Button></div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ========== MODIFICATIONS TAB ==========
function ModificationsTab({ contractId, mods, loading }: { contractId: number; mods: Modification[]; loading: boolean }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Modification | null>(null);
  const [form, setForm] = useState<Partial<Modification>>({ modNumber: "", modType: "ceiling_increase", description: "", valueChange: undefined, effectiveDate: "", status: "pending", notes: "" });

  const create = useMutation({
    mutationFn: (data: Partial<Modification>) => apiRequest("POST", `/api/awarded-contracts/${contractId}/modifications`, data).then(r => r.json()),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: [`/api/awarded-contracts/${contractId}/modifications`] }); toast({ title: "Modification added" }); setDialogOpen(false); setForm({ modNumber: "", modType: "ceiling_increase", description: "", valueChange: undefined, effectiveDate: "", status: "pending", notes: "" }); },
    onError: () => toast({ title: "Failed", variant: "destructive" }),
  });
  const update = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<Modification> }) => apiRequest("PATCH", `/api/modifications/${id}`, data).then(r => r.json()),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: [`/api/awarded-contracts/${contractId}/modifications`] }); toast({ title: "Modification updated" }); setDialogOpen(false); setEditing(null); },
    onError: () => toast({ title: "Failed", variant: "destructive" }),
  });
  const del = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/modifications/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: [`/api/awarded-contracts/${contractId}/modifications`] }); toast({ title: "Modification removed" }); },
    onError: () => toast({ title: "Failed", variant: "destructive" }),
  });

  function openEdit(m: Modification) {
    setEditing(m);
    setForm({ ...m, effectiveDate: m.effectiveDate ? m.effectiveDate.split("T")[0] : "", valueChange: m.valueChange || undefined });
    setDialogOpen(true);
  }
  function handleSubmit() {
    if (!form.modNumber || !form.description) { toast({ title: "Mod number and description required", variant: "destructive" }); return; }
    const payload = { ...form, valueChange: form.valueChange ? Number(form.valueChange) : 0, effectiveDate: form.effectiveDate ? new Date(form.effectiveDate).toISOString() : null };
    if (editing) update.mutate({ id: editing.id, data: payload });
    else create.mutate(payload);
  }

  const totalModValue = mods.reduce((sum, m) => sum + m.valueChange, 0);

  if (loading) return <div className="h-64 bg-muted rounded animate-pulse" />;

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-lg font-semibold">Contract Modifications</h2>
          <p className="text-sm text-muted-foreground">Net value change: <span className={totalModValue > 0 ? "text-green-600" : totalModValue < 0 ? "text-red-600" : ""}>{formatCurrency(totalModValue)}</span></p>
        </div>
        <Button size="sm" onClick={() => { setEditing(null); setForm({ modNumber: "", modType: "ceiling_increase", description: "", valueChange: undefined, effectiveDate: "", status: "pending", notes: "" }); setDialogOpen(true); }}><Plus className="w-4 h-4 mr-1" />Add Mod</Button>
      </div>
      <div className="space-y-3">
        {mods.map(m => (
          <Card key={m.id}>
            <CardContent className="p-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold">{m.modNumber}</h3>
                    <Badge variant="outline" className="text-xs capitalize">{m.modType.replace(/_/g, " ")}</Badge>
                    <Badge className={statusColor(m.status)}>{m.status}</Badge>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                    <span className={m.valueChange > 0 ? "text-green-600 font-medium" : m.valueChange < 0 ? "text-red-600 font-medium" : ""}>{m.valueChange !== 0 ? formatCurrency(m.valueChange) : "No value change"}</span>
                    {m.effectiveDate && <span>Effective: {formatDate(m.effectiveDate)}</span>}
                    {m.approvedDate && <span>Approved: {formatDate(m.approvedDate)}</span>}
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">{m.description}</p>
                </div>
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="sm" onClick={() => openEdit(m)}><Pencil className="w-4 h-4" /></Button>
                  <Button variant="ghost" size="sm" className="text-destructive" onClick={() => del.mutate(m.id)}><Trash2 className="w-4 h-4" /></Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
        {mods.length === 0 && <Card className="border-dashed"><CardContent className="p-8 text-center"><FilePen className="w-10 h-10 mx-auto mb-3 text-muted-foreground" /><p className="text-muted-foreground">No modifications. Track options, ceiling increases, and scope changes.</p></CardContent></Card>}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editing ? "Edit" : "Add"} Modification</DialogTitle></DialogHeader>
          <div className="space-y-3 mt-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label>Mod Number *</Label><Input value={form.modNumber || ""} onChange={e => setForm({ ...form, modNumber: e.target.value })} placeholder="e.g., P00001" /></div>
              <div className="space-y-1"><Label>Type</Label>
                <Select value={form.modType || "ceiling_increase"} onValueChange={v => setForm({ ...form, modType: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="option_exercise">Option Exercise</SelectItem>
                    <SelectItem value="ceiling_increase">Ceiling Increase</SelectItem>
                    <SelectItem value="scope_change">Scope Change</SelectItem>
                    <SelectItem value="schedule_change">Schedule Change</SelectItem>
                    <SelectItem value="termination">Termination</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1"><Label>Description *</Label><Textarea value={form.description || ""} onChange={e => setForm({ ...form, description: e.target.value })} rows={2} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label>Value Change ($)</Label><Input type="number" value={form.valueChange || ""} onChange={e => setForm({ ...form, valueChange: e.target.value ? Number(e.target.value) : undefined })} placeholder="0" /></div>
              <div className="space-y-1"><Label>Effective Date</Label><Input type="date" value={form.effectiveDate || ""} onChange={e => setForm({ ...form, effectiveDate: e.target.value })} /></div>
            </div>
            <div className="space-y-1"><Label>Status</Label>
              <Select value={form.status || "pending"} onValueChange={v => setForm({ ...form, status: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
                  <SelectItem value="executed">Executed</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1"><Label>Notes</Label><Textarea value={form.notes || ""} onChange={e => setForm({ ...form, notes: e.target.value })} rows={2} /></div>
            <div className="flex gap-2 justify-end"><Button variant="ghost" onClick={() => setDialogOpen(false)}>Cancel</Button><Button onClick={handleSubmit} disabled={create.isPending || update.isPending}>{editing ? "Save" : "Add"}</Button></div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
