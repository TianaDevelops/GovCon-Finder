import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Save, Building2, Briefcase, Target, MapPin, X, Plus } from "lucide-react";
import { motion } from "framer-motion";
import type { BusinessProfile, Opportunity } from "@shared/schema";
import { OpportunityCard } from "@/components/OpportunityCard";

const CERTIFICATION_OPTIONS = [
  { value: "8(a)", label: "8(a) Business Development" },
  { value: "SDVOSB", label: "Service-Disabled Veteran-Owned" },
  { value: "HUBZone", label: "HUBZone" },
  { value: "WOSB", label: "Women-Owned Small Business" },
  { value: "EDWOSB", label: "Economically Disadvantaged WOSB" },
  { value: "Small Business", label: "Small Business" },
];

export default function Profile() {
  const { toast } = useToast();
  
  const { data: profile, isLoading } = useQuery<BusinessProfile | null>({
    queryKey: ['/api/profile'],
  });

  const { data: matches, isLoading: matchesLoading } = useQuery<Opportunity[]>({
    queryKey: ['/api/profile/matches'],
    enabled: !!profile,
  });

  const [formData, setFormData] = useState<Partial<BusinessProfile>>({});
  const [newNaics, setNewNaics] = useState("");
  const [newService, setNewService] = useState("");
  const [newAgency, setNewAgency] = useState("");

  const saveMutation = useMutation({
    mutationFn: async (data: Partial<BusinessProfile>) => {
      const res = await apiRequest('POST', '/api/profile', data);
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Profile saved", description: "Your business profile has been updated." });
      queryClient.invalidateQueries({ queryKey: ['/api/profile'] });
      queryClient.invalidateQueries({ queryKey: ['/api/profile/matches'] });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to save profile.", variant: "destructive" });
    },
  });

  const currentData = { ...profile, ...formData };
  const naicsCodes = currentData.naicsCodes || [];
  const certifications = currentData.certifications || [];
  const services = currentData.services || [];
  const preferredAgencies = currentData.preferredAgencies || [];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveMutation.mutate({
      ...currentData,
      naicsCodes,
      certifications,
      services,
      preferredAgencies,
    });
  };

  const addNaics = () => {
    if (newNaics && !naicsCodes.includes(newNaics)) {
      setFormData({ ...formData, naicsCodes: [...naicsCodes, newNaics] });
      setNewNaics("");
    }
  };

  const removeNaics = (code: string) => {
    setFormData({ ...formData, naicsCodes: naicsCodes.filter(c => c !== code) });
  };

  const toggleCertification = (cert: string) => {
    if (certifications.includes(cert)) {
      setFormData({ ...formData, certifications: certifications.filter(c => c !== cert) });
    } else {
      setFormData({ ...formData, certifications: [...certifications, cert] });
    }
  };

  const addService = () => {
    if (newService && !services.includes(newService)) {
      setFormData({ ...formData, services: [...services, newService] });
      setNewService("");
    }
  };

  const removeService = (service: string) => {
    setFormData({ ...formData, services: services.filter(s => s !== service) });
  };

  const addAgency = () => {
    if (newAgency && !preferredAgencies.includes(newAgency)) {
      setFormData({ ...formData, preferredAgencies: [...preferredAgencies, newAgency] });
      setNewAgency("");
    }
  };

  const removeAgency = (agency: string) => {
    setFormData({ ...formData, preferredAgencies: preferredAgencies.filter(a => a !== agency) });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-8">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center space-y-2"
      >
        <h1 className="text-3xl font-bold font-serif text-primary flex items-center justify-center gap-3">
          <Building2 className="w-8 h-8 text-accent" />
          Business Profile
        </h1>
        <p className="text-muted-foreground max-w-xl mx-auto">
          Tell us about your business to get personalized contract matches based on your NAICS codes, certifications, and services.
        </p>
      </motion.div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="w-5 h-5" />
              Business Information
            </CardTitle>
            <CardDescription>Basic information about your company</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium">Business Name</label>
              <Input
                placeholder="Your company name"
                value={currentData.businessName || ""}
                onChange={(e) => setFormData({ ...formData, businessName: e.target.value })}
                data-testid="input-business-name"
              />
            </div>
            <div>
              <label className="text-sm font-medium">Description</label>
              <Textarea
                placeholder="Brief description of your business and what you do..."
                value={currentData.description || ""}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={3}
                data-testid="input-description"
              />
            </div>
            <div>
              <label className="text-sm font-medium">Capabilities Statement</label>
              <Textarea
                placeholder="Detailed capabilities, past performance, differentiators..."
                value={currentData.capabilities || ""}
                onChange={(e) => setFormData({ ...formData, capabilities: e.target.value })}
                rows={4}
                data-testid="input-capabilities"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="w-5 h-5" />
              NAICS Codes
            </CardTitle>
            <CardDescription>Industry classification codes for your services</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Input
                placeholder="Enter NAICS code (e.g., 541512)"
                value={newNaics}
                onChange={(e) => setNewNaics(e.target.value)}
                data-testid="input-naics"
              />
              <Button type="button" variant="outline" onClick={addNaics} data-testid="button-add-naics">
                <Plus className="w-4 h-4" />
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {naicsCodes.map((code) => (
                <Badge key={code} variant="secondary" className="px-3 py-1">
                  {code}
                  <button type="button" onClick={() => removeNaics(code)} className="ml-2">
                    <X className="w-3 h-3" />
                  </button>
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Briefcase className="w-5 h-5" />
              Certifications
            </CardTitle>
            <CardDescription>Select your small business certifications for set-aside matching</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {CERTIFICATION_OPTIONS.map((cert) => (
                <Badge
                  key={cert.value}
                  variant={certifications.includes(cert.value) ? "default" : "outline"}
                  className="cursor-pointer px-3 py-1.5"
                  onClick={() => toggleCertification(cert.value)}
                  data-testid={`cert-${cert.value}`}
                >
                  {cert.label}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Service Keywords</CardTitle>
            <CardDescription>Keywords that describe your services (used to match contract titles and descriptions)</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Input
                placeholder="e.g., cybersecurity, IT support, construction"
                value={newService}
                onChange={(e) => setNewService(e.target.value)}
                data-testid="input-service"
              />
              <Button type="button" variant="outline" onClick={addService} data-testid="button-add-service">
                <Plus className="w-4 h-4" />
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {services.map((service) => (
                <Badge key={service} variant="secondary" className="px-3 py-1">
                  {service}
                  <button type="button" onClick={() => removeService(service)} className="ml-2">
                    <X className="w-3 h-3" />
                  </button>
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="w-5 h-5" />
              Preferred Agencies
            </CardTitle>
            <CardDescription>Government agencies you want to work with</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Input
                placeholder="e.g., DEPT OF DEFENSE, VETERANS AFFAIRS"
                value={newAgency}
                onChange={(e) => setNewAgency(e.target.value)}
                data-testid="input-agency"
              />
              <Button type="button" variant="outline" onClick={addAgency} data-testid="button-add-agency">
                <Plus className="w-4 h-4" />
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {preferredAgencies.map((agency) => (
                <Badge key={agency} variant="secondary" className="px-3 py-1">
                  {agency}
                  <button type="button" onClick={() => removeAgency(agency)} className="ml-2">
                    <X className="w-3 h-3" />
                  </button>
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" disabled={saveMutation.isPending} className="gap-2" data-testid="button-save-profile">
            {saveMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Profile
          </Button>
        </div>
      </form>

      {profile && (
        <div className="space-y-6">
          <h2 className="text-2xl font-bold font-serif text-primary flex items-center gap-2">
            <Target className="w-6 h-6 text-accent" />
            Your Matched Opportunities
          </h2>
          
          {matchesLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : matches && matches.length > 0 ? (
            <div className="space-y-4">
              {matches.slice(0, 10).map((opp, index) => (
                <OpportunityCard key={opp.id} opportunity={opp} index={index} />
              ))}
            </div>
          ) : (
            <Card className="p-8 text-center text-muted-foreground">
              <p>No matching opportunities found yet. Add more NAICS codes, certifications, or services to your profile.</p>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
