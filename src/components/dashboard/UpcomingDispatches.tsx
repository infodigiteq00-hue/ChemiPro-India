import { useState, useMemo } from 'react';
import { CalendarClock, Truck, ChevronRight, Calendar, Package, Building2, Clock } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { Order } from '@/types/order';
import { format, isToday, isThisWeek, addDays, isWithinInterval, startOfDay, endOfDay, differenceInDays } from 'date-fns';
import { cn } from '@/lib/utils';
import { useIsMobile } from '@/hooks/use-mobile';

type FilterOption = 'today' | 'week' | '15days' | 'month' | 'custom';

interface UpcomingDispatch {
  orderId: string;
  poNumber: string;
  clientName: string;
  productName?: string;
  quantity: number;
  date: string;
  isScheduled: boolean; // true = planned, false = already has dispatch entry
}

interface UpcomingDispatchesProps {
  orders: Order[];
  onSelectOrder: (order: Order) => void;
}

export const UpcomingDispatches = ({ orders, onSelectOrder }: UpcomingDispatchesProps) => {
  const isMobile = useIsMobile();
  const [filter, setFilter] = useState<FilterOption>('week');
  const [customDateRange, setCustomDateRange] = useState<{
    from: Date | undefined;
    to: Date | undefined;
  }>({ from: undefined, to: undefined });

  const filterOptions: { value: FilterOption; label: string }[] = [
    { value: 'today', label: 'Today' },
    { value: 'week', label: 'This Week' },
    { value: '15days', label: '15 Days' },
    { value: 'month', label: 'This Month' },
    { value: 'custom', label: 'Custom' },
  ];

  const upcomingDispatches = useMemo(() => {
    const dispatches: UpcomingDispatch[] = [];
    const today = new Date();

    orders.forEach(order => {
      // Check scheduled dispatches (planned)
      if (order.scheduledDispatches) {
        order.scheduledDispatches.forEach(sd => {
          if (sd.isPlanned) {
            dispatches.push({
              orderId: order.id,
              poNumber: order.poNumber,
              clientName: order.clientName,
              productName: order.productName,
              quantity: sd.quantityDispatched,
              date: sd.dispatchDate,
              isScheduled: true,
            });
          }
        });
      }

      // Check nextScheduledDate if exists and no scheduled dispatches
      if (order.nextScheduledDate && (!order.scheduledDispatches || order.scheduledDispatches.length === 0)) {
        const dispatched = order.dispatches.reduce((sum, d) => sum + d.quantityDispatched, 0);
        const remaining = order.totalQuantity - dispatched;
        if (remaining > 0) {
          dispatches.push({
            orderId: order.id,
            poNumber: order.poNumber,
            clientName: order.clientName,
            productName: order.productName,
            quantity: remaining,
            date: order.nextScheduledDate,
            isScheduled: true,
          });
        }
      }
    });

    // Filter by date
    return dispatches
      .filter(d => {
        const dispatchDate = new Date(d.date);
        const now = startOfDay(today);

        switch (filter) {
          case 'today':
            return isToday(dispatchDate);
          case 'week':
            return isThisWeek(dispatchDate, { weekStartsOn: 1 }) && dispatchDate >= now;
          case '15days':
            return isWithinInterval(dispatchDate, {
              start: now,
              end: addDays(now, 15),
            });
          case 'month':
            return isWithinInterval(dispatchDate, {
              start: now,
              end: addDays(now, 30),
            });
          case 'custom':
            if (customDateRange.from && customDateRange.to) {
              return isWithinInterval(dispatchDate, {
                start: startOfDay(customDateRange.from),
                end: endOfDay(customDateRange.to),
              });
            }
            return true;
          default:
            return true;
        }
      })
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [orders, filter, customDateRange]);

  const getDateInfo = (dateStr: string) => {
    const date = new Date(dateStr);
    const today = new Date();
    const diffDays = differenceInDays(date, today);
    
    if (diffDays < 0) {
      return {
        urgency: 'overdue',
        bgGradient: 'from-rose-50/50 via-rose-50/30 to-transparent',
        borderColor: 'border-rose-200/50',
        textColor: 'text-rose-600',
        badge: { label: 'Overdue', className: 'bg-rose-100 text-rose-700 border border-rose-200' },
        iconBg: 'bg-rose-50'
      };
    }
    if (diffDays === 0) {
      return {
        urgency: 'today',
        bgGradient: 'from-blue-50/50 via-blue-50/30 to-transparent',
        borderColor: 'border-blue-200/50',
        textColor: 'text-blue-600',
        badge: { label: 'Today', className: 'bg-blue-100 text-blue-700 border border-blue-200' },
        iconBg: 'bg-blue-50'
      };
    }
    if (diffDays <= 3) {
      return {
        urgency: 'urgent',
        bgGradient: 'from-cyan-50/50 via-cyan-50/30 to-transparent',
        borderColor: 'border-cyan-200/50',
        textColor: 'text-cyan-600',
        badge: { label: `${diffDays}d`, className: 'bg-cyan-100 text-cyan-700 border border-cyan-200' },
        iconBg: 'bg-cyan-50'
      };
    }
    return {
      urgency: 'upcoming',
      bgGradient: 'from-slate-50/50 via-slate-50/30 to-transparent',
      borderColor: 'border-slate-200/50',
      textColor: 'text-slate-600',
      badge: { label: `${diffDays}d`, className: 'bg-slate-100 text-slate-700 border border-slate-200' },
      iconBg: 'bg-slate-50'
    };
  };

  const handleOrderClick = (orderId: string) => {
    const order = orders.find(o => o.id === orderId);
    if (order) onSelectOrder(order);
  };

  return (
    <Card className="border-border/50 shadow-sm">
      <CardHeader className="pb-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <CalendarClock className="h-5 w-5 text-primary shrink-0 mt-0.5 sm:mt-0" />
            <div className="min-w-0">
              <CardTitle className="text-base sm:text-lg font-semibold flex flex-wrap items-center gap-2">
                Upcoming Dispatches
                <Badge variant="secondary">
                  {upcomingDispatches.length}
                </Badge>
              </CardTitle>
              <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">Scheduled dispatches and planned deliveries</p>
            </div>
          </div>
          
          <div className="flex items-center gap-1 overflow-x-auto pb-1 -mx-1 px-1 sm:flex-wrap sm:overflow-visible sm:pb-0 sm:mx-0 sm:px-0 shrink-0">
            {filterOptions.map(opt => (
              opt.value !== 'custom' ? (
                <Button
                  key={opt.value}
                  variant={filter === opt.value ? 'default' : 'ghost'}
                  size="sm"
                  className={cn(
                    "h-7 text-xs",
                    filter === opt.value && "gradient-primary text-primary-foreground"
                  )}
                  onClick={() => setFilter(opt.value)}
                >
                  {opt.label}
                </Button>
              ) : (
                <Popover key={opt.value}>
                  <PopoverTrigger asChild>
                    <Button
                      variant={filter === 'custom' ? 'default' : 'ghost'}
                      size="sm"
                      className={cn(
                        "h-7 text-xs gap-1",
                        filter === 'custom' && "gradient-primary text-primary-foreground"
                      )}
                    >
                      <Calendar className="h-3 w-3" />
                      {filter === 'custom' && customDateRange.from && customDateRange.to
                        ? `${format(customDateRange.from, 'MMM d')} - ${format(customDateRange.to, 'MMM d')}`
                        : 'Custom'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="end">
                    <CalendarComponent
                      mode="range"
                      selected={{
                        from: customDateRange.from,
                        to: customDateRange.to,
                      }}
                      onSelect={(range) => {
                        setCustomDateRange({
                          from: range?.from,
                          to: range?.to,
                        });
                        if (range?.from && range?.to) {
                          setFilter('custom');
                        }
                      }}
                      numberOfMonths={isMobile ? 1 : 2}
                      className="pointer-events-auto"
                    />
                  </PopoverContent>
                </Popover>
              )
            ))}
          </div>
        </div>
      </CardHeader>
      
      <CardContent>
        {upcomingDispatches.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <div className="p-4 rounded-full bg-muted/50 w-fit mx-auto mb-3">
              <Truck className="h-8 w-8 opacity-50" />
            </div>
            <p className="font-medium">No upcoming dispatches for this period</p>
          </div>
        ) : (
          <div className="grid gap-3 max-h-[500px] overflow-y-auto pr-2">
            {upcomingDispatches.map((dispatch, index) => {
              const dateInfo = getDateInfo(dispatch.date);
              const dispatchDate = new Date(dispatch.date);
              
              return (
                <div
                  key={`${dispatch.orderId}-${dispatch.date}-${index}`}
                  className={cn(
                    "group relative overflow-hidden rounded-xl border transition-all duration-300 cursor-pointer",
                    "hover:shadow-md hover:-translate-y-0.5 bg-white",
                    dateInfo.borderColor
                  )}
                  onClick={() => handleOrderClick(dispatch.orderId)}
                >
                  <div className={cn("absolute inset-0 bg-gradient-to-br opacity-50", dateInfo.bgGradient)} />
                  <div className="relative p-3 sm:p-4">
                    <div className="flex flex-col sm:flex-row sm:items-start gap-3 sm:gap-4">
                      <div className="flex items-start gap-3 sm:gap-4 flex-1 min-w-0">
                        <div className={cn(
                          "flex-shrink-0 w-14 h-14 sm:w-16 sm:h-16 rounded-xl flex flex-col items-center justify-center",
                          "border shadow-sm",
                          dateInfo.borderColor,
                          dateInfo.iconBg
                        )}>
                          <span className={cn("text-xl sm:text-2xl font-bold leading-none", dateInfo.textColor)}>
                            {format(dispatchDate, 'd')}
                          </span>
                          <span className={cn("text-[10px] font-medium uppercase tracking-wider mt-0.5 opacity-70", dateInfo.textColor)}>
                            {format(dispatchDate, 'MMM')}
                          </span>
                        </div>
                        
                        <div className="flex-1 min-w-0 space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-foreground text-sm sm:text-base">{dispatch.poNumber}</span>
                            <Badge className={dateInfo.badge.className} variant="secondary">
                              {dateInfo.badge.label}
                            </Badge>
                          </div>
                          
                          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-1 sm:gap-3 text-xs sm:text-sm text-muted-foreground">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <Building2 className="h-3.5 w-3.5 shrink-0" />
                              <span className="truncate">{dispatch.clientName}</span>
                            </div>
                            {dispatch.productName && (
                              <div className="flex items-center gap-1.5 min-w-0 sm:before:content-['•'] sm:before:mr-3 sm:before:text-muted-foreground">
                                <Package className="h-3.5 w-3.5 shrink-0 sm:hidden" />
                                <span className="truncate">{dispatch.productName}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex items-center justify-between sm:justify-end gap-3 flex-shrink-0 sm:ml-auto border-t sm:border-t-0 pt-3 sm:pt-0">
                        <div className="text-left sm:text-right">
                          <div className="flex items-center gap-1.5 text-muted-foreground mb-1.5">
                            <Clock className="h-3.5 w-3.5 shrink-0" />
                            <span className="text-xs">{format(dispatchDate, 'EEE, MMM d')}</span>
                          </div>
                          <Badge variant="outline" className="font-mono text-sm sm:text-base px-3 py-1 bg-white/80 border-border/50">
                            {dispatch.quantity}T
                          </Badge>
                        </div>
                        <ChevronRight className={cn(
                          "h-5 w-5 transition-all duration-300 flex-shrink-0",
                          "text-muted-foreground group-hover:text-foreground group-hover:translate-x-1"
                        )} />
                      </div>
                    </div>
                  </div>
                  
                  {/* Hover effect overlay */}
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-primary/0 to-primary/0 group-hover:via-primary/3 group-hover:to-primary/5 transition-all duration-300 pointer-events-none rounded-xl" />
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
};