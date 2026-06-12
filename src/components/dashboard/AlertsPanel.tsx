import { useState } from 'react';
import { AlertTriangle, AlertCircle, X, ChevronRight, Bell, ChevronDown } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { Alert } from '@/types/order';
import { cn } from '@/lib/utils';
import { format, parseISO } from 'date-fns';

interface AlertsPanelProps {
  alerts: Alert[];
  onDismiss?: (alertId: string) => void;
  onViewOrder?: (poNumber: string) => void;
}

export const AlertsPanel = ({ alerts, onDismiss, onViewOrder }: AlertsPanelProps) => {
  const [isOpen, setIsOpen] = useState(true);
  const getAlertIcon = (type: Alert['type']) => {
    switch (type) {
      case 'price_mismatch':
      case 'overdue':
        return <AlertTriangle className="h-4 w-4" />;
      default:
        return <AlertCircle className="h-4 w-4" />;
    }
  };

  const getAlertStyles = (severity: Alert['severity']) => {
    return severity === 'critical'
      ? 'border-destructive/30 bg-gradient-to-r from-destructive/10 to-destructive/5 hover:from-destructive/15 hover:to-destructive/10'
      : 'border-warning/30 bg-gradient-to-r from-warning/10 to-warning/5 hover:from-warning/15 hover:to-warning/10';
  };

  const getIconStyles = (severity: Alert['severity']) => {
    return severity === 'critical' ? 'text-destructive' : 'text-warning';
  };

  if (alerts.length === 0) {
    return (
      <Card className="border-border/50">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <Bell className="h-4 w-4 text-muted-foreground" />
            Alerts
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
            <div className="h-12 w-12 rounded-full bg-success/10 flex items-center justify-center mb-3">
              <Bell className="h-6 w-6 text-success" />
            </div>
            <p className="text-sm font-medium">All clear!</p>
            <p className="text-xs">No active alerts at the moment</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
    <Card className="border-border/50 overflow-hidden">
        <CollapsibleTrigger asChild>
          <CardHeader className="pb-3 bg-gradient-to-r from-destructive/5 to-warning/5 cursor-pointer hover:from-destructive/10 hover:to-warning/10 transition-colors">
        <CardTitle className="text-base font-semibold flex flex-wrap items-center gap-2 w-full">
          <AlertTriangle className="h-4 w-4 text-destructive animate-pulse shrink-0" />
          <span className="shrink-0">Active Alerts</span>
          <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-destructive text-destructive-foreground shrink-0">
            {alerts.filter(a => a.severity === 'critical').length} critical
          </span>
          <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-warning text-warning-foreground shrink-0">
            {alerts.filter(a => a.severity === 'warning').length} warning
          </span>
              <ChevronDown className={cn(
                "h-4 w-4 ml-auto text-muted-foreground transition-transform duration-200 shrink-0",
                isOpen && "rotate-180"
              )} />
        </CardTitle>
      </CardHeader>
        </CollapsibleTrigger>
        <CollapsibleContent>
      <CardContent className="p-4">
        <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {alerts.map((alert, index) => (
            <div
              key={alert.id}
              className={cn(
                'rounded-xl border p-4 animate-slide-up transition-all duration-300 hover:shadow-md',
                getAlertStyles(alert.severity)
              )}
              style={{ animationDelay: `${index * 50}ms` }}
            >
              <div className="flex items-start gap-3">
                <div className={cn('mt-0.5 p-2 rounded-lg bg-background/50', getIconStyles(alert.severity))}>
                  {getAlertIcon(alert.type)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-xs font-semibold">
                      {alert.poNumber}
                    </span>
                    {onDismiss && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-5 w-5 -mr-1 hover:bg-background/50"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDismiss(alert.id);
                            }}
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mb-2">{alert.clientName}</p>
                  <p className="text-sm font-medium line-clamp-2">{alert.message}</p>
                  <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-3 border-t border-border/30">
                    <span className="text-xs text-muted-foreground shrink-0">
                      {format(parseISO(alert.createdAt), 'dd MMM')}
                    </span>
                    {onViewOrder && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 text-xs px-2 font-medium shrink-0"
                            onClick={(e) => {
                              e.stopPropagation();
                              onViewOrder(alert.poNumber);
                            }}
                      >
                        View Order
                        <ChevronRight className="h-3 w-3 ml-1" />
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
        </CollapsibleContent>
    </Card>
    </Collapsible>
  );
};