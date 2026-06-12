import { Check, Clock, AlertTriangle, Truck, User } from 'lucide-react';
import { Order, Dispatch, AuditInfo } from '@/types/order';
import { cn } from '@/lib/utils';
import { format, parseISO, differenceInDays, isFuture } from 'date-fns';

interface DispatchTimelineProps {
  order: Order;
}

interface TimelineItem {
  id: string;
  type: 'dispatched' | 'pending' | 'scheduled' | 'overdue';
  quantity: number;
  date: string;
  batchNo?: string;
  pricingOk?: boolean;
  actualPrice?: number;
  audit?: AuditInfo;
}

export const DispatchTimeline = ({ order }: DispatchTimelineProps) => {
  const getTimelineItems = (): TimelineItem[] => {
    const items: TimelineItem[] = [];
    
    // Add completed dispatches
    order.dispatches.forEach((dispatch) => {
      items.push({
        id: dispatch.id,
        type: 'dispatched',
        quantity: dispatch.quantityDispatched,
        date: dispatch.dispatchDate,
        batchNo: dispatch.batchNo,
        pricingOk: dispatch.pricingAsPerPO,
        actualPrice: dispatch.actualPrice,
      });
    });

    // Calculate remaining and add pending/scheduled
    const dispatchedTotal = order.dispatches.reduce((sum, d) => sum + d.quantityDispatched, 0);
    const remaining = order.totalQuantity - dispatchedTotal;

    if (remaining > 0 && order.status !== 'closed') {
      if (order.nextScheduledDate) {
        const isOverdue = differenceInDays(new Date(), parseISO(order.nextScheduledDate)) > 0;
        items.push({
          id: 'next',
          type: isOverdue ? 'overdue' : (isFuture(parseISO(order.nextScheduledDate)) ? 'scheduled' : 'pending'),
          quantity: remaining,
          date: order.nextScheduledDate,
        });
      } else {
        items.push({
          id: 'pending',
          type: 'pending',
          quantity: remaining,
          date: 'TBD',
        });
      }
    }

    // Sort by date
    return items.sort((a, b) => {
      if (a.date === 'TBD') return 1;
      if (b.date === 'TBD') return -1;
      return parseISO(a.date).getTime() - parseISO(b.date).getTime();
    });
  };

  const items = getTimelineItems();

  const getItemStyles = (type: TimelineItem['type']) => {
    switch (type) {
      case 'dispatched':
        return {
          bg: 'bg-success',
          border: 'border-success',
          icon: <Check className="h-3 w-3" />,
          label: 'Dispatched',
        };
      case 'scheduled':
        return {
          bg: 'bg-primary',
          border: 'border-primary',
          icon: <Truck className="h-3 w-3" />,
          label: 'Scheduled',
        };
      case 'overdue':
        return {
          bg: 'bg-destructive',
          border: 'border-destructive',
          icon: <AlertTriangle className="h-3 w-3" />,
          label: 'Overdue',
        };
      case 'pending':
      default:
        return {
          bg: 'bg-muted-foreground/30',
          border: 'border-muted-foreground/30',
          icon: <Clock className="h-3 w-3" />,
          label: 'Pending',
        };
    }
  };

  return (
    <div className="space-y-4">
      <h4 className="text-sm font-semibold text-foreground">Dispatch Timeline</h4>
      
      <div className="relative">
        {/* Timeline line */}
        <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-border" />
        
        {/* Timeline items */}
        <div className="space-y-4">
          {items.map((item, index) => {
            const styles = getItemStyles(item.type);
            
            return (
              <div key={item.id} className="relative flex items-start gap-4 animate-fade-in" style={{ animationDelay: `${index * 100}ms` }}>
                {/* Circle indicator */}
                <div className={cn(
                  'relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 text-primary-foreground',
                  styles.bg,
                  styles.border
                )}>
                  {styles.icon}
                </div>
                
                {/* Content */}
                <div className="flex-1 min-w-0 pt-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{item.quantity}T</span>
                      {item.batchNo && (
                        <span className="text-sm text-muted-foreground">({item.batchNo})</span>
                      )}
                    </div>
                    <span className={cn(
                      'text-xs px-2 py-0.5 rounded-full',
                      item.type === 'dispatched' && 'bg-success/10 text-success',
                      item.type === 'scheduled' && 'bg-primary/10 text-primary',
                      item.type === 'overdue' && 'bg-destructive/10 text-destructive',
                      item.type === 'pending' && 'bg-muted text-muted-foreground'
                    )}>
                      {styles.label}
                    </span>
                  </div>
                  
                  <p className="text-sm text-muted-foreground">
                    {item.date === 'TBD' ? 'Date not scheduled' : format(parseISO(item.date), 'dd MMM yyyy')}
                  </p>
                  
                  {item.pricingOk === false && (
                    <p className="text-xs text-destructive mt-1 flex items-center gap-1">
                      <AlertTriangle className="h-3 w-3" />
                      Price mismatch: ₹{item.actualPrice}/kg (PO: ₹{order.poRatePerKg}/kg)
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
