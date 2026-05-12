import { useState } from "react";
import { motion } from "framer-motion";
import { Link } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  ShieldCheck, CheckCircle2, ArrowRight, Crown, Zap, HelpCircle,
  ChevronDown, ChevronUp, Users, Building2, Lock
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface ProductPrice {
  product_id: string;
  product_name: string;
  product_description: string;
  price_id: string;
  unit_amount: number;
  currency: string;
  recurring: { interval: string } | null;
}

interface SubscriptionResponse {
  tier: string;
  isPremium: boolean;
}

const FREE_FEATURES = [
  "Search all active federal contracts",
  "Advanced filtering (agency, NAICS, set-aside)",
  "Save up to 5 opportunities",
  "Business profile & smart matching",
  "Daily SAM.gov data sync",
  "Mobile-friendly interface",
];

const PREMIUM_FEATURES = [
  "Everything in Free",
  "Unlimited saved opportunities",
  "AI-powered contract summaries",
  "Full SAM.gov registration walkthrough",
  "UEI number acquisition guidance",
  "NAICS code selection coaching",
  "Capability statement templates",
  "Small business certification paths",
  "Download prep worksheets",
  "Gamified readiness checklist",
  "Priority email support",
];

const FAQS = [
  {
    q: "What is SAM.gov and why do I need it?",
    a: "SAM.gov (System for Award Management) is the official federal database where businesses must register before they can receive government contracts or grants. GovScout guides you through the entire registration process step by step.",
  },
  {
    q: "What's a NAICS code and how does it affect my contracts?",
    a: "NAICS codes classify your business's primary industry. Federal agencies use them to set aside contracts for specific sectors. Choosing the right NAICS codes ensures you appear in the right searches and qualify for relevant set-asides.",
  },
  {
    q: "Can I cancel my Premium subscription anytime?",
    a: "Yes, absolutely. You can cancel at any time from your billing portal. You'll retain access to Premium features until the end of your current billing period.",
  },
  {
    q: "Is my data secure?",
    a: "Yes. We use industry-standard encryption and authentication via Replit. We never store payment card details — all billing is handled securely by Stripe.",
  },
  {
    q: "What set-asides does GovScout cover?",
    a: "We cover all major federal set-asides including Small Business, 8(a), Service-Disabled Veteran-Owned (SDVOSB), Women-Owned Small Business (WOSB), HUBZone, and Unrestricted contracts.",
  },
  {
    q: "How often is contract data updated?",
    a: "We sync with SAM.gov twice daily (every 12 hours), so you always have access to the latest opportunities within hours of them being posted.",
  },
];

export default function Pricing() {
  const { user, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const { data: subscription } = useQuery<SubscriptionResponse>({
    queryKey: ["/api/subscription"],
    enabled: isAuthenticated,
  });

  const { data: productsData } = useQuery<{ products: ProductPrice[] }>({
    queryKey: ["/api/products"],
    enabled: isAuthenticated,
  });

  const checkoutMutation = useMutation({
    mutationFn: async (priceId: string) => {
      const res = await apiRequest("POST", "/api/checkout", { priceId });
      return res.json();
    },
    onSuccess: (data) => {
      if (data.url) {
        window.location.href = data.url;
      }
    },
    onError: () => {
      toast({
        title: "Checkout unavailable",
        description: "Please try again shortly or contact support.",
        variant: "destructive",
      });
    },
  });

  const handleUpgrade = () => {
    if (!isAuthenticated) {
      window.location.href = "/api/login";
      return;
    }
    const product = productsData?.products?.[0];
    if (product?.price_id) {
      checkoutMutation.mutate(product.price_id);
    } else {
      toast({
        title: "Stripe not configured",
        description: "Payment processing isn't set up yet. Check back soon.",
        variant: "destructive",
      });
    }
  };

  const premiumPrice = productsData?.products?.[0];
  const displayPrice = premiumPrice
    ? `$${(premiumPrice.unit_amount / 100).toFixed(0)}`
    : "$29";
  const displayInterval = premiumPrice?.recurring?.interval ?? "month";

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/90 backdrop-blur border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3" data-testid="link-logo">
            <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center shadow-sm">
              <ShieldCheck className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="font-serif font-bold text-xl text-primary">GovScout</span>
          </Link>
          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <Link href="/" data-testid="link-dashboard">
                <Button size="sm" variant="outline" data-testid="button-dashboard">Dashboard</Button>
              </Link>
            ) : (
              <>
                <a href="/api/login" className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors hidden sm:block" data-testid="link-login">
                  Log in
                </a>
                <a href="/api/login" data-testid="link-get-started">
                  <Button size="sm" data-testid="button-get-started">Get Started Free</Button>
                </a>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="pt-20 pb-16 text-center bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/8 via-white to-white">
        <div className="max-w-3xl mx-auto px-4">
          <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }}>
            <Badge variant="secondary" className="mb-4">Pricing</Badge>
            <h1 className="text-5xl font-serif font-bold text-primary mb-4">
              Simple, transparent pricing
            </h1>
            <p className="text-xl text-muted-foreground">
              Start for free. Upgrade when you need AI insights and full onboarding support.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Pricing Cards */}
      <section className="py-16 max-w-4xl mx-auto px-4 sm:px-6">
        <div className="grid md:grid-cols-2 gap-8">
          {/* Free */}
          <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <Card className="h-full border-border shadow-sm">
              <CardContent className="p-10 flex flex-col gap-7">
                <div>
                  <h2 className="text-2xl font-bold text-primary mb-1">Free</h2>
                  <div className="flex items-end gap-1.5 mb-3">
                    <span className="text-5xl font-serif font-bold text-primary">$0</span>
                    <span className="text-muted-foreground mb-1.5">/ forever</span>
                  </div>
                  <p className="text-muted-foreground">Everything you need to start exploring federal contracts.</p>
                </div>
                <ul className="space-y-3.5 flex-1">
                  {FREE_FEATURES.map((f) => (
                    <li key={f} className="flex items-start gap-2.5 text-sm">
                      <CheckCircle2 className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <a href="/api/login" data-testid="link-free-cta">
                  <Button variant="outline" size="lg" className="w-full" data-testid="button-free-cta">
                    Get Started Free
                  </Button>
                </a>
              </CardContent>
            </Card>
          </motion.div>

          {/* Premium */}
          <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <Card className="h-full border-primary shadow-xl shadow-primary/10 relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-accent to-primary" />
              <CardContent className="p-10 flex flex-col gap-7">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <h2 className="text-2xl font-bold text-primary">Premium</h2>
                    <Badge className="bg-accent text-accent-foreground gap-1">
                      <Crown className="w-3 h-3" />
                      Most Popular
                    </Badge>
                  </div>
                  <div className="flex items-end gap-1.5 mb-3">
                    <span className="text-5xl font-serif font-bold text-primary">{displayPrice}</span>
                    <span className="text-muted-foreground mb-1.5">/ {displayInterval}</span>
                  </div>
                  <p className="text-muted-foreground">
                    {subscription?.isPremium
                      ? "You're on Premium — enjoy all features!"
                      : "For serious contractors who want every advantage."}
                  </p>
                </div>
                <ul className="space-y-3.5 flex-1">
                  {PREMIUM_FEATURES.map((f) => (
                    <li key={f} className="flex items-start gap-2.5 text-sm">
                      <CheckCircle2 className={`w-4 h-4 flex-shrink-0 mt-0.5 ${f === "Everything in Free" ? "text-muted-foreground" : "text-green-600"}`} />
                      <span className={f === "Everything in Free" ? "text-muted-foreground" : ""}>{f}</span>
                    </li>
                  ))}
                </ul>
                {subscription?.isPremium ? (
                  <Button size="lg" className="w-full" disabled data-testid="button-already-premium">
                    <Crown className="w-4 h-4 mr-2" />
                    Current Plan
                  </Button>
                ) : (
                  <Button
                    size="lg"
                    className="w-full gap-2 shadow-lg shadow-primary/20"
                    onClick={handleUpgrade}
                    disabled={checkoutMutation.isPending}
                    data-testid="button-upgrade-premium"
                  >
                    {checkoutMutation.isPending ? "Redirecting..." : "Upgrade to Premium"}
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                )}
                <p className="text-xs text-muted-foreground text-center">
                  Cancel anytime · Secure checkout via Stripe
                </p>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Trust badges */}
        <div className="flex flex-wrap items-center justify-center gap-8 mt-12 text-sm text-muted-foreground">
          <span className="flex items-center gap-2"><Lock className="w-4 h-4 text-green-600" /> Secured by Stripe</span>
          <span className="flex items-center gap-2"><Users className="w-4 h-4 text-blue-600" /> 1,000+ businesses</span>
          <span className="flex items-center gap-2"><Building2 className="w-4 h-4 text-primary" /> Real SAM.gov data</span>
        </div>
      </section>

      {/* Comparison Table */}
      <section className="py-16 bg-slate-50">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <h2 className="text-3xl font-serif font-bold text-primary text-center mb-10">
            Compare plans
          </h2>
          <Card className="overflow-hidden border-none shadow-sm">
            <div className="grid grid-cols-3 bg-primary text-primary-foreground px-6 py-4">
              <div className="font-semibold">Feature</div>
              <div className="text-center font-semibold">Free</div>
              <div className="text-center font-semibold">Premium</div>
            </div>
            {[
              ["Contract Search", true, true],
              ["Agency & NAICS Filters", true, true],
              ["Save Opportunities", "Up to 5", "Unlimited"],
              ["Business Profile Matching", true, true],
              ["AI Contract Summaries", false, true],
              ["SAM.gov Registration Guide", false, true],
              ["Capability Statement Templates", false, true],
              ["Readiness Checklist", false, true],
              ["Priority Support", false, true],
            ].map(([label, free, premium], i) => (
              <div key={i} className={`grid grid-cols-3 px-6 py-4 ${i % 2 === 0 ? "bg-white" : "bg-slate-50/50"}`}>
                <div className="text-sm font-medium text-foreground">{label}</div>
                <div className="text-center">
                  {free === true ? <CheckCircle2 className="w-4 h-4 text-green-600 mx-auto" /> :
                   free === false ? <span className="text-muted-foreground text-lg">—</span> :
                   <span className="text-xs text-muted-foreground">{free}</span>}
                </div>
                <div className="text-center">
                  {premium === true ? <CheckCircle2 className="w-4 h-4 text-green-600 mx-auto" /> :
                   premium === false ? <span className="text-muted-foreground text-lg">—</span> :
                   <span className="text-xs font-medium text-primary">{premium}</span>}
                </div>
              </div>
            ))}
          </Card>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-16 max-w-3xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-10">
          <h2 className="text-3xl font-serif font-bold text-primary mb-3">Frequently asked questions</h2>
          <p className="text-muted-foreground">Everything you need to know before getting started.</p>
        </div>
        <div className="space-y-3">
          {FAQS.map((faq, i) => (
            <Card
              key={i}
              className="border-border shadow-none cursor-pointer hover:border-primary/30 transition-colors"
              onClick={() => setOpenFaq(openFaq === i ? null : i)}
              data-testid={`faq-item-${i}`}
            >
              <CardContent className="px-6 py-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <HelpCircle className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                    <span className="font-medium text-sm">{faq.q}</span>
                  </div>
                  {openFaq === i ? (
                    <ChevronUp className="w-4 h-4 text-muted-foreground flex-shrink-0 mt-0.5" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-muted-foreground flex-shrink-0 mt-0.5" />
                  )}
                </div>
                {openFaq === i && (
                  <motion.p
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    className="text-sm text-muted-foreground mt-3 ml-7 leading-relaxed"
                  >
                    {faq.a}
                  </motion.p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Final CTA */}
      <section className="bg-primary py-16">
        <div className="max-w-2xl mx-auto px-4 text-center">
          <Zap className="w-10 h-10 text-primary-foreground/80 mx-auto mb-4" />
          <h2 className="text-3xl font-serif font-bold text-primary-foreground mb-4">
            Ready to win your first contract?
          </h2>
          <p className="text-primary-foreground/70 mb-8">
            Start free today. Upgrade anytime for AI-powered insights and the full onboarding guide.
          </p>
          <a href="/api/login" data-testid="link-pricing-final-cta">
            <Button size="lg" variant="secondary" className="gap-2 px-8 py-6 text-base" data-testid="button-pricing-final-cta">
              Create Free Account
              <ArrowRight className="w-5 h-5" />
            </Button>
          </a>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8">
        <div className="max-w-6xl mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2" data-testid="link-footer-logo">
            <div className="w-7 h-7 rounded-md bg-primary flex items-center justify-center">
              <ShieldCheck className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="font-serif font-bold text-primary">GovScout</span>
          </Link>
          <p className="text-sm text-muted-foreground">© {new Date().getFullYear()} GovScout. Federal data sourced from SAM.gov.</p>
        </div>
      </footer>
    </div>
  );
}
