import { FlaskConical, Bell, Settings, User, Sparkles, AlertTriangle, AlertCircle, X, LogOut } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Alert } from '@/types/order';
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';
import { signOut } from '@/lib/auth';
import { useAuth } from '@/providers/AuthProvider';

interface DashboardHeaderProps {
  alertCount: number;
  alerts?: Alert[];
  onDismissAlert?: (alertId: string) => void;
  onViewOrder?: (poNumber: string) => void;
}

export const DashboardHeader = ({
  alertCount,
  alerts = [],
  onDismissAlert,
  onViewOrder,
}: DashboardHeaderProps) => {
  const [alertsOpen, setAlertsOpen] = useState(false);
  const navigate = useNavigate();
  const { user } = useAuth();

  const displayName =
    (user?.user_metadata?.full_name as string | undefined)?.split(' ')[0] ?? 'Admin';

  const handleLogout = async () => {
    try {
      await signOut();
      navigate('/login', { replace: true });
    } catch {
      navigate('/login', { replace: true });
    }
  };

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
      ? 'border-destructive/30 bg-destructive/5'
      : 'border-warning/30 bg-warning/5';
  };

  return (
    <header className="sticky top-0 z-30 bg-card/95 backdrop-blur-lg border-b border-border/50 shadow-sm">
      <div className="container mx-auto py-2.5 sm:py-3">
        <div className="flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <div className="h-9 w-9 sm:h-10 sm:w-10 rounded-xl gradient-primary flex items-center justify-center shadow-lg shadow-primary/25 shrink-0">
              <FlaskConical className="h-4 w-4 sm:h-5 sm:w-5 text-primary-foreground" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <h1 className="font-bold text-base sm:text-xl leading-none tracking-tight truncate">ChemiPro India</h1>
                <Sparkles className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-accent animate-pulse shrink-0" />
              </div>
              <p className="text-[10px] sm:text-xs text-muted-foreground font-medium truncate hidden sm:block">Order Fulfillment Dashboard</p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2">
            <Popover open={alertsOpen} onOpenChange={setAlertsOpen}>
              <PopoverTrigger asChild>
            <Button variant="ghost" size="icon" className="relative hover:bg-primary/10">
              <Bell className="h-4 w-4" />
              {alertCount > 0 && (
                <Badge className="absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center text-[10px] bg-destructive animate-pulse">
                  {alertCount}
                </Badge>
              )}
            </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[min(20rem,calc(100vw-2rem))] p-0" align="end">
                <div className="p-4 border-b border-border/50">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-sm">Active Alerts</h3>
                    {alerts.length > 0 && (
                      <Badge variant="outline" className="text-xs">
                        {alerts.length} {alerts.length === 1 ? 'alert' : 'alerts'}
                      </Badge>
                    )}
                  </div>
                </div>
                <div className="max-h-[400px] overflow-y-auto">
                  {alerts.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                      <div className="h-12 w-12 rounded-full bg-success/10 flex items-center justify-center mb-3">
                        <Bell className="h-6 w-6 text-success" />
                      </div>
                      <p className="text-sm font-medium">All clear!</p>
                      <p className="text-xs">No active alerts</p>
                    </div>
                  ) : (
                    <div className="p-2 space-y-2">
                      {alerts.map((alert) => (
                        <div
                          key={alert.id}
                          className={cn(
                            "rounded-lg border p-3 transition-all hover:shadow-sm",
                            getAlertStyles(alert.severity)
                          )}
                        >
                          <div className="flex items-start gap-2">
                            <div className={cn(
                              "mt-0.5 p-1.5 rounded",
                              alert.severity === 'critical' ? 'bg-destructive/20 text-destructive' : 'bg-warning/20 text-warning'
                            )}>
                              {getAlertIcon(alert.type)}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between gap-2 mb-1">
                                <div className="flex-1 min-w-0">
                                  <p className="text-xs font-semibold text-foreground truncate">
                                    {alert.poNumber}
                                  </p>
                                  <p className="text-xs text-muted-foreground">{alert.clientName}</p>
                                </div>
                                {onDismissAlert && (
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-5 w-5 -mt-0.5 -mr-1"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onDismissAlert(alert.id);
                                    }}
                                  >
                                    <X className="h-3 w-3" />
                                  </Button>
                                )}
                              </div>
                              <p className="text-xs text-foreground mb-2 line-clamp-2">{alert.message}</p>
                              <div className="flex items-center justify-between">
                                <span className="text-xs text-muted-foreground">
                                  {format(parseISO(alert.createdAt), 'dd MMM')}
                                </span>
                                {onViewOrder && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-6 text-xs px-2"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onViewOrder(alert.poNumber);
                                      setAlertsOpen(false);
                                    }}
                                  >
                                    View
                                  </Button>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </PopoverContent>
            </Popover>
            <Button variant="ghost" size="icon" className="hover:bg-primary/10">
              <Settings className="h-4 w-4" />
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="gap-2 hover:bg-primary/10">
                  <div className="h-7 w-7 rounded-full bg-gradient-to-br from-secondary to-accent flex items-center justify-center">
                    <User className="h-4 w-4 text-primary-foreground" />
                  </div>
                  <span className="hidden md:inline font-medium">{displayName}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="font-normal">
                  <p className="text-sm font-medium">{displayName}</p>
                  {user?.email && (
                    <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                  )}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} className="text-destructive focus:text-destructive">
                  <LogOut className="h-4 w-4 mr-2" />
                  Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </header>
  );
};