import { useState, useMemo } from "react";
import { useLanguage } from "@/hooks/use-language";
import { useVoice } from "@/hooks/use-voice";
import { 
  useListProducts, 
  useListCustomers, 
  useCreateSale,
  getListSalesQueryKey,
  getListProductsQueryKey,
  getListCustomersQueryKey,
  getGetDashboardInsightsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter } from "@/components/ui/sheet";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Mic, Plus, Minus, ShoppingCart, IndianRupee, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";

export default function Sell() {
  const { t } = useLanguage();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { startListening, isListening, transcript } = useVoice();
  
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<any[]>([]);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  
  const [paymentMode, setPaymentMode] = useState<"cash" | "upi" | "credit">("cash");
  const [customerId, setCustomerId] = useState<string>("none");
  const [customerName, setCustomerName] = useState(""); // if new customer or credit

  const { data: products = [] } = useListProducts({
    query: {
      queryKey: getListProductsQueryKey({ search: search || undefined })
    }
  });

  const { data: customers = [] } = useListCustomers();

  const createSale = useCreateSale({
    mutation: {
      onSuccess: () => {
        toast({ title: "Sale completed!" });
        setCart([]);
        setIsCheckoutOpen(false);
        setSearch("");
        queryClient.invalidateQueries({ queryKey: getListSalesQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardInsightsQueryKey() });
        if (paymentMode === 'credit') {
          queryClient.invalidateQueries({ queryKey: getListCustomersQueryKey() });
        }
      }
    }
  });

  const addToCart = (product: any) => {
    setCart(prev => {
      const existing = prev.find(item => item.productId === product.id);
      if (existing) {
        return prev.map(item => item.productId === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { 
        productId: product.id, 
        productName: product.name, 
        pricePerUnit: product.sellingPrice, 
        quantity: 1,
        unit: product.unit 
      }];
    });
  };

  const updateQuantity = (productId: number, delta: number) => {
    setCart(prev => prev.map(item => {
      if (item.productId === productId) {
        const newQ = item.quantity + delta;
        return newQ > 0 ? { ...item, quantity: newQ } : item;
      }
      return item;
    }));
  };

  const removeFromCart = (productId: number) => {
    setCart(prev => prev.filter(item => item.productId !== productId));
  };

  const totalAmount = useMemo(() => cart.reduce((sum, item) => sum + (item.pricePerUnit * item.quantity), 0), [cart]);

  const handleCheckout = () => {
    if (cart.length === 0) return;

    createSale.mutate({
      data: {
        items: cart.map(item => ({
          productId: item.productId,
          quantity: item.quantity,
          pricePerUnit: item.pricePerUnit
        })),
        paymentMode: paymentMode,
        paidAmount: paymentMode === 'credit' ? 0 : totalAmount,
        customerId: customerId !== 'none' ? Number(customerId) : undefined,
        customerName: customerId === 'none' && customerName ? customerName : undefined,
        voiceInput: transcript || undefined
      }
    });
  };

  const formatCurrency = (amt: number) => {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amt);
  };

  return (
    <div className="flex flex-col h-[calc(100dvh-4rem)]">
      <div className="p-4 bg-background sticky top-0 z-10 border-b">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search product..." 
              className="pl-9 h-12 bg-muted/50 border-transparent focus-visible:bg-background"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Button variant="outline" size="icon" className={`h-12 w-12 shrink-0 ${isListening ? "text-red-500 animate-pulse bg-red-50 border-red-200" : ""}`} onClick={startListening}>
            <Mic className="h-5 w-5" />
          </Button>
        </div>
        {transcript && (
          <p className="text-xs text-muted-foreground mt-2 italic">Heard: "{transcript}"</p>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3 pb-32">
        {products.length === 0 && search && (
          <div className="text-center py-10 text-muted-foreground">No products found</div>
        )}
        
        <div className="grid grid-cols-2 gap-3">
          {products.map((product: any) => {
            const cartItem = cart.find(c => c.productId === product.id);
            return (
              <div key={product.id} className="bg-card border rounded-xl p-3 flex flex-col justify-between shadow-sm active:scale-95 transition-transform" onClick={() => !cartItem && addToCart(product)}>
                <div>
                  <p className="font-semibold text-sm line-clamp-2 leading-tight h-10">{product.name}</p>
                  <p className="text-primary font-bold mt-1">{formatCurrency(product.sellingPrice)}</p>
                  <p className="text-[10px] text-muted-foreground mt-1">Stock: {product.currentStock}</p>
                </div>
                <div className="mt-3">
                  {cartItem ? (
                    <div className="flex items-center justify-between bg-primary/10 rounded-lg p-1" onClick={(e) => e.stopPropagation()}>
                      <Button variant="ghost" size="icon" className="h-8 w-8 rounded-md" onClick={() => updateQuantity(product.id, -1)}>
                        <Minus className="h-4 w-4" />
                      </Button>
                      <span className="font-bold text-sm">{cartItem.quantity}</span>
                      <Button variant="ghost" size="icon" className="h-8 w-8 rounded-md" onClick={() => updateQuantity(product.id, 1)}>
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                  ) : (
                    <Button variant="secondary" className="w-full h-10 bg-primary/5 hover:bg-primary/10 text-primary">
                      Add
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {cart.length > 0 && (
        <div className="fixed bottom-16 w-full max-w-md p-4 bg-background border-t shadow-[0_-10px_15px_-3px_rgb(0,0,0,0.1)] z-20">
          <Button className="w-full h-14 text-lg shadow-lg" onClick={() => setIsCheckoutOpen(true)}>
            <ShoppingCart className="mr-2 h-5 w-5" />
            Checkout • {formatCurrency(totalAmount)}
            <Badge variant="secondary" className="ml-auto bg-white/20 hover:bg-white/20 text-white border-none">
              {cart.length} items
            </Badge>
          </Button>
        </div>
      )}

      <Sheet open={isCheckoutOpen} onOpenChange={setIsCheckoutOpen}>
        <SheetContent side="bottom" className="h-[90vh] rounded-t-3xl sm:max-w-md mx-auto p-0 flex flex-col">
          <div className="p-4 border-b bg-card rounded-t-3xl shrink-0">
            <SheetHeader>
              <SheetTitle>Checkout Summary</SheetTitle>
            </SheetHeader>
            <div className="mt-4 flex items-center justify-between">
              <span className="text-muted-foreground font-medium">Total Amount</span>
              <span className="text-3xl font-bold text-primary">{formatCurrency(totalAmount)}</span>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-6">
            <div className="space-y-4">
              <h4 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground">Payment Mode</h4>
              <div className="grid grid-cols-3 gap-2">
                {['cash', 'upi', 'credit'].map((mode) => (
                  <Button 
                    key={mode}
                    variant={paymentMode === mode ? "default" : "outline"}
                    className={`h-12 capitalize ${paymentMode === mode ? "shadow-md ring-2 ring-primary ring-offset-2 ring-offset-background" : ""}`}
                    onClick={() => setPaymentMode(mode as any)}
                  >
                    {mode}
                  </Button>
                ))}
              </div>
            </div>

            {paymentMode === 'credit' && (
              <div className="space-y-4 animate-in fade-in slide-in-from-top-2 p-4 bg-orange-50 rounded-xl border border-orange-100">
                <div className="space-y-2">
                  <Label>Select Customer</Label>
                  <Select value={customerId} onValueChange={setCustomerId}>
                    <SelectTrigger className="bg-background">
                      <SelectValue placeholder="Choose existing customer" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">-- New Customer --</SelectItem>
                      {customers.map((c: any) => (
                        <SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                {customerId === 'none' && (
                  <div className="space-y-2">
                    <Label>New Customer Name</Label>
                    <Input value={customerName} onChange={e => setCustomerName(e.target.value)} placeholder="Enter name" className="bg-background" />
                  </div>
                )}
              </div>
            )}

            <div className="space-y-3">
              <h4 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground">Cart Items</h4>
              {cart.map((item, idx) => (
                <div key={idx} className="flex justify-between items-center bg-muted/30 p-2 rounded-lg">
                  <div className="flex-1">
                    <p className="font-medium text-sm">{item.productName}</p>
                    <p className="text-xs text-muted-foreground">{item.quantity} x {formatCurrency(item.pricePerUnit)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-semibold">{formatCurrency(item.quantity * item.pricePerUnit)}</span>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={() => removeFromCart(item.productId)}>
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="p-4 border-t bg-background shrink-0">
            <Button 
              className="w-full h-14 text-lg" 
              onClick={handleCheckout} 
              disabled={createSale.isPending || (paymentMode === 'credit' && customerId === 'none' && !customerName)}
            >
              {createSale.isPending ? "Processing..." : "Complete Sale"}
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
