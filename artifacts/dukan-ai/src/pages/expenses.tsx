import { useState } from "react";
import { useLanguage } from "@/hooks/use-language";
import { useVoice } from "@/hooks/use-voice";
import { 
  useListExpenses, 
  useCreateExpense, 
  useDeleteExpense,
  useGetExpenseSummary,
  getListExpensesQueryKey,
  getGetDashboardInsightsQueryKey,
  getGetExpenseSummaryQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Mic, Trash2, Plus, Receipt } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

export default function Expenses() {
  const { t } = useLanguage();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { startListening, isListening, transcript } = useVoice();
  
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("miscellaneous");
  const [description, setDescription] = useState("");

  const { data: expenses = [] } = useListExpenses();
  const { data: todaySummary } = useGetExpenseSummary({ period: "day" });
  
  const createExpense = useCreateExpense({
    mutation: {
      onSuccess: () => {
        toast({ title: "Expense added successfully" });
        setAmount("");
        setDescription("");
        queryClient.invalidateQueries({ queryKey: getListExpensesQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetExpenseSummaryQueryKey({ period: "day" }) });
        queryClient.invalidateQueries({ queryKey: getGetDashboardInsightsQueryKey() });
      }
    }
  });

  const deleteExpense = useDeleteExpense({
    mutation: {
      onSuccess: () => {
        toast({ title: "Expense deleted" });
        queryClient.invalidateQueries({ queryKey: getListExpensesQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetExpenseSummaryQueryKey({ period: "day" }) });
        queryClient.invalidateQueries({ queryKey: getGetDashboardInsightsQueryKey() });
      }
    }
  });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || isNaN(Number(amount))) return;
    createExpense.mutate({
      data: {
        amount: Number(amount),
        category,
        description: description || transcript,
        voiceInput: transcript || undefined
      }
    });
  };

  const formatCurrency = (amt: number) => {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amt);
  };

  return (
    <div className="p-4 space-y-6 pb-24">
      <div className="space-y-1">
        <h2 className="text-2xl font-bold tracking-tight">{t("expenses")}</h2>
        <p className="text-muted-foreground text-sm">Manage your shop expenses</p>
      </div>

      <Card className="bg-primary/10 border-primary/20 shadow-sm">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-sm font-medium text-primary/80">{t("expensesToday")}</p>
              <p className="text-3xl font-bold text-primary">{formatCurrency(todaySummary?.totalExpenses || 0)}</p>
            </div>
            <div className="h-12 w-12 bg-primary/20 rounded-full flex items-center justify-center">
              <Receipt className="h-6 w-6 text-primary" />
            </div>
          </div>
        </CardContent>
      </Card>

      <form onSubmit={handleAdd} className="space-y-4 bg-card p-4 rounded-xl border shadow-sm">
        <div className="space-y-2">
          <Label>Amount</Label>
          <Input 
            type="number" 
            placeholder="0" 
            value={amount} 
            onChange={(e) => setAmount(e.target.value)}
            required
          />
        </div>
        <div className="space-y-2">
          <Label>Category</Label>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="rent">Rent</SelectItem>
              <SelectItem value="electricity">Electricity</SelectItem>
              <SelectItem value="transport">Transport</SelectItem>
              <SelectItem value="wages">Wages</SelectItem>
              <SelectItem value="miscellaneous">Miscellaneous</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Description</Label>
          <div className="flex gap-2">
            <Input 
              value={description || transcript} 
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Tea for workers"
            />
            <Button type="button" variant="outline" size="icon" onClick={startListening} className={isListening ? "text-red-500 animate-pulse bg-red-50 border-red-200" : ""}>
              <Mic className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <Button type="submit" className="w-full" disabled={createExpense.isPending}>
          <Plus className="mr-2 h-4 w-4" /> Add Expense
        </Button>
      </form>

      <div className="space-y-4">
        <h3 className="font-semibold">Recent Expenses</h3>
        <div className="space-y-3">
          {expenses.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">No expenses found.</p>
          ) : (
            expenses.map((expense: any) => (
              <div key={expense.id} className="flex items-center justify-between p-3 bg-card rounded-lg border">
                <div>
                  <p className="font-medium">{formatCurrency(expense.amount)}</p>
                  <p className="text-xs text-muted-foreground capitalize">{expense.category} • {expense.description || "No description"}</p>
                  <p className="text-[10px] text-muted-foreground">{format(new Date(expense.createdAt), "PPp")}</p>
                </div>
                <Button variant="ghost" size="icon" className="text-destructive h-8 w-8 hover:bg-destructive/10 hover:text-destructive" onClick={() => deleteExpense.mutate({ id: expense.id })}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
