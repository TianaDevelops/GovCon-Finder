import { motion } from "framer-motion";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  ShieldCheck, Search, Sparkles, Building2, TrendingUp, CheckCircle2,
  ArrowRight, Star, Clock, Users, DollarSign, Zap, FileText, Crown,
  ChevronRight, BarChart3, Lock
} from "lucide-react";

const STATS = [
  { label: "Active Contracts", value: "10,000+", icon: FileText },
  { label: "Federal Agencies", value: "400+", icon: Building2 },
  { label: "Updated", value: "Daily", icon: Clock },
  { label: "Total Value", value: "$850B+", icon: DollarSign },
];

const FEATURES = [
  {
    icon: Search,
    title: "Smart Contract Search",
    description: "Search thousands of live federal opportunities by keyword, agency, NAICS code, or set-aside type. Updated daily from SAM.gov.",
    color: "bg-blue-50 text-blue-600",
  },
  {
    icon: Sparkles,
    title: "AI-Powered Summaries",
    description: "Let our AI break down complex solicitations into plain English — requirements, deadlines, and how well they match your business.",
    color: "bg-purple-50 text-purple-600",
  },
  {
    icon: Building2,
    title: "Business Profile Matching",
    description: "Set up your NAICS codes, certifications, and preferred agencies. GovScout surfaces the contracts most relevant to you.",
    color: "bg-green-50 text-green-600",
  },
  {
    icon: BarChart3,
    title: "Pipeline Tracking",
    description: "Save opportunities you're interested in and track them as you move through the bidding process.",
    color: "bg-amber-50 text-amber-600",
  },
];

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Create your profile",
    description: "Tell us your NAICS codes, certifications (8(a), SDVOSB, WOSB), and target agencies. Takes less than 5 minutes.",
  },
  {
    step: "02",
    title: "Search live contracts",
    description: "Browse thousands of active opportunities from SAM.gov. Filter by agency, set-aside type, deadline, and more.",
  },
  {
    step: "03",
    title: "Win with confidence",
    description: "Use AI summaries to understand requirements, save the best opportunities, and track your pipeline to award.",
  },
];

const PRICING_TIERS = [
  {
    name: "Free",
    price: "$0",
    period: "forever",
    description: "Everything you need to start exploring federal contracts.",
    features: [
      "Search all active SAM.gov contracts",
      "Advanced filters (agency, NAICS, set-aside)",
      "Save up to 5 opportunities",
      "Business profile & matching",
      "Daily data sync",
    ],
    cta: "Get Started Free",
    href: "/api/login",
    highlight: false,
  },
  {
    name: "Premium",
    price: "$29",
    period: "per month",
    description: "Serious contractors who want every advantage before award.",
    features: [
      "Everything in Free",
      "Unlimited saved opportunities",
      "AI contract summaries & analysis",
      "Step-by-step SAM.gov onboarding guide",
      "Capability statement templates",
      "NAICS & certification coaching",
      "Priority support",
    ],
    cta: "Start Premium",
    href: "/pricing",
    highlight: false,
  },
  {
    name: "Prime",
    price: "$99",
    period: "per month",
    description: "For contractors actively managing awarded contracts.",
    features: [
      "Everything in Premium",
      "Awarded contract tracking & management",
      "Milestone & compliance deadline alerts",
      "Performance dashboard & reporting",
      "Contract fulfillment workflow",
      "Dedicated account support",
    ],
    cta: "Go Prime",
    href: "/pricing",
    highlight: true,
  },
];

const TESTIMONIALS = [
  {
    quote: "GovScout helped us find and win our first $250K federal contract within 3 months. The AI summaries saved us hours of reading dense solicitations.",
    name: "Marcus T.",
    role: "Owner, Apex IT Solutions",
    rating: 5,
  },
  {
    quote: "The onboarding checklist walked us through SAM.gov registration step by step. We were registered and bidding in two weeks.",
    name: "Sandra K.",
    role: "CEO, Keystone Consulting Group",
    rating: 5,
  },
  {
    quote: "We went from zero government experience to $1.2M in contracts in our first year. The profile matching is incredibly accurate.",
    name: "David R.",
    role: "Founder, Ridgeline Federal Services",
    rating: 5,
  },
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/90 backdrop-blur border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center shadow-sm">
              <ShieldCheck className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="font-serif font-bold text-xl text-primary">GovScout</span>
          </div>
          <nav className="hidden md:flex items-center gap-8">
            <Link href="/pricing" className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors" data-testid="nav-pricing">
              Pricing
            </Link>
            <Link href="/demo" className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors" data-testid="nav-demo">
              Demo
            </Link>
          </nav>
          <div className="flex items-center gap-3">
            <a href="/api/login" className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors hidden sm:block" data-testid="link-login">
              Log in
            </a>
            <a href="/api/login" data-testid="link-get-started-header">
              <Button size="sm" className="gap-1.5" data-testid="button-get-started-header">
                Get Started Free
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </a>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/8 via-white to-white pt-20 pb-24">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiMxYTMzNjAiIGZpbGwtb3BhY2l0eT0iMC4wMyI+PHBhdGggZD0iTTM2IDM0djZoNnYtNmgtNnptNiA2djZoNnYtNmgtNnptLTEyIDB2NmgxMnYtNkgyNHptMCAwSDEydjZoMTJ2LTZ6Ii8+PC9nPjwvZz48L3N2Zz4=')] opacity-50" />
        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="space-y-6">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/8 text-primary text-xs font-bold uppercase tracking-wider border border-primary/15">
              <TrendingUp className="w-3.5 h-3.5" />
              Federal Contracting Intelligence
            </div>
            <h1 className="text-5xl md:text-6xl lg:text-7xl font-serif font-bold text-primary tracking-tight leading-[1.1]">
              Win Your Next<br />
              <span className="text-accent">Government Contract</span>
            </h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
              GovScout gives small businesses the intelligence, tools, and guidance to find and win federal contracts — from first search to signed award.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center pt-2">
              <a href="/api/login" data-testid="link-hero-cta">
                <Button size="lg" className="gap-2 text-base px-8 py-6 shadow-lg shadow-primary/20" data-testid="button-hero-cta">
                  Start Free Today
                  <ArrowRight className="w-5 h-5" />
                </Button>
              </a>
              <Link href="/demo" data-testid="link-hero-demo">
                <Button size="lg" variant="outline" className="gap-2 text-base px-8 py-6" data-testid="button-hero-demo">
                  See a Demo
                </Button>
              </Link>
            </div>
            <p className="text-sm text-muted-foreground">No credit card required · Free plan always available</p>
          </motion.div>
        </div>
      </section>

      {/* Stats Bar */}
      <section className="bg-primary py-12">
        <div className="max-w-5xl mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {STATS.map((stat, i) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className="text-center text-primary-foreground"
              >
                <stat.icon className="w-6 h-6 mx-auto mb-2 opacity-70" />
                <div className="text-3xl font-serif font-bold">{stat.value}</div>
                <div className="text-sm opacity-70 mt-1">{stat.label}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-24 bg-slate-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-16">
            <Badge variant="secondary" className="mb-4">Platform Features</Badge>
            <h2 className="text-4xl font-serif font-bold text-primary mb-4">
              Everything you need to compete
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              GovScout brings together contract discovery, AI analysis, and compliance guidance in one place.
            </p>
          </div>
          <div className="grid md:grid-cols-2 gap-8">
            {FEATURES.map((feature, i) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
              >
                <Card className="h-full border-none shadow-sm hover:shadow-md transition-shadow">
                  <CardContent className="p-8 flex gap-5">
                    <div className={`w-12 h-12 rounded-xl ${feature.color} flex items-center justify-center flex-shrink-0`}>
                      <feature.icon className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-primary mb-2">{feature.title}</h3>
                      <p className="text-muted-foreground leading-relaxed">{feature.description}</p>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How it Works */}
      <section className="py-24">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-16">
            <Badge variant="secondary" className="mb-4">Simple Process</Badge>
            <h2 className="text-4xl font-serif font-bold text-primary mb-4">
              Go from search to award in 3 steps
            </h2>
          </div>
          <div className="grid md:grid-cols-3 gap-10">
            {HOW_IT_WORKS.map((item, i) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.15 }}
                className="text-center"
              >
                <div className="w-14 h-14 rounded-2xl bg-primary/8 border-2 border-primary/15 flex items-center justify-center mx-auto mb-5">
                  <span className="text-primary font-serif font-bold text-lg">{item.step}</span>
                </div>
                <h3 className="text-xl font-bold text-primary mb-3">{item.title}</h3>
                <p className="text-muted-foreground leading-relaxed">{item.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-24 bg-slate-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-16">
            <Badge variant="secondary" className="mb-4">Success Stories</Badge>
            <h2 className="text-4xl font-serif font-bold text-primary mb-4">
              Businesses winning with GovScout
            </h2>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {TESTIMONIALS.map((t, i) => (
              <motion.div key={t.name} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}>
                <Card className="h-full border-none shadow-sm">
                  <CardContent className="p-8 flex flex-col gap-4">
                    <div className="flex gap-1">
                      {Array.from({ length: t.rating }).map((_, j) => (
                        <Star key={j} className="w-4 h-4 text-amber-400 fill-amber-400" />
                      ))}
                    </div>
                    <p className="text-muted-foreground leading-relaxed italic flex-1">"{t.quote}"</p>
                    <div>
                      <p className="font-semibold text-primary">{t.name}</p>
                      <p className="text-sm text-muted-foreground">{t.role}</p>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Preview */}
      <section className="py-24">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-16">
            <Badge variant="secondary" className="mb-4">Simple Pricing</Badge>
            <h2 className="text-4xl font-serif font-bold text-primary mb-4">
              Start free, upgrade when you're ready
            </h2>
            <p className="text-lg text-muted-foreground max-w-xl mx-auto">
              Search contracts and set up your profile for free. Upgrade to Premium for AI insights and the full onboarding guide.
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {PRICING_TIERS.map((tier, i) => (
              <motion.div key={tier.name} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}>
                <Card className={`h-full ${tier.highlight ? "border-primary shadow-xl shadow-primary/10 relative overflow-hidden" : "border-border shadow-sm"}`}>
                  {tier.highlight && (
                    <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-accent to-primary" />
                  )}
                  <CardContent className="p-8 flex flex-col gap-6">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="text-xl font-bold text-primary">{tier.name}</h3>
                        {tier.highlight && (
                          <Badge className="bg-accent text-accent-foreground gap-1">
                            <Crown className="w-3 h-3" />
                            Most Popular
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-end gap-1.5 mb-2">
                        <span className="text-4xl font-serif font-bold text-primary">{tier.price}</span>
                        <span className="text-muted-foreground mb-1">/{tier.period}</span>
                      </div>
                      <p className="text-sm text-muted-foreground">{tier.description}</p>
                    </div>
                    <ul className="space-y-3 flex-1">
                      {tier.features.map((f) => (
                        <li key={f} className="flex items-start gap-2 text-sm">
                          <CheckCircle2 className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                    <a href={tier.href} data-testid={`link-pricing-${tier.name.toLowerCase()}`}>
                      <Button
                        className="w-full"
                        variant={tier.highlight ? "default" : "outline"}
                        size="lg"
                        data-testid={`button-pricing-${tier.name.toLowerCase()}`}
                      >
                        {tier.cta}
                        <ChevronRight className="w-4 h-4 ml-1" />
                      </Button>
                    </a>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
          <div className="text-center mt-8">
            <Link href="/pricing" className="text-sm text-primary font-medium hover:underline inline-flex items-center gap-1" data-testid="link-full-pricing">
              See full pricing details <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="bg-primary py-20">
        <div className="max-w-3xl mx-auto px-4 text-center">
          <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }}>
            <div className="w-14 h-14 rounded-2xl bg-primary-foreground/10 flex items-center justify-center mx-auto mb-6">
              <Zap className="w-7 h-7 text-primary-foreground" />
            </div>
            <h2 className="text-4xl font-serif font-bold text-primary-foreground mb-4">
              Ready to find your next contract?
            </h2>
            <p className="text-xl text-primary-foreground/70 mb-8 max-w-xl mx-auto">
              Join thousands of small businesses using GovScout to navigate federal contracting.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <a href="/api/login" data-testid="link-final-cta">
                <Button size="lg" variant="secondary" className="gap-2 text-base px-8 py-6" data-testid="button-final-cta">
                  Create Free Account
                  <ArrowRight className="w-5 h-5" />
                </Button>
              </a>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-6 mt-8 text-primary-foreground/60 text-sm">
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4" /> Free forever plan</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4" /> No credit card needed</span>
              <span className="flex items-center gap-1.5"><Lock className="w-4 h-4" /> Secure login</span>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-md bg-primary flex items-center justify-center">
              <ShieldCheck className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="font-serif font-bold text-primary">GovScout</span>
          </div>
          <div className="flex gap-6 text-sm text-muted-foreground">
            <Link href="/pricing" className="hover:text-primary transition-colors">Pricing</Link>
            <Link href="/demo" className="hover:text-primary transition-colors">Demo</Link>
            <a href="/api/login" className="hover:text-primary transition-colors">Log in</a>
          </div>
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} GovScout. Federal data sourced from SAM.gov.
          </p>
        </div>
      </footer>
    </div>
  );
}
