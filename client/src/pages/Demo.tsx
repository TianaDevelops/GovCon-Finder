import { useState } from "react";
import { motion } from "framer-motion";
import { Search, TrendingUp, Building2, Star, Shield, Clock, DollarSign, ChevronRight, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Link } from "wouter";

const DEMO_OPPORTUNITIES = [
  {
    id: 1,
    title: "Enterprise Cloud Migration Services",
    agency: "DEPT OF DEFENSE",
    description: "Full-scale cloud migration and modernization of legacy systems to AWS GovCloud, including security compliance, data migration, and 24/7 managed services.",
    postedDate: "2026-01-14",
    responseDeadline: "2026-02-28",
    naicsCode: "541512",
    setAside: "Total Small Business Set-Aside",
    estimatedValue: "$2.5M - $5M",
    tags: ["Cloud", "AWS", "Security"],
  },
  {
    id: 2,
    title: "Cybersecurity Assessment and Remediation",
    agency: "VETERANS AFFAIRS, DEPARTMENT OF",
    description: "Comprehensive cybersecurity vulnerability assessment, penetration testing, and remediation services for healthcare IT infrastructure.",
    postedDate: "2026-01-13",
    responseDeadline: "2026-02-15",
    naicsCode: "541690",
    setAside: "Service-Disabled Veteran-Owned Small Business",
    estimatedValue: "$500K - $1M",
    tags: ["Cybersecurity", "Healthcare IT", "Compliance"],
  },
  {
    id: 3,
    title: "Facility Management and Maintenance Services",
    agency: "GENERAL SERVICES ADMINISTRATION",
    description: "Building operations and maintenance services for federal facilities including HVAC, electrical, plumbing, and grounds maintenance.",
    postedDate: "2026-01-12",
    responseDeadline: "2026-03-01",
    naicsCode: "561210",
    setAside: "8(a) Business Development",
    estimatedValue: "$10M+",
    tags: ["Facilities", "Maintenance", "Operations"],
  },
  {
    id: 4,
    title: "Professional Training and Development Services",
    agency: "HOMELAND SECURITY, DEPARTMENT OF",
    description: "Development and delivery of cybersecurity awareness training programs, leadership development courses, and technical certification preparation.",
    postedDate: "2026-01-11",
    responseDeadline: "2026-02-20",
    naicsCode: "611430",
    setAside: "Women-Owned Small Business",
    estimatedValue: "$250K - $500K",
    tags: ["Training", "Education", "Cybersecurity"],
  },
  {
    id: 5,
    title: "IT Help Desk and Technical Support",
    agency: "TREASURY, DEPARTMENT OF THE",
    description: "Tier 1-3 IT help desk support services including incident management, problem resolution, and end-user device support for 5,000+ users.",
    postedDate: "2026-01-10",
    responseDeadline: "2026-02-25",
    naicsCode: "541519",
    setAside: "HUBZone",
    estimatedValue: "$1M - $2.5M",
    tags: ["IT Support", "Help Desk", "Service Desk"],
  },
];

const FEATURES = [
  { icon: Search, title: "Smart Search", description: "Find relevant contracts quickly with AI-powered search" },
  { icon: Building2, title: "Profile Matching", description: "Get matched to contracts based on your NAICS codes and certifications" },
  { icon: Star, title: "Save & Track", description: "Save opportunities and track your pipeline" },
  { icon: Shield, title: "Verified Data", description: "Real data synced directly from SAM.gov" },
];

export default function Demo() {
  const [selectedOpp, setSelectedOpp] = useState<number | null>(null);

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/5 via-transparent to-transparent" />
        <div className="max-w-6xl mx-auto px-4 py-16 md:py-24 relative">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center space-y-6"
          >
            <Badge variant="secondary" className="px-4 py-1.5 gap-2">
              <TrendingUp className="w-4 h-4" />
              Demo Mode
            </Badge>
            
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-serif font-bold text-primary tracking-tight">
              Discover Government Contracts
            </h1>
            
            <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
              GovScout helps businesses find and win federal contracting opportunities. 
              See sample contracts below to experience the platform.
            </p>

            <div className="flex flex-col sm:flex-row flex-wrap gap-4 justify-center pt-4">
              <Link href="/" data-testid="link-get-started">
                <Button size="lg" className="gap-2" data-testid="button-get-started">
                  Get Started Free
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </Link>
              <Link href="/onboarding" data-testid="link-learn-more">
                <Button size="lg" variant="outline" className="gap-2" data-testid="button-learn-more">
                  SAM.gov Registration Guide
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 py-12">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
          {FEATURES.map((feature, index) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Card className="h-full text-center p-4 border-none shadow-sm bg-white/50">
                <feature.icon className="w-8 h-8 mx-auto text-primary mb-3" />
                <h3 className="font-semibold text-sm">{feature.title}</h3>
                <p className="text-xs text-muted-foreground mt-1">{feature.description}</p>
              </Card>
            </motion.div>
          ))}
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 py-12">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl font-bold font-serif text-primary">Sample Opportunities</h2>
            <p className="text-muted-foreground">Browse these demo contracts to see what's available</p>
          </div>
          <Badge variant="outline" className="hidden md:flex gap-1">
            <Clock className="w-3 h-3" />
            Updated daily from SAM.gov
          </Badge>
        </div>

        <div className="space-y-4">
          {DEMO_OPPORTUNITIES.map((opp, index) => (
            <motion.div
              key={opp.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
            >
              <Card 
                className={`cursor-pointer hover-elevate ${selectedOpp === opp.id ? 'border-primary' : ''}`}
                onClick={() => setSelectedOpp(selectedOpp === opp.id ? null : opp.id)}
                data-testid={`demo-opportunity-${opp.id}`}
              >
                <CardContent className="p-6">
                  <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                    <div className="flex-1 space-y-3">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                          <Building2 className="w-5 h-5 text-primary" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-lg leading-tight">{opp.title}</h3>
                          <p className="text-sm text-muted-foreground">{opp.agency}</p>
                        </div>
                      </div>
                      
                      {selectedOpp === opp.id && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          className="pl-12"
                        >
                          <p className="text-sm text-muted-foreground leading-relaxed">
                            {opp.description}
                          </p>
                        </motion.div>
                      )}

                      <div className="flex flex-wrap gap-2 pl-12">
                        <Badge variant="secondary">{opp.setAside}</Badge>
                        <Badge variant="outline">NAICS {opp.naicsCode}</Badge>
                        {opp.tags.map(tag => (
                          <Badge key={tag} variant="outline" className="text-xs">{tag}</Badge>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-2 text-right">
                      <div className="flex items-center gap-1.5 text-green-600 font-semibold">
                        <DollarSign className="w-4 h-4" />
                        {opp.estimatedValue}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        <span className="font-medium">Deadline:</span> {new Date(opp.responseDeadline).toLocaleDateString()}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Posted: {new Date(opp.postedDate).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        <div className="mt-8 text-center">
          <Link href="/" data-testid="link-view-all">
            <Button size="lg" className="gap-2" data-testid="button-view-all">
              View All Real Opportunities
              <ChevronRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>
      </section>

      <section className="bg-primary/5 py-16">
        <div className="max-w-4xl mx-auto px-4 text-center space-y-6">
          <h2 className="text-3xl font-bold font-serif text-primary">Ready to Start Winning Contracts?</h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            GovScout gives you access to thousands of federal contracting opportunities, 
            AI-powered summaries, and smart matching based on your business profile.
          </p>
          
          <div className="flex flex-col sm:flex-row flex-wrap gap-4 justify-center items-center">
            <div className="flex items-center gap-2 text-sm">
              <CheckCircle2 className="w-5 h-5 text-green-600" />
              Free to search
            </div>
            <div className="flex items-center gap-2 text-sm">
              <CheckCircle2 className="w-5 h-5 text-green-600" />
              Real SAM.gov data
            </div>
            <div className="flex items-center gap-2 text-sm">
              <CheckCircle2 className="w-5 h-5 text-green-600" />
              AI-powered insights
            </div>
          </div>

          <Link href="/" data-testid="link-cta-bottom">
            <Button size="lg" className="mt-4" data-testid="button-cta-bottom">
              Start Finding Contracts
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}
