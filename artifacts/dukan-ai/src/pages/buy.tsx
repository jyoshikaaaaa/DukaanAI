import { useState, useMemo } from "react";
import { useLanguage } from "@/hooks/use-language";
import { useVoice } from "@/hooks/use-voice";
import { 
  useListProducts, 
  useCreatePurchase,
  getListPurchasesQueryKey,
  getListProductsQueryKey,
  getGetDashboardInsightsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Search, Mic, Plus, Minus, PackagePlus, FileText, User } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";

export default function Buy() {
  const { t } = useLanguage();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { startListening, isListening, transcript } = useVoice();
  
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<any[]>([]);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  
  const [supplierName, setSupplierName] = useState("");
  const [invoiceNumber, setInvoiceNumber] = useState("");

  const { data: products = [] } = useListProducts({
    query: {
      queryKey: getListProductsQueryKey({ search: search || undefined })
    }
  });

  const createPurchase = useCreatePurchase({
    mutation: {
      onSuccess: () => {
        toast({ title: "Purchase recorded!" });
        setCart([]);
        setIsCheckoutOpen(false);
        setSearch("");
        setSupplierName("");
        setInvoiceNumber("");
        queryClient.invalidateQueries({ queryKey: getListPurchasesQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardInsightsQueryKey() });
      }
    }
  });

  const handleAddCustomToCart = () => {
    if (!search) return;
    // Add new product placeholder to cart
    setCart(prev => [...prev, {
      isNew: true,
      productName: search,
      quantity: 1,
      costPerUnit: 0,
      sellingPrice: 0,
    }]);
    setSearch("");
  };

  const addToCart = (product: any) => {
    setCart(prev => {
      const existing = prev.find(item => !item.isNew && item.productId === product.id);
      if (existing) {
        return prev.map(item => (!item.isNew && item.productId === product.id) ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { 
        isNew: false,
        productId: product.id, 
        productName: product.name, 
        costPerUnit: product.costPrice || 0, 
        quantity: 1,
      }];
    });
  };

  const updateCartItem = (index: number, field: string, value: any) => {
    setCart(prev => {
      const newCart = [...prev];
      newCart[index] = { ...newCart[index], [field]: value };
      return newCart;
    });
  };

  const removeFromCart = (index: number) => {
    setCart(prev => prev.filter((_, i) => i !== index));
  };

  const totalAmount = useMemo(() => cart.reduce((sum, item) => sum + (Number(item.costPerUnit) * Number(item.quantity)), 0), [cart]);

  const handleCheckout = () => {
    if (cart.length === 0) return;

    createPurchase.mutate({
      data: {
        items: cart.map(item => ({
          productId: item.productId,
          productName: item.isNew ? item.productName : undefined,
          quantity: Number(item.quantity),
          costPerUnit: Number(item.costPerUnit),
          sellingPrice: item.isNew ? Number(item.sellingPrice) : undefined,
          unit: item.isNew ? "pieces" : undefined, // default for newly created inline
        })),
        supplierName: supplierName || undefined,
        invoiceNumber: invoiceNumber || undefined,
        voiceInput: transcript || undefined,
        createNewProducts: true
      }
    });
  };

  const formatCurrency = (amt: number) => {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amt);
  };

  return (
    <div className="flex flex-col h-[calc(100dvh-4rem)] bg-muted/10">
      <div className="p-4 bg-background sticky top-0 z-10 border-b space-y-3 shadow-sm">
        <div className="space-y-1">
          <h2 className="text-xl font-bold tracking-tight">{t("buy")}</h2>
          <p className="text-muted-foreground text-xs">Add stock & record purchases</p>
        </div>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search or type new product name..." 
              className="pl-9 h-12"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Button variant="outline" size="icon" className={`h-12 w-12 shrink-0 ${isListening ? "text-red-500 animate-pulse bg-red-50 border-red-200" : ""}`} onClick={startListening}>
            <Mic className="h-5 w-5" />
          </Button>
        </div>
        {search && products.length === 0 && (
          <div className="pt-2 animate-in fade-in slide-in-from-top-2">
            <Button className="w-full bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200" variant="outline" onClick={handleAddCustomToCart}>
              <Plus className="mr-2 h-4 w-4" /> Add "{search}" as new product
            </Button>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3 pb-32">
        {products.length > 0 && search && (
          <div className="mb-4">
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Existing Products</h4>
            <div className="grid grid-cols-1 gap-2">
              {products.map((product: any) => (
                <div key={product.id} className="bg-card border rounded-xl p-3 flex justify-between items-center shadow-sm" onClick={() => addToCart(product)}>
                  <div>
                    <p className="font-semibold text-sm">{product.name}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">Current Stock: {product.currentStock}</p>
                  </div>
                  <Button variant="secondary" size="sm" className="h-8">Add</Button>
                </div>
              ))}
            </div>
          </div>
        )}

        {cart.length > 0 && (
          <div className="space-y-3 mt-4">
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Purchase Cart</h4>
            {cart.map((item, idx) => (
              <div key={idx} className={`bg-card border rounded-xl p-4 shadow-sm space-y-3 ${item.isNew ? 'border-blue-200 bg-blue-50/30' : ''}`}>
                <div className="flex justify-between items-start">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-sm">{item.productName}</p>
                      {item.isNew && <Badge variant="secondary" className="text-[10px] h-5 bg-blue-100 text-blue-800 border-none">New</Badge>}
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground hover:text-destructive" onClick={() => removeFromCart(idx)}>
                    <Minus className="h-4 w-4" />
                  </Button>
                </div>
                
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Quantity</Label>
                    <Input type="number" className="h-9 text-sm" value={item.quantity} onChange={(e) => updateCartItem(idx, 'quantity', e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Cost/Unit (₹)</Label>
                    <Input type="number" className="h-9 text-sm" value={item.costPerUnit} onChange={(e) => updateCartItem(idx, 'costPerUnit', e.target.value)} />
                  </div>
                  {item.isNew && (
                    <div className="space-y-1.5 col-span-2">
                      <Label className="text-xs text-blue-700">Selling Price (₹) *required for new</Label>
                      <Input type="number" className="h-9 text-sm border-blue-200" value={item.sellingPrice} onChange={(e) => updateCartItem(idx, 'sellingPrice', e.target.value)} placeholder="At what price will you sell?" />
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {cart.length > 0 && (
        <div className="fixed bottom-16 w-full max-w-md p-4 bg-background border-t shadow-[0_-10px_15px_-3px_rgb(0,0,0,0.1)] z-20">
          <Button className="w-full h-14 text-lg shadow-lg" onClick={() => setIsCheckoutOpen(true)}>
            <PackagePlus className="mr-2 h-5 w-5" />
            Review & Save • {formatCurrency(totalAmount)}
          </Button>
        </div>
      )}

      <Sheet open={isCheckoutOpen} onOpenChange={setIsCheckoutOpen}>
        <SheetContent side="bottom" className="h-[80vh] rounded-t-3xl sm:max-w-md mx-auto p-0 flex flex-col">
          <div className="p-4 border-b bg-card rounded-t-3xl shrink-0">
            <SheetHeader>
              <SheetTitle>Save Purchase</SheetTitle>
            </SheetHeader>
            <div className="mt-4 flex items-center justify-between">
              <span className="text-muted-foreground font-medium">Total Bill</span>
              <span className="text-3xl font-bold text-primary">{formatCurrency(totalAmount)}</span>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-6">
            <div className="space-y-4">
              <h4 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground">Supplier Details (Optional)</h4>
              
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center shrink-0">
                    <User className="h-5 w-5 text-muted-foreground" />
                  </div>
                  <Input value={supplierName} onChange={e => setSupplierName(e.target.value)} placeholder="Supplier Name" className="h-12 bg-muted/50" />
                </div>
                
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center shrink-0">
                    <FileText className="h-5 w-5 text-muted-foreground" />
                  </div>
                  <Input value={invoiceNumber} onChange={e => setInvoiceNumber(e.target.value)} placeholder="Bill / Invoice Number" className="h-12 bg-muted/50" />
                </div>
              </div>
            </div>

            <div className="space-y-2 bg-muted/30 p-3 rounded-xl">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Total Items</span>
                <span className="font-medium">{cart.length}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">New Products</span>
                <span className="font-medium text-blue-600">{cart.filter(c => c.isNew).length}</span>
              </div>
            </div>
          </div>

          <div className="p-4 border-t bg-background shrink-0">
            <Button 
              className="w-full h-14 text-lg" 
              onClick={handleCheckout} 
              disabled={createPurchase.isPending || cart.some(c => c.isNew && (!c.sellingPrice || Number(c.sellingPrice) <= 0))}
            >
              {createPurchase.isPending ? "Saving..." : "Save Purchase"}
            </Button>
            {cart.some(c => c.isNew && (!c.sellingPrice || Number(c.sellingPrice) <= 0)) && (
              <p className="text-xs text-red-500 text-center mt-2">Please set selling price for all new products.</p>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
