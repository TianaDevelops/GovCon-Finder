import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { ExternalLink, Lock, Check, Circle, Crown, Loader2, Download, Star, Trophy, Sparkles } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useEffect, useRef, useCallback } from "react";
import { useSearch } from "wouter";
import confetti from "canvas-confetti";
import { STEP_POINTS } from "@shared/constants";

interface OnboardingStep {
  key: string;
  title: string;
  description: string;
  link?: string;
  order: number;
  completed: boolean;
  completedAt: string | null;
  notes: string | null;
}

interface Milestone {
  points: number;
  title: string;
  description: string;
}

interface OnboardingResponse {
  steps: OnboardingStep[];
  completedCount: number;
  totalCount: number;
  totalPoints: number;
  currentMilestone: Milestone | null;
  nextMilestone: Milestone | null;
  allMilestones: Milestone[];
}

interface SubscriptionResponse {
  tier: string;
  isPremium: boolean;
}

interface ProductPrice {
  product_id: string;
  product_name: string;
  product_description: string;
  price_id: string;
  unit_amount: number;
  currency: string;
  recurring: { interval: string } | null;
}

export default function Onboarding() {
  const { user, isLoading: authLoading, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const search = useSearch();
  const params = new URLSearchParams(search);
  const previousPointsRef = useRef<number | null>(null);

  const fireConfetti = useCallback(() => {
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 },
      colors: ["#22c55e", "#3b82f6", "#f59e0b", "#8b5cf6"],
    });
  }, []);

  // Handle success/cancel from Stripe checkout
  useEffect(() => {
    const success = params.get("success");
    const canceled = params.get("canceled");
    
    if (success === "true") {
      toast({
        title: "Welcome to Premium!",
        description: "Your subscription is now active. Enjoy your onboarding checklist!",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/subscription"] });
    } else if (canceled === "true") {
      toast({
        title: "Checkout Canceled",
        description: "You can upgrade anytime to access premium features.",
        variant: "destructive",
      });
    }
  }, [search, toast]);

  const { data: subscription, isLoading: subLoading } = useQuery<SubscriptionResponse>({
    queryKey: ["/api/subscription"],
    enabled: isAuthenticated,
  });

  const { data: onboardingData, isLoading: stepsLoading } = useQuery<OnboardingResponse>({
    queryKey: ["/api/onboarding"],
    enabled: isAuthenticated, // Paywall removed - fetch for all authenticated users
  });

  // Fire confetti when points increase (step completed)
  useEffect(() => {
    if (onboardingData?.totalPoints !== undefined) {
      if (previousPointsRef.current !== null && onboardingData.totalPoints > previousPointsRef.current) {
        fireConfetti();
        const pointsEarned = onboardingData.totalPoints - previousPointsRef.current;
        toast({
          title: `+${pointsEarned} Points!`,
          description: onboardingData.currentMilestone 
            ? `${onboardingData.currentMilestone.title}: ${onboardingData.currentMilestone.description}`
            : "Keep going!",
        });
      }
      previousPointsRef.current = onboardingData.totalPoints;
    }
  }, [onboardingData?.totalPoints, fireConfetti, toast, onboardingData?.currentMilestone]);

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
        title: "Error",
        description: "Failed to start checkout. Please try again.",
        variant: "destructive",
      });
    },
  });

  const toggleStepMutation = useMutation({
    mutationFn: async ({ stepKey, completed }: { stepKey: string; completed: boolean }) => {
      return apiRequest("POST", `/api/onboarding/${stepKey}`, { completed });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/onboarding"] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update step. Please try again.",
        variant: "destructive",
      });
    },
  });

  if (authLoading || subLoading) {
    return (
      <div className="p-6 max-w-4xl mx-auto space-y-6">
        <Skeleton className="h-12 w-64" />
        <Skeleton className="h-4 w-96" />
        <div className="space-y-4 mt-8">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-32 w-full" />
          ))}
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-yellow-100 flex items-center justify-center mx-auto mb-4">
            <Crown className="h-8 w-8 text-yellow-500" />
          </div>
          <h1 className="text-3xl font-bold mb-2">GovScout Premium Onboarding</h1>
          <p className="text-muted-foreground max-w-lg mx-auto">
            Get step-by-step guidance to register your business and start winning government contracts.
          </p>
        </div>

        <Card className="mb-4 border-none shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg">What's Included with Premium</CardTitle>
            <CardDescription>Everything you need to become contract-ready</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="grid sm:grid-cols-2 gap-2.5">
              {[
                "Step-by-step SAM.gov registration walkthrough",
                "UEI number acquisition guidance",
                "NAICS code selection coaching",
                "Capability statement templates",
                "Small business certification paths",
                "AI-powered contract summaries",
                "Gamified readiness checklist",
                "Download prep worksheets",
              ].map((item) => (
                <li key={item} className="flex items-center gap-2 text-sm">
                  <Check className="h-4 w-4 text-green-600 flex-shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card className="border-primary/20 bg-primary/3">
          <CardContent className="pt-6 text-center">
            <p className="text-muted-foreground mb-4">
              Sign in to access Premium features and start your onboarding journey.
            </p>
            <Button asChild size="lg" data-testid="button-login">
              <a href="/api/login">
                <Crown className="h-4 w-4 mr-2" />
                Sign In to Continue
              </a>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Paywall: require Premium subscription to access the onboarding checklist
  if (!subLoading && subscription && !subscription.isPremium) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-yellow-100 flex items-center justify-center mx-auto mb-4">
            <Crown className="h-8 w-8 text-yellow-500" />
          </div>
          <h1 className="text-3xl font-bold mb-2">Upgrade to Premium</h1>
          <p className="text-muted-foreground max-w-lg mx-auto">
            The Contract Readiness Checklist is a Premium feature. Upgrade to unlock it along with AI summaries and guided onboarding.
          </p>
        </div>

        <Card className="mb-4 border-none shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg">Premium includes everything in Free, plus:</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="grid sm:grid-cols-2 gap-2.5">
              {[
                "Contract Readiness Checklist",
                "AI-powered contract summaries",
                "SAM.gov registration walkthrough",
                "UEI number acquisition guidance",
                "NAICS code selection coaching",
                "Capability statement templates",
                "Unlimited saved opportunities",
                "Priority support",
              ].map((item) => (
                <li key={item} className="flex items-center gap-2 text-sm">
                  <Check className="h-4 w-4 text-green-600 flex-shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        {productsData?.products && productsData.products.length > 0 ? (
          <div className="space-y-4">
            {productsData.products.map((product) => (
              <Card key={product.price_id} className="border-primary shadow-md shadow-primary/10">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between flex-wrap gap-4">
                    <div>
                      <h3 className="font-bold text-lg text-primary">{product.product_name}</h3>
                      <p className="text-muted-foreground text-sm">{product.product_description}</p>
                      <p className="text-3xl font-serif font-bold text-primary mt-1">
                        ${(product.unit_amount / 100).toFixed(0)}
                        <span className="text-base font-normal text-muted-foreground">
                          /{product.recurring?.interval ?? "month"}
                        </span>
                      </p>
                    </div>
                    <Button
                      size="lg"
                      onClick={() => checkoutMutation.mutate(product.price_id)}
                      disabled={checkoutMutation.isPending}
                      className="gap-2"
                      data-testid="button-upgrade"
                    >
                      {checkoutMutation.isPending ? (
                        <><Loader2 className="h-4 w-4 animate-spin" /> Redirecting...</>
                      ) : (
                        <><Sparkles className="h-4 w-4" /> Upgrade Now</>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="border-primary shadow-md shadow-primary/10">
            <CardContent className="pt-6 text-center">
              <p className="text-3xl font-serif font-bold text-primary mb-1">$29<span className="text-base font-normal text-muted-foreground">/month</span></p>
              <p className="text-muted-foreground text-sm mb-4">Cancel anytime · Secure checkout via Stripe</p>
              <Button size="lg" className="gap-2" onClick={() => checkoutMutation.mutate("")} disabled={checkoutMutation.isPending} data-testid="button-upgrade-fallback">
                <Crown className="h-4 w-4" /> Upgrade to Premium
              </Button>
            </CardContent>
          </Card>
        )}

        <p className="text-center text-sm text-muted-foreground mt-4">
          <a href="/pricing" className="text-primary hover:underline">See full pricing details →</a>
        </p>
      </div>
    );
  }

  if (stepsLoading) {
    return (
      <div className="p-6 max-w-4xl mx-auto space-y-6">
        <Skeleton className="h-12 w-64" />
        <Skeleton className="h-4 w-96" />
        <div className="space-y-4 mt-8">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-32 w-full" />
          ))}
        </div>
      </div>
    );
  }

  const progressPercent = onboardingData
    ? (onboardingData.completedCount / onboardingData.totalCount) * 100
    : 0;

  const nextMilestoneProgress = onboardingData?.nextMilestone
    ? ((onboardingData.totalPoints) / onboardingData.nextMilestone.points) * 100
    : 100;

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-8">
        <div className="flex items-start justify-between gap-4 flex-wrap mb-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground mb-2" data-testid="text-page-title">
              Contract Readiness Checklist
            </h1>
            <p className="text-muted-foreground">
              Complete these steps to prepare your business for federal contracting.
            </p>
          </div>
          <Button 
            variant="outline" 
            onClick={() => window.open("/api/onboarding/template", "_blank")}
            data-testid="button-download-template"
          >
            <Download className="h-4 w-4 mr-2" />
            Download Prep Worksheet
          </Button>
        </div>

        <Card className="mb-6 bg-gradient-to-r from-purple-500/10 to-blue-500/10 border-purple-200 dark:border-purple-800">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-full bg-yellow-100 dark:bg-yellow-900">
                  <Star className="h-6 w-6 text-yellow-600 dark:text-yellow-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold" data-testid="text-total-points">
                    {onboardingData?.totalPoints ?? 0} Points
                  </p>
                  {onboardingData?.currentMilestone && (
                    <p className="text-sm text-muted-foreground flex items-center gap-1">
                      <Trophy className="h-3 w-3" />
                      {onboardingData.currentMilestone.title}
                    </p>
                  )}
                </div>
              </div>
              {onboardingData?.nextMilestone && (
                <div className="flex-1 max-w-xs">
                  <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
                    <Sparkles className="h-3 w-3" />
                    Next: {onboardingData.nextMilestone.title} ({onboardingData.nextMilestone.points} pts)
                  </p>
                  <Progress value={nextMilestoneProgress} className="h-2" />
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <div className="flex items-center gap-4">
          <Progress value={progressPercent} className="flex-1" data-testid="progress-onboarding" />
          <span className="text-sm font-medium text-muted-foreground" data-testid="text-progress">
            {onboardingData?.completedCount ?? 0} / {onboardingData?.totalCount ?? 0} completed
          </span>
        </div>
      </div>

      <div className="space-y-4">
        {onboardingData?.steps.map((step) => (
          <Card
            key={step.key}
            className={step.completed ? "border-green-200 bg-green-50/50 dark:border-green-800 dark:bg-green-950/20" : ""}
            data-testid={`card-step-${step.key}`}
          >
            <CardContent className="pt-4">
              <div className="flex items-start gap-4">
                <div className="mt-1">
                  <Checkbox
                    checked={step.completed}
                    onCheckedChange={(checked) => {
                      toggleStepMutation.mutate({
                        stepKey: step.key,
                        completed: checked === true,
                      });
                    }}
                    disabled={toggleStepMutation.isPending}
                    data-testid={`checkbox-step-${step.key}`}
                  />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3
                      className={`font-semibold ${step.completed ? "line-through text-muted-foreground" : ""}`}
                      data-testid={`text-step-title-${step.key}`}
                    >
                      {step.title}
                    </h3>
                    <Badge variant="secondary" className="text-xs">
                      +{STEP_POINTS[step.key] || 0} pts
                    </Badge>
                    {step.title.includes("Optional") && (
                      <Badge variant="outline">
                        Optional
                      </Badge>
                    )}
                    {step.completed && (
                      <Check className="h-4 w-4 text-green-600" data-testid={`icon-completed-${step.key}`} />
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground mb-2" data-testid={`text-step-desc-${step.key}`}>
                    {step.description}
                  </p>
                  {step.link && (
                    <a
                      href={step.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-sm text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                      data-testid={`link-step-${step.key}`}
                    >
                      <ExternalLink className="h-3 w-3" />
                      Open Resource
                    </a>
                  )}
                  {step.completedAt && (
                    <p className="text-xs text-muted-foreground mt-2" data-testid={`text-completed-at-${step.key}`}>
                      Completed on {new Date(step.completedAt).toLocaleDateString()}
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
