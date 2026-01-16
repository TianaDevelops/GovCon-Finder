import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { Search, Bookmark, Building2, ShieldCheck, FileText, ClipboardList, Crown, User, PlayCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export function Sidebar() {
  const [location] = useLocation();

  const navItems = [
    { label: "Search", icon: Search, href: "/" },
    { label: "Demo", icon: PlayCircle, href: "/demo" },
    { label: "Saved Contracts", icon: Bookmark, href: "/saved" },
    { label: "Business Profile", icon: User, href: "/profile" },
    { label: "Onboarding", icon: ClipboardList, href: "/onboarding", premium: true },
  ];

  return (
    <aside className="w-64 bg-white border-r border-border h-screen sticky top-0 flex-shrink-0 flex flex-col hidden md:flex">
      <div className="p-6 border-b border-border">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center shadow-lg shadow-primary/20">
            <ShieldCheck className="w-6 h-6 text-primary-foreground" />
          </div>
          <div>
            <h1 className="font-serif font-bold text-xl leading-none text-primary">GovScout</h1>
            <p className="text-xs text-muted-foreground mt-1">Contract Intelligence</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-2">
        {navItems.map((item) => {
          const isActive = location === item.href;
          return (
            <Link key={item.href} href={item.href} className={cn(
              "flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 group",
              isActive 
                ? "bg-primary text-primary-foreground shadow-md shadow-primary/10" 
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )} data-testid={`nav-${item.href.replace('/', '') || 'home'}`}>
              <item.icon className={cn("w-5 h-5", isActive ? "text-primary-foreground" : "text-muted-foreground group-hover:text-foreground")} />
              <span className="font-medium flex-1">{item.label}</span>
              {item.premium && (
                <Crown className={cn("w-4 h-4", isActive ? "text-yellow-300" : "text-yellow-500")} />
              )}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-border">
        <div className="bg-muted/50 rounded-xl p-4 text-sm">
          <div className="flex items-center gap-2 mb-2 text-primary font-semibold">
            <Building2 className="w-4 h-4" />
            <span>Data Source</span>
          </div>
          <p className="text-muted-foreground text-xs leading-relaxed">
            Real-time data synced with SAM.gov and other federal databases.
          </p>
        </div>
      </div>
    </aside>
  );
}

export function MobileHeader() {
  return (
    <div className="md:hidden flex items-center justify-between p-4 bg-white border-b border-border sticky top-0 z-50">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-md bg-primary flex items-center justify-center">
          <ShieldCheck className="w-5 h-5 text-primary-foreground" />
        </div>
        <span className="font-serif font-bold text-lg text-primary">GovScout</span>
      </div>
      <div className="flex gap-2">
        <Link href="/" className="p-2 text-muted-foreground hover:text-primary" data-testid="mobile-nav-home">
          <Search className="w-6 h-6" />
        </Link>
        <Link href="/saved" className="p-2 text-muted-foreground hover:text-primary" data-testid="mobile-nav-saved">
          <Bookmark className="w-6 h-6" />
        </Link>
        <Link href="/profile" className="p-2 text-muted-foreground hover:text-primary" data-testid="mobile-nav-profile">
          <User className="w-6 h-6" />
        </Link>
        <Link href="/onboarding" className="p-2 text-muted-foreground hover:text-primary" data-testid="mobile-nav-onboarding">
          <ClipboardList className="w-6 h-6" />
        </Link>
      </div>
    </div>
  );
}
