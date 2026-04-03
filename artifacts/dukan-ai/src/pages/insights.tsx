import { useLanguage } from "@/hooks/use-language";
import { useGetProductInsights } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Package, TrendingUp, TrendingDown, ArrowRightLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function Insights() {
  const { t } = useLanguage();

  const { data: insights, isLoading } = useGetProductInsights({
    query: {
      queryKey: ["product-insights"]
    }
  });

  if (isLoading) {
    return <div className="p-4 space-y-4">
      <div className="h-8 bg-muted animate-pulse rounded w-1/3"></div>
      <div className="h-48 bg-muted animate-pulse rounded-xl"></div>
      <div className="h-48 bg-muted animate-pulse rounded-xl"></div>
    </div>;
  }

  const { fastMovers = [], slowMovers = [], reorderList = [] } = insights || {};

  return (
    <div className="p-4 space-y-6 pb-24">
      <div className="space-y-1">
        <h2 className="text-2xl font-bold tracking-tight">{t("insights")}</h2>
        <p className="text-muted-foreground text-sm">Product performance and analytics</p>
      </div>

      <Card className="border-orange-100 shadow-sm overflow-hidden">
        <CardHeader className="bg-orange-50/50 pb-4">
          <CardTitle className="text-base flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-orange-600" />
            Fast Movers
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {fastMovers.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center p-6">No data available yet.</p>
          ) : (
            <div className="divide-y">
              {fastMovers.map((item: any) => (
                <div key={item.productId} className="flex justify-between items-center p-4">
                  <div>
                    <p className="font-medium text-sm">{item.productName}</p>
                    <p className="text-xs text-muted-foreground">Category: {item.category || "General"}</p>
                  </div>
                  <div className="text-right">
                    <Badge variant="secondary" className="bg-orange-100 text-orange-800 hover:bg-orange-100">
                      {item.totalQuantitySold} sold
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="border-blue-100 shadow-sm overflow-hidden">
        <CardHeader className="bg-blue-50/50 pb-4">
          <CardTitle className="text-base flex items-center gap-2">
            <TrendingDown className="h-5 w-5 text-blue-600" />
            Slow Movers
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {slowMovers.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center p-6">No data available yet.</p>
          ) : (
            <div className="divide-y">
              {slowMovers.map((item: any) => (
                <div key={item.productId} className="flex justify-between items-center p-4">
                  <div>
                    <p className="font-medium text-sm">{item.productName}</p>
                    <p className="text-xs text-muted-foreground">Category: {item.category || "General"}</p>
                  </div>
                  <div className="text-right">
                    <Badge variant="outline" className="bg-slate-50 text-slate-600">
                      {item.totalQuantitySold} sold
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="border-red-100 shadow-sm overflow-hidden">
        <CardHeader className="bg-red-50/50 pb-4">
          <CardTitle className="text-base flex items-center gap-2">
            <ArrowRightLeft className="h-5 w-5 text-red-600" />
            Reorder List
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {reorderList.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center p-6">Stock levels look good.</p>
          ) : (
            <div className="divide-y">
              {reorderList.map((item: any) => (
                <div key={item.productId} className="flex justify-between items-center p-4">
                  <div>
                    <p className="font-medium text-sm">{item.productName}</p>
                    <p className="text-xs text-red-600 font-medium">Stock: {item.currentStock} (Min: {item.minStockLevel})</p>
                  </div>
                  <div className="text-right">
                    <Badge variant="destructive">Needs Reorder</Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
