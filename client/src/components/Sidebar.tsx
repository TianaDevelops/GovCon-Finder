import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import {
  Search, Bookmark, Building2, ShieldCheck, ClipboardList,
  Crown, User, PlayCircle, LogIn, LogOut, Tag, ChevronDown,
  Briefcase, Gem
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuth } from "@/hooks/use-auth";

export function Sidebar() {
  const [location] = useLocation();
  const { user, isAuthenticated, logout } = useAuth();

  const navItems = [
    { label: "Search", icon: Search, href: "/" },
    { label: "Demo", icon: PlayCircle, href: "/demo" },
    { label: "Saved Contracts", icon: Bookmark, href: "/saved" },
    { label: "Awarded Contracts", icon: Briefcase, href: "/awarded", prime: true },
    { label: "Business Profile", icon: User, href: "/profile" },
    { label: "Onboarding", icon: ClipboardList, href: "/onboarding", premium: true },
  ];

  const userInitials = user
    ? [user.firstName, user.lastName].filter(Boolean).map((n) => n![0]).join("").toUpperCase() || user.email?.[0]?.toUpperCase() || "U"
    : "U";

  return (
    <aside className="w-64 bg-white border-r border-border h-screen sticky top-0 flex-shrink-0 flex flex-col hidden md:flex">
      {/* Logo */}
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

      {/* Nav */}
      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = location === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 group",
                isActive
                  ? "bg-primary text-primary-foreground shadow-md shadow-primary/10"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
              data-testid={`nav-${item.href.replace("/", "") || "home"}`}
            >
              <item.icon
                className={cn(
                  "w-5 h-5",
                  isActive ? "text-primary-foreground" : "text-muted-foreground group-hover:text-foreground"
                )}
              />
              <span className="font-medium flex-1">{item.label}</span>
              {item.premium && (
                <Crown className={cn("w-4 h-4", isActive ? "text-yellow-300" : "text-yellow-500")} />
              )}
              {item.prime && (
                <Gem className={cn("w-4 h-4", isActive ? "text-purple-300" : "text-purple-500")} />
              )}
            </Link>
          );
        })}

        <div className="pt-2 border-t border-border mt-2">
          <Link
            href="/pricing"
            className={cn(
              "flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 group",
              location === "/pricing"
                ? "bg-primary text-primary-foreground shadow-md shadow-primary/10"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
            data-testid="nav-pricing"
          >
            <Tag className={cn("w-5 h-5", location === "/pricing" ? "text-primary-foreground" : "text-muted-foreground group-hover:text-foreground")} />
            <span className="font-medium flex-1">Pricing</span>
          </Link>
        </div>
      </nav>

      {/* Bottom: user info + auth */}
      <div className="p-4 border-t border-border space-y-3">
        {isAuthenticated && user ? (
          <>
            <div className="flex items-center gap-3 px-2">
              <Avatar className="w-8 h-8">
                <AvatarImage src={user.profileImageUrl ?? undefined} alt={userInitials} />
                <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold">
                  {userInitials}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">
                  {[user.firstName, user.lastName].filter(Boolean).join(" ") || "User"}
                </p>
                {user.email && (
                  <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                )}
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start gap-2 text-muted-foreground hover:text-foreground"
              onClick={() => logout()}
              data-testid="button-logout"
            >
              <LogOut className="w-4 h-4" />
              Sign out
            </Button>
          </>
        ) : (
          <>
            <div className="bg-muted/50 rounded-xl p-4 text-sm">
              <div className="flex items-center gap-2 mb-2 text-primary font-semibold">
                <Building2 className="w-4 h-4" />
                <span>Data Source</span>
              </div>
              <p className="text-muted-foreground text-xs leading-relaxed">
                Real-time data synced with SAM.gov and other federal databases.
              </p>
            </div>
            <a href="/api/login" className="block" data-testid="link-sidebar-login">
              <Button variant="outline" size="sm" className="w-full gap-2" data-testid="button-sidebar-login">
                <LogIn className="w-4 h-4" />
                Log in
              </Button>
            </a>
          </>
        )}
      </div>
    </aside>
  );
}

export function MobileHeader() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="md:hidden flex items-center justify-between p-4 bg-white border-b border-border sticky top-0 z-50">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-md bg-primary flex items-center justify-center">
          <ShieldCheck className="w-5 h-5 text-primary-foreground" />
        </div>
        <span className="font-serif font-bold text-lg text-primary">GovScout</span>
      </div>
      <div className="flex gap-1">
        <Link href="/" className="p-2 text-muted-foreground hover:text-primary" data-testid="mobile-nav-home">
          <Search className="w-5 h-5" />
        </Link>
        <Link href="/saved" className="p-2 text-muted-foreground hover:text-primary" data-testid="mobile-nav-saved">
          <Bookmark className="w-5 h-5" />
        </Link>
        <Link href="/awarded" className="p-2 text-muted-foreground hover:text-primary" data-testid="mobile-nav-awarded">
          <Briefcase className="w-5 h-5" />
        </Link>
        <Link href="/profile" className="p-2 text-muted-foreground hover:text-primary" data-testid="mobile-nav-profile">
          <User className="w-5 h-5" />
        </Link>
        <Link href="/onboarding" className="p-2 text-muted-foreground hover:text-primary" data-testid="mobile-nav-onboarding">
          <ClipboardList className="w-5 h-5" />
        </Link>
        {!isAuthenticated && (
          <a href="/api/login" className="p-2 text-muted-foreground hover:text-primary" data-testid="mobile-nav-login">
            <LogIn className="w-5 h-5" />
          </a>
        )}
      </div>
    </div>
  );
}
