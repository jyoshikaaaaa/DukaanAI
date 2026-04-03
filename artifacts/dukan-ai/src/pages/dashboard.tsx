import { useGetDashboardInsights } from "@workspace/api-client-react";
import { useLanguage } from "@/hooks/use-language";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { IndianRupee, TrendingUp, Receipt, Users, AlertTriangle, ShoppingCart, PackagePlus } from "lucide-react";
import { Link } from "wouter";

export default function Dashboard() {
  const { t } = useLanguage();
  
  const { data: insights, isLoading } = useGetDashboardInsights({
    query: {
      queryKey: ["dashboard-insights"]
    }
  });

  if (isLoading) {
    return <div className="p-4 space-y-4 animate-pulse">
      <div className="h-24 bg-muted rounded-xl"></div>
      <div className="grid grid-cols-2 gap-4">
        <div className="h-24 bg-muted rounded-xl"></div>
        <div className="h-24 bg-muted rounded-xl"></div>
        <div className="h-24 bg-muted rounded-xl"></div>
        <div className="h-24 bg-muted rounded-xl"></div>
      </div>
    </div>;
  }

  const formatCurrency = (amount: number = 0) => {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount);
  };

  return (
    <div className="p-4 space-y-6">
      <div className="space-y-1">
        <h2 className="text-2xl font-bold tracking-tight">Overview</h2>
        <p className="text-muted-foreground text-sm">Today's summary of your shop</p>
      </div>

      <div className="grid grid-cols-1 gap-4">
        <Card className="bg-primary/10 border-primary/20 shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-sm font-medium text-primary/80">{t("salesToday")}</p>
                <p className="text-3xl font-bold text-primary">{formatCurrency(insights?.todaySales)}</p>
              </div>
              <div className="h-12 w-12 bg-primary/20 rounded-full flex items-center justify-center">
                <TrendingUp className="h-6 w-6 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-2 gap-4">
          <Card className="shadow-sm">
            <CardContent className="p-4">
              <div className="flex flex-col space-y-2">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Receipt className="h-4 w-4" />
                  <span className="text-xs font-medium">{t("expensesToday")}</span>
                </div>
                <p className="text-xl font-bold">{formatCurrency(insights?.todayExpenses)}</p>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-sm">
            <CardContent className="p-4">
              <div className="flex flex-col space-y-2">
                <div className="flex items-center gap-2 text-green-600">
                  <IndianRupee className="h-4 w-4" />
                  <span className="text-xs font-medium">{t("profitToday")}</span>
                </div>
                <p className="text-xl font-bold text-green-700">{formatCurrency(insights?.todayProfit)}</p>
              </div>
            </CardContent>
          </Card>

          <Link href="/credit">
            <Card className="shadow-sm hover:bg-muted/50 cursor-pointer transition-colors h-full">
              <CardContent className="p-4 flex flex-col justify-center h-full">
                <div className="flex flex-col space-y-2">
                  <div className="flex items-center gap-2 text-orange-600">
                    <Users className="h-4 w-4" />
                    <span className="text-xs font-medium">{t("pendingCredit")}</span>
                  </div>
                  <p className="text-xl font-bold text-orange-700">{formatCurrency(insights?.totalPendingCredit)}</p>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link href="/reminders">
            <Card className="shadow-sm hover:bg-muted/50 cursor-pointer transition-colors bg-red-50/50 border-red-100 h-full">
              <CardContent className="p-4 flex flex-col justify-center h-full">
                <div className="flex flex-col space-y-2">
                  <div className="flex items-center gap-2 text-red-600">
                    <AlertTriangle className="h-4 w-4" />
                    <span className="text-xs font-medium">Low Stock Alerts</span>
                  </div>
                  <p className="text-xl font-bold text-red-700">{insights?.lowStockCount || 0} items</p>
                </div>
              </CardContent>
            </Card>
          </Link>
        </div>
      </div>
      
      <div className="pt-4">
        <h3 className="text-lg font-semibold mb-3">Quick Actions</h3>
        <div className="grid grid-cols-2 gap-3">
          <Link href="/sell">
            <Button variant="outline" className="w-full h-12 justify-start font-medium bg-card">
              <ShoppingCart className="mr-2 h-4 w-4 text-primary" />
              New Sale
            </Button>
          </Link>
          <Link href="/buy">
            <Button variant="outline" className="w-full h-12 justify-start font-medium bg-card">
              <PackagePlus className="mr-2 h-4 w-4 text-primary" />
              Purchase Stock
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
