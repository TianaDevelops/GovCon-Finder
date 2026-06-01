import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { Sidebar, MobileHeader } from "@/components/Sidebar";
import NotFound from "@/pages/not-found";
import Home from "@/pages/Home";
import Landing from "@/pages/Landing";
import Pricing from "@/pages/Pricing";
import OpportunityDetail from "@/pages/OpportunityDetail";
import Saved from "@/pages/Saved";
import Onboarding from "@/pages/Onboarding";
import Profile from "@/pages/Profile";
import Demo from "@/pages/Demo";
import AwardedContracts from "@/pages/AwardedContracts";
import ContractDetail from "@/pages/ContractDetail";
import { useAuth } from "@/hooks/use-auth";

const PUBLIC_ONLY_ROUTES = ["/pricing"];

function AppShell() {
  const { isAuthenticated, isLoading } = useAuth();
  const [location] = useLocation();

  // Pricing is always a standalone full-page route
  if (location === "/pricing") {
    return <Pricing />;
  }

  // Show landing page for unauthenticated users at root
  if (!isLoading && !isAuthenticated && location === "/") {
    return <Landing />;
  }

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      <Sidebar />
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        <MobileHeader />
        <main className="flex-1 overflow-y-auto">
          <Switch>
            <Route path="/" component={Home} />
            <Route path="/demo" component={Demo} />
            <Route path="/opportunity/:id" component={OpportunityDetail} />
            <Route path="/saved" component={Saved} />
            <Route path="/onboarding" component={Onboarding} />
            <Route path="/awarded" component={AwardedContracts} />
            <Route path="/awarded/:id" component={ContractDetail} />
            <Route path="/profile" component={Profile} />
            <Route component={NotFound} />
          </Switch>
        </main>
      </div>
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Toaster />
      <AppShell />
    </QueryClientProvider>
  );
}

export default App;
