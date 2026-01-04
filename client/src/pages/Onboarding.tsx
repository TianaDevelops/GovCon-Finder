import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { ExternalLink, Lock, Check, Circle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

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

export default function Onboarding() {
  const { user, isLoading: authLoading, isAuthenticated } = useAuth();
  const { toast } = useToast();

  const { data: subscription, isLoading: subLoading } = useQuery<SubscriptionResponse>({
    queryKey: ["/api/subscription"],
    enabled: isAuthenticated,
  });

  const { data: onboardingData, isLoading: stepsLoading } = useQuery<OnboardingResponse>({
    queryKey: ["/api/onboarding"],
    enabled: isAuthenticated && subscription?.isPremium === true,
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
        <Card>
          <CardContent className="pt-6 text-center">
            <Lock className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <h2 className="text-xl font-semibold mb-2">Sign In Required</h2>
            <p className="text-muted-foreground mb-4">
              Please sign in to access the onboarding checklist.
            </p>
            <Button asChild data-testid="button-login">
              <a href="/api/login">Sign In</a>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!subscription?.isPremium) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lock className="h-5 w-5" />
              Premium Feature
            </CardTitle>
            <CardDescription>
              The onboarding checklist is available for premium subscribers.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Get step-by-step guidance to set up your business for government contracting:
              </p>
              <ul className="list-disc list-inside text-sm text-muted-foreground space-y-2">
                <li>SAM.gov registration walkthrough</li>
                <li>UEI number acquisition</li>
                <li>NAICS code selection guidance</li>
                <li>Capability statement templates</li>
                <li>Small business certification paths</li>
              </ul>
              <Button className="mt-4" data-testid="button-upgrade">
                Upgrade to Premium
              </Button>
            </div>
          </CardContent>
        </Card>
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
