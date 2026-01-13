import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { ExternalLink, Lock, Check, Circle, Crown, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useEffect } from "react";
import { useSearch } from "wouter";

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

interface OnboardingResponse {
  steps: OnboardingStep[];
  completedCount: number;
  totalCount: number;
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
    enabled: isAuthenticated && subscription?.isPremium === true,
  });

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

  if (!subscription?.isPremium) {
    const monthlyPrice = productsData?.products?.find(p => p.recurring?.interval === "month");
    const annualPrice = productsData?.products?.find(p => p.recurring?.interval === "year");

    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <Crown className="mx-auto h-12 w-12 text-yellow-500 mb-4" />
          <h1 className="text-2xl font-bold mb-2">Upgrade to GovScout Premium</h1>
          <p className="text-muted-foreground">
            Get everything you need to start winning government contracts.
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

        <div className="grid md:grid-cols-2 gap-4">
          {monthlyPrice && (
            <Card className="relative" data-testid="card-price-monthly">
              <CardHeader>
                <CardTitle>Monthly</CardTitle>
                <CardDescription>Flexible month-to-month billing</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold mb-4">
                  ${(monthlyPrice.unit_amount / 100).toFixed(0)}
                  <span className="text-sm font-normal text-muted-foreground">/month</span>
                </div>
                <Button
                  className="w-full"
                  onClick={() => checkoutMutation.mutate(monthlyPrice.price_id)}
                  disabled={checkoutMutation.isPending}
                  data-testid="button-checkout-monthly"
                >
                  {checkoutMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    "Subscribe Monthly"
                  )}
                </Button>
              </CardContent>
            </Card>
          )}

          {annualPrice && (
            <Card className="relative border-primary" data-testid="card-price-annual">
              <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                <Badge className="bg-primary text-primary-foreground">Best Value</Badge>
              </div>
              <CardHeader>
                <CardTitle>Annual</CardTitle>
                <CardDescription>Save 2 months with annual billing</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold mb-4">
                  ${(annualPrice.unit_amount / 100).toFixed(0)}
                  <span className="text-sm font-normal text-muted-foreground">/year</span>
                </div>
                <Button
                  className="w-full"
                  onClick={() => checkoutMutation.mutate(annualPrice.price_id)}
                  disabled={checkoutMutation.isPending}
                  data-testid="button-checkout-annual"
                >
                  {checkoutMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    "Subscribe Annually"
                  )}
                </Button>
              </CardContent>
            </Card>
          )}
        </div>

        {!productsData?.products?.length && (
          <Card className="mt-6">
            <CardContent className="pt-6 text-center">
              <p className="text-muted-foreground">
                Pricing plans are being configured. Please check back soon!
              </p>
            </CardContent>
          </Card>
        )}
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

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-foreground mb-2" data-testid="text-page-title">
          Contract Readiness Checklist
        </h1>
        <p className="text-muted-foreground mb-4">
          Complete these steps to prepare your business for federal contracting.
        </p>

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
                    {step.title.includes("Optional") && (
                      <Badge variant="outline" size="sm">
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
