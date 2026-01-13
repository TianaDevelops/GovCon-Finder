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
    enabled: isAuthenticated && !subscription?.isPremium,
  });

  const checkoutMutation = useMutation({
    mutationFn: async (priceId: string) => {
      const res = await apiRequest("/api/checkout", {
        method: "POST",
        body: JSON.stringify({ priceId }),
        headers: { "Content-Type": "application/json" },
      });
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
      return apiRequest(`/api/onboarding/${stepKey}`, {
        method: "POST",
        body: JSON.stringify({ completed }),
        headers: { "Content-Type": "application/json" },
      });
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
          <Crown className="mx-auto h-12 w-12 text-yellow-500 mb-4" />
          <h1 className="text-2xl font-bold mb-2">GovScout Premium Onboarding</h1>
          <p className="text-muted-foreground">
            Get step-by-step guidance to start winning government contracts.
          </p>
        </div>

        <Card className="mb-6">
          <CardHeader>
            <CardTitle>What's Included</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-green-600" />
                <span>Step-by-step SAM.gov registration walkthrough</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-green-600" />
                <span>UEI number acquisition guidance</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-green-600" />
                <span>NAICS code selection help</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-green-600" />
                <span>Capability statement templates</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-green-600" />
                <span>Small business certification paths</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-green-600" />
                <span>AI-powered contract summaries</span>
              </li>
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6 text-center">
            <p className="text-muted-foreground mb-4">
              Sign in to get started with premium features.
            </p>
            <Button asChild data-testid="button-login">
              <a href="/api/login">Sign In to Continue</a>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Paywall removed for testing - all authenticated users can access the checklist
  // TODO: Add monetization later (per-contract limits, search limits, etc.)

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
