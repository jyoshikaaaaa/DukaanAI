import { useState } from "react";
import { useLanguage } from "@/hooks/use-language";
import { useListProducts, useCreateProduct, useUpdateProduct, useDeleteProduct, getListProductsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Plus, Edit2, Trash2, Package } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";

export default function Inventory() {
  const { t } = useLanguage();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const [search, setSearch] = useState("");

  const { data: products = [], isLoading } = useListProducts({
    query: {
      queryKey: getListProductsQueryKey({ search: search || undefined })
    }
  });

  const deleteProduct = useDeleteProduct({
    mutation: {
      onSuccess: () => {
        toast({ title: "Product deleted" });
        queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
      }
    }
  });

  const formatCurrency = (amt: number) => {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amt);
  };

  return (
    <div className="p-4 space-y-6 pb-24">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold tracking-tight">{t("stock")}</h2>
          <p className="text-muted-foreground text-sm">Manage inventory</p>
        </div>
        <Link href="/inventory/add">
          <Button size="icon" className="rounded-full shadow-md"><Plus className="h-5 w-5" /></Button>
        </Link>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input 
          placeholder="Search products..." 
          className="pl-9 h-12 bg-card"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1,2,3].map(i => <div key={i} className="h-20 bg-muted animate-pulse rounded-xl"></div>)}
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-12 bg-card rounded-xl border border-dashed">
          <Package className="h-12 w-12 mx-auto text-muted-foreground opacity-50 mb-3" />
          <p className="text-muted-foreground text-sm">No products found</p>
          <Button variant="link" onClick={() => setLocation("/inventory/add")}>Add your first product</Button>
        </div>
      ) : (
        <div className="space-y-3">
          {products.map((product: any) => (
            <div key={product.id} className="flex items-center gap-3 p-3 bg-card rounded-xl border shadow-sm">
              <div className="h-12 w-12 bg-primary/10 rounded-lg flex items-center justify-center flex-shrink-0 overflow-hidden">
                {product.imageUrl ? (
                  <img src={product.imageUrl} alt={product.name} className="h-full w-full object-cover" />
                ) : (
                  <Package className="h-6 w-6 text-primary" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex justify-between">
                  <p className="font-semibold text-sm truncate">{product.name}</p>
                  <p className="font-bold text-sm text-primary">{formatCurrency(product.sellingPrice)}</p>
                </div>
                <div className="flex justify-between mt-1 items-center">
                  <p className="text-xs text-muted-foreground">
                    Stock: <span className={`font-medium ${product.currentStock <= product.minStockLevel ? 'text-red-600' : 'text-foreground'}`}>{product.currentStock} {product.unit === 'custom' ? product.customUnit : product.unit}</span>
                  </p>
                  <div className="flex items-center gap-2">
                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setLocation(`/inventory/add?id=${product.id}`)}>
                      <Edit2 className="h-3 w-3" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => deleteProduct.mutate({ id: product.id })}>
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
