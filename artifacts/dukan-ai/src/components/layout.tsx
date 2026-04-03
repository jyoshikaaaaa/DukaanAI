import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Store, ShoppingCart, PackagePlus, Box, Menu, LogOut, Bell, Languages } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useLanguage } from "@/hooks/use-language";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { useListReminders } from "@workspace/api-client-react";

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, signOut } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const [location] = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const { data: reminders = [] } = useListReminders({
    query: {
      queryKey: ["reminders"],
    }
  });

  const activeRemindersCount = reminders.filter(r => !r.isDismissed).length;

  if (!user) {
    return <div className="min-h-screen bg-muted/30">{children}</div>;
  }

  const navItems = [
    { href: "/", label: t("dashboard"), icon: Store },
    { href: "/sell", label: t("sell"), icon: ShoppingCart },
    { href: "/buy", label: t("buy"), icon: PackagePlus },
    { href: "/inventory", label: t("stock"), icon: Box },
  ];

  const drawerItems = [
    { href: "/credit", label: t("credit") },
    { href: "/expenses", label: t("expenses") },
    { href: "/insights", label: t("insights") },
    { href: "/reminders", label: t("reminders") },
  ];

  return (
    <div className="min-h-[100dvh] bg-muted/30 pb-16 flex flex-col mx-auto max-w-md w-full shadow-xl bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b bg-primary text-primary-foreground shadow-sm">
        <div className="flex h-14 items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <Store className="h-6 w-6" />
            <span className="font-bold text-lg">{user.shopName}</span>
          </div>
          
          <div className="flex items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="text-primary-foreground hover:bg-primary-foreground/20 hover:text-primary-foreground">
                  <Languages className="h-5 w-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setLanguage("en")}>English</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setLanguage("hi")}>हिंदी</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setLanguage("ta")}>தமிழ்</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setLanguage("te")}>తెలుగు</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setLanguage("mr")}>मराठी</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setLanguage("bn")}>বাংলা</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <Link href="/reminders">
              <Button variant="ghost" size="icon" className="relative text-primary-foreground hover:bg-primary-foreground/20 hover:text-primary-foreground">
                <Bell className="h-5 w-5" />
                {activeRemindersCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-destructive animate-pulse" />
                )}
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto no-scrollbar">
        {children}
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 w-full max-w-md border-t bg-background shadow-[0_-4px_6px_-1px_rgb(0,0,0,0.05)] z-50">
        <div className="flex h-16 items-center justify-around px-2">
          {navItems.map((item) => {
            const isActive = location === item.href;
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href} className="flex-1">
                <div className={`flex flex-col items-center justify-center gap-1 w-full h-full py-2 ${isActive ? "text-primary" : "text-muted-foreground"}`}>
                  <Icon className="h-5 w-5" />
                  <span className="text-[10px] font-medium">{item.label}</span>
                </div>
              </Link>
            );
          })}
          
          <button 
            onClick={() => setDrawerOpen(true)}
            className="flex-1 flex flex-col items-center justify-center gap-1 w-full h-full py-2 text-muted-foreground"
          >
            <Menu className="h-5 w-5" />
            <span className="text-[10px] font-medium">{t("more")}</span>
          </button>
        </div>
      </nav>

      {/* More Drawer */}
      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent side="right" className="w-[280px] sm:w-[320px]">
          <SheetHeader>
            <SheetTitle className="text-left">{user.ownerName}</SheetTitle>
          </SheetHeader>
          <div className="flex flex-col gap-2 mt-6">
            {drawerItems.map((item) => (
              <Link key={item.href} href={item.href} onClick={() => setDrawerOpen(false)}>
                <div className="flex items-center w-full px-4 py-3 text-sm font-medium rounded-md hover:bg-muted transition-colors">
                  {item.label}
                </div>
              </Link>
            ))}
            <div className="my-2 border-t" />
            <button 
              onClick={() => { setDrawerOpen(false); signOut(); }}
              className="flex items-center w-full px-4 py-3 text-sm font-medium text-destructive hover:bg-destructive/10 rounded-md transition-colors"
            >
              <LogOut className="h-4 w-4 mr-2" />
              {t("signOut")}
            </button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
