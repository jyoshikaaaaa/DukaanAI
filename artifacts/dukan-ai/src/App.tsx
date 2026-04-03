import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";

import { AuthProvider, useAuth } from "@/hooks/use-auth";
import { LanguageProvider } from "@/hooks/use-language";
import { Layout } from "@/components/layout";

import Auth from "@/pages/auth";
import Dashboard from "@/pages/dashboard";
import Expenses from "@/pages/expenses";
import Insights from "@/pages/insights";
import Reminders from "@/pages/reminders";
import Inventory from "@/pages/inventory";
import InventoryAdd from "@/pages/inventory-add";
import Credit from "@/pages/credit";
import Sell from "@/pages/sell";
import Buy from "@/pages/buy";

const queryClient = new QueryClient();

function AppContent() {
  const { user } = useAuth();

  if (!user) {
    return <Auth />;
  }

  return (
    <Layout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/sell" component={Sell} />
        <Route path="/buy" component={Buy} />
        <Route path="/inventory" component={Inventory} />
        <Route path="/inventory/add" component={InventoryAdd} />
        <Route path="/credit" component={Credit} />
        <Route path="/expenses" component={Expenses} />
        <Route path="/insights" component={Insights} />
        <Route path="/reminders" component={Reminders} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <LanguageProvider>
            <AuthProvider>
              <AppContent />
            </AuthProvider>
          </LanguageProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
