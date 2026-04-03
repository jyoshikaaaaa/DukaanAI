import { useState } from "react";
import { useLanguage } from "@/hooks/use-language";
import { 
  useListCustomers, 
  useCreateCustomer,
  useCreateCreditEntry,
  useRepayCreditEntry,
  useListCreditEntries,
  getListCustomersQueryKey,
  getListCreditEntriesQueryKey,
  getGetDashboardInsightsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Search, Plus, UserPlus, Phone, IndianRupee, ArrowDownToLine, ArrowUpFromLine } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";

export default function Credit() {
  const { t } = useLanguage();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);
  const [isAddCustomerOpen, setIsAddCustomerOpen] = useState(false);
  const [isCreditDrawerOpen, setIsCreditDrawerOpen] = useState(false);
  
  // New Customer Form
  const [newCustomerName, setNewCustomerName] = useState("");
  const [newCustomerPhone, setNewCustomerPhone] = useState("");

  // Transaction Forms
  const [txAmount, setTxAmount] = useState("");
  const [txDesc, setTxDesc] = useState("");

  const { data: customers = [] } = useListCustomers({
    query: {
      queryKey: getListCustomersQueryKey({ search: search || undefined })
    }
  });

  const { data: customerEntries = [] } = useListCreditEntries(
    { customerId: selectedCustomer?.id },
    {
      query: {
        enabled: !!selectedCustomer?.id,
        queryKey: getListCreditEntriesQueryKey({ customerId: selectedCustomer?.id })
      }
    }
  );

  const createCustomer = useCreateCustomer({
    mutation: {
      onSuccess: (data) => {
        toast({ title: "Customer created successfully" });
        setNewCustomerName("");
        setNewCustomerPhone("");
        setIsAddCustomerOpen(false);
        queryClient.invalidateQueries({ queryKey: getListCustomersQueryKey() });
        // Auto-select and open credit drawer
        setSelectedCustomer(data);
        setIsCreditDrawerOpen(true);
      }
    }
  });

  const createCredit = useCreateCreditEntry({
    mutation: {
      onSuccess: () => {
        toast({ title: "Credit added successfully" });
        setTxAmount("");
        setTxDesc("");
        queryClient.invalidateQueries({ queryKey: getListCustomersQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListCreditEntriesQueryKey({ customerId: selectedCustomer?.id }) });
        queryClient.invalidateQueries({ queryKey: getGetDashboardInsightsQueryKey() });
      }
    }
  });

  const repayCredit = useRepayCreditEntry({
    mutation: {
      onSuccess: () => {
        toast({ title: "Payment received successfully" });
        setTxAmount("");
        queryClient.invalidateQueries({ queryKey: getListCustomersQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListCreditEntriesQueryKey({ customerId: selectedCustomer?.id }) });
        queryClient.invalidateQueries({ queryKey: getGetDashboardInsightsQueryKey() });
      }
    }
  });

  const formatCurrency = (amt: number) => {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amt);
  };

  const handleAddCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustomerName) return;
    createCustomer.mutate({
      data: { name: newCustomerName, phone: newCustomerPhone || undefined }
    });
  };

  const handleAddCredit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!txAmount || isNaN(Number(txAmount)) || !selectedCustomer) return;
    createCredit.mutate({
      data: {
        customerId: selectedCustomer.id,
        amount: Number(txAmount),
        description: txDesc || "Added credit",
      }
    });
  };

  const handleReceivePayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!txAmount || isNaN(Number(txAmount)) || !selectedCustomer) return;
    
    // We need an entry ID to repay against in the API schema, but let's just use the first pending entry 
    // or realistically the API takes creditEntryId for repayment. 
    // Let's assume we just add it by paying against the customer via some means, or we need to find pending entries.
    // Looking at API: useRepayCreditEntry(id: number, data: RepayCreditBody)
    const pendingEntry = customerEntries.find((e: any) => e.status === "pending");
    if (!pendingEntry) {
      toast({ title: "No pending credit to repay", variant: "destructive" });
      return;
    }
    
    repayCredit.mutate({
      id: pendingEntry.id,
      data: { amount: Number(txAmount) }
    });
  };

  return (
    <div className="p-4 space-y-6 pb-24">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold tracking-tight">{t("credit")}</h2>
          <p className="text-muted-foreground text-sm">Manage customer balances</p>
        </div>
        
        <Dialog open={isAddCustomerOpen} onOpenChange={setIsAddCustomerOpen}>
          <DialogTrigger asChild>
            <Button size="icon" className="rounded-full shadow-md"><UserPlus className="h-5 w-5" /></Button>
          </DialogTrigger>
          <DialogContent className="max-w-[360px] rounded-xl">
            <DialogHeader>
              <DialogTitle>Add Customer</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleAddCustomer} className="space-y-4">
              <div className="space-y-2">
                <Label>Customer Name *</Label>
                <Input value={newCustomerName} onChange={e => setNewCustomerName(e.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label>Phone Number</Label>
                <Input type="tel" value={newCustomerPhone} onChange={e => setNewCustomerPhone(e.target.value)} />
              </div>
              <Button type="submit" className="w-full" disabled={createCustomer.isPending}>Save Customer</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input 
          placeholder="Search customers..." 
          className="pl-9 h-12 bg-card"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="space-y-3">
        {customers.length === 0 ? (
          <div className="text-center py-10 bg-card rounded-xl border border-dashed">
            <p className="text-muted-foreground text-sm">No customers found</p>
          </div>
        ) : (
          customers.map((customer: any) => (
            <div 
              key={customer.id} 
              className="flex items-center justify-between p-4 bg-card rounded-xl border shadow-sm active:bg-muted/50 transition-colors cursor-pointer"
              onClick={() => {
                setSelectedCustomer(customer);
                setIsCreditDrawerOpen(true);
              }}
            >
              <div className="space-y-1">
                <p className="font-semibold">{customer.name}</p>
                {customer.phone && (
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <Phone className="h-3 w-3" /> {customer.phone}
                  </p>
                )}
              </div>
              <div className="text-right">
                <p className={`font-bold ${customer.pendingBalance > 0 ? "text-orange-600" : "text-muted-foreground"}`}>
                  {formatCurrency(customer.pendingBalance)}
                </p>
                {customer.pendingBalance > 0 && <span className="text-[10px] text-muted-foreground">Pending</span>}
              </div>
            </div>
          ))
        )}
      </div>

      <Sheet open={isCreditDrawerOpen} onOpenChange={setIsCreditDrawerOpen}>
        <SheetContent side="bottom" className="h-[85vh] rounded-t-3xl sm:max-w-md mx-auto p-0 flex flex-col">
          {selectedCustomer && (
            <>
              <div className="p-6 pb-4 border-b bg-orange-50/30 rounded-t-3xl">
                <SheetHeader>
                  <SheetTitle className="text-left">{selectedCustomer.name}</SheetTitle>
                </SheetHeader>
                <div className="mt-4 flex items-center justify-between bg-card p-4 rounded-xl border shadow-sm">
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Pending Balance</p>
                    <p className="text-3xl font-bold text-orange-600">{formatCurrency(selectedCustomer.pendingBalance)}</p>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-3 mt-4">
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button className="w-full bg-red-50 text-red-700 hover:bg-red-100 border border-red-200" variant="outline">
                        <ArrowDownToLine className="mr-2 h-4 w-4" /> Add Credit
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-[360px] rounded-xl">
                      <DialogHeader><DialogTitle>Add Credit (Udhaar)</DialogTitle></DialogHeader>
                      <form onSubmit={handleAddCredit} className="space-y-4">
                        <div className="space-y-2">
                          <Label>Amount (₹)</Label>
                          <Input type="number" value={txAmount} onChange={e => setTxAmount(e.target.value)} required />
                        </div>
                        <div className="space-y-2">
                          <Label>Description</Label>
                          <Input value={txDesc} onChange={e => setTxDesc(e.target.value)} placeholder="e.g. Groceries" />
                        </div>
                        <Button type="submit" className="w-full" disabled={createCredit.isPending}>Add Credit</Button>
                      </form>
                    </DialogContent>
                  </Dialog>

                  <Dialog>
                    <DialogTrigger asChild>
                      <Button className="w-full bg-green-50 text-green-700 hover:bg-green-100 border border-green-200" variant="outline">
                        <ArrowUpFromLine className="mr-2 h-4 w-4" /> Receive Pay
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-[360px] rounded-xl">
                      <DialogHeader><DialogTitle>Receive Payment</DialogTitle></DialogHeader>
                      <form onSubmit={handleReceivePayment} className="space-y-4">
                        <div className="space-y-2">
                          <Label>Amount Received (₹)</Label>
                          <Input type="number" value={txAmount} onChange={e => setTxAmount(e.target.value)} required />
                        </div>
                        <Button type="submit" className="w-full" disabled={repayCredit.isPending}>Record Payment</Button>
                      </form>
                    </DialogContent>
                  </Dialog>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-muted/20">
                <h4 className="font-semibold text-sm text-muted-foreground px-2">Transaction History</h4>
                <div className="space-y-3">
                  {customerEntries.length === 0 ? (
                    <p className="text-center text-sm text-muted-foreground py-8">No transactions yet</p>
                  ) : (
                    customerEntries.map((entry: any) => (
                      <div key={entry.id} className="bg-card p-3 rounded-lg border shadow-sm flex items-center justify-between">
                        <div>
                          <p className="font-medium text-sm">{entry.description || "Credit Entry"}</p>
                          <p className="text-[10px] text-muted-foreground">{format(new Date(entry.createdAt), "PPp")}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-red-600">{formatCurrency(entry.amount)}</p>
                          {entry.paidAmount > 0 && <p className="text-xs text-green-600 font-medium">Paid: {formatCurrency(entry.paidAmount)}</p>}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
