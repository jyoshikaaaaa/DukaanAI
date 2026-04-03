import { useLanguage } from "@/hooks/use-language";
import { useListReminders, useDismissReminder, getListRemindersQueryKey, getGetDashboardInsightsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Bell, AlertTriangle, CheckCircle2, Info, PackageX } from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";

export default function Reminders() {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: reminders = [], isLoading } = useListReminders();
  
  const dismissReminder = useDismissReminder({
    mutation: {
      onSuccess: () => {
        toast({ title: "Reminder dismissed" });
        queryClient.invalidateQueries({ queryKey: getListRemindersQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardInsightsQueryKey() });
      }
    }
  });

  const activeReminders = reminders.filter((r: any) => !r.isDismissed);

  const getSeverityIcon = (severity: string) => {
    switch(severity) {
      case 'critical': return <AlertTriangle className="h-5 w-5 text-red-600" />;
      case 'high': return <AlertTriangle className="h-5 w-5 text-orange-500" />;
      case 'medium': return <Info className="h-5 w-5 text-blue-500" />;
      default: return <Bell className="h-5 w-5 text-muted-foreground" />;
    }
  };

  const getSeverityBg = (severity: string) => {
    switch(severity) {
      case 'critical': return "bg-red-50 border-red-200";
      case 'high': return "bg-orange-50 border-orange-200";
      case 'medium': return "bg-blue-50 border-blue-200";
      default: return "bg-card border-border";
    }
  };

  if (isLoading) {
    return <div className="p-4 space-y-4">
      <div className="h-8 bg-muted animate-pulse rounded w-1/3"></div>
      <div className="space-y-3">
        {[1, 2, 3].map(i => (
          <div key={i} className="h-24 bg-muted animate-pulse rounded-xl"></div>
        ))}
      </div>
    </div>;
  }

  return (
    <div className="p-4 space-y-6 pb-24">
      <div className="space-y-1">
        <h2 className="text-2xl font-bold tracking-tight">{t("reminders")}</h2>
        <p className="text-muted-foreground text-sm">Alerts and low stock notifications</p>
      </div>

      {activeReminders.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center space-y-4">
          <div className="h-16 w-16 bg-muted rounded-full flex items-center justify-center">
            <CheckCircle2 className="h-8 w-8 text-muted-foreground" />
          </div>
          <div>
            <p className="font-medium text-lg">All caught up!</p>
            <p className="text-sm text-muted-foreground">You have no active reminders.</p>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {activeReminders.map((reminder: any) => (
            <div key={reminder.id} className={`flex items-start gap-3 p-4 rounded-xl border shadow-sm ${getSeverityBg(reminder.severity)}`}>
              <div className="mt-1 flex-shrink-0">
                {reminder.type === 'low_stock' ? <PackageX className={`h-5 w-5 ${reminder.severity === 'critical' ? 'text-red-600' : 'text-orange-500'}`} /> : getSeverityIcon(reminder.severity)}
              </div>
              <div className="flex-1 space-y-1">
                <div className="flex justify-between items-start">
                  <h4 className="font-semibold text-sm">{reminder.title}</h4>
                  <span className="text-[10px] text-muted-foreground whitespace-nowrap ml-2">
                    {format(new Date(reminder.createdAt), "MMM d")}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground">{reminder.message}</p>
                <div className="pt-2 flex justify-end">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="h-8 text-xs bg-background/50 hover:bg-background"
                    onClick={() => dismissReminder.mutate({ id: reminder.id })}
                    disabled={dismissReminder.isPending}
                  >
                    Dismiss
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
