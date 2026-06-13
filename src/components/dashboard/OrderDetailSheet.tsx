import { X, Calendar, IndianRupee, User, Package, FileText, Truck, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { StatusBadge } from './StatusBadge';
import { DispatchTimeline } from './DispatchTimeline';
import { AuditBadge } from './AuditBadge';
import { AddDispatchDialog } from './AddDispatchDialog';
import { Order, Dispatch } from '@/types/order';
import { format, parseISO } from 'date-fns';

interface OrderDetailSheetProps {
  order: Order | null;
  isOpen: boolean;
  onClose: () => void;
  onViewClientHistory: (clientName: string) => void;
  onAddDispatch?: (orderId: string, dispatch: Dispatch, expectedNextOrderDate?: string) => void;
}

export const OrderDetailSheet = ({ order, isOpen, onClose, onViewClientHistory, onAddDispatch }: OrderDetailSheetProps) => {
  if (!isOpen || !order) return null;

  const dispatchedQty = order.dispatches.reduce((sum, d) => sum + d.quantityDispatched, 0);
  const pendingQty = order.totalQuantity - dispatchedQty;
  const totalValue = order.totalQuantity * order.poRatePerKg * 1000;
  const pendingValue = pendingQty * order.poRatePerKg * 1000;

  const formatCurrency = (value: number) => {
    if (value >= 100000) {
      return `₹${(value / 100000).toFixed(2)} L`;
    }
    return `₹${value.toLocaleString('en-IN')}`;
  };

  return (
    <>
      {/* Overlay */}
      <div 
        className="fixed inset-0 bg-foreground/20 backdrop-blur-sm z-40 animate-fade-in"
        onClick={onClose}
      />
      
      {/* Sheet */}
      <div className="fixed right-0 top-0 z-50 flex h-full w-full min-h-0 flex-col bg-card border-l shadow-2xl sm:max-w-lg animate-fade-in">
        {/* Header — fixed height, does not scroll with body */}
        <div className="shrink-0 border-b bg-gradient-to-r from-primary/5 to-accent/5">
          <div className="flex items-start justify-between gap-3 p-4">
            <div className="min-w-0 flex-1 pr-2">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold leading-tight sm:text-xl">{order.poNumber}</h2>
                <StatusBadge status={order.status} className="shrink-0" />
              </div>
              <p className="mt-1 text-sm text-muted-foreground">Order Details</p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="shrink-0 hover:bg-background/50"
              aria-label="Close order details"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Scrollable content */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="space-y-6 p-4">
          {/* Audit Info */}
          <AuditBadge audit={order.audit} />

          {/* Client Info */}
          <Card className="overflow-hidden border-secondary/20 bg-gradient-to-br from-secondary/10 to-secondary/5">
            <CardContent className="p-4">
              <div className="flex flex-col gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-secondary to-secondary/80 shadow-lg shadow-secondary/25">
                    <User className="h-5 w-5 text-secondary-foreground" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold leading-snug break-words">{order.clientName}</p>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      Ordered on {format(parseISO(order.orderDate), 'dd MMM yyyy')}
                    </p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onViewClientHistory(order.clientName)}
                  className="w-full shrink-0 border-secondary/30 hover:bg-secondary/10 sm:w-auto sm:self-start"
                >
                  View History
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Order Summary */}
          <div>
            <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
              <Package className="h-4 w-4 text-primary" />
              Order Summary
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Card className="border-border/50">
                <CardContent className="p-3">
                  <p className="text-xs text-muted-foreground mb-1">Product</p>
                  <p className="font-semibold">{order.productName || 'Not specified'}</p>
                </CardContent>
              </Card>
              <Card className="border-border/50">
                <CardContent className="p-3">
                  <p className="text-xs text-muted-foreground mb-1">PO Rate</p>
                  <p className="font-semibold flex items-center">
                    <IndianRupee className="h-3 w-3" />
                    {order.poRatePerKg}/kg
                  </p>
                </CardContent>
              </Card>
              <Card className="border-border/50">
                <CardContent className="p-3">
                  <p className="text-xs text-muted-foreground mb-1">Total Quantity</p>
                  <p className="font-semibold">{order.totalQuantity} Tons</p>
                </CardContent>
              </Card>
              <Card className="border-border/50">
                <CardContent className="p-3">
                  <p className="text-xs text-muted-foreground mb-1">Total Value</p>
                  <p className="font-semibold">{formatCurrency(totalValue)}</p>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Progress Overview */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-semibold flex items-center gap-2">
              <Truck className="h-4 w-4 text-success" />
              Dispatch Progress
            </h4>
              {order.status !== 'closed' && onAddDispatch && (
                <AddDispatchDialog 
                  order={order} 
                  onAddDispatch={onAddDispatch}
                  trigger={
                    <Button 
                      variant="default"
                      size="sm"
                      className="gap-2"
                    >
                      <Plus className="h-4 w-4" />
                      Add Dispatch
                    </Button>
                  }
                />
              )}
            </div>
            <Card className="bg-gradient-to-br from-muted/50 to-muted/30 border-border/50">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <p className="text-3xl font-bold text-success">{dispatchedQty}T</p>
                    <p className="text-xs text-muted-foreground">Dispatched</p>
                  </div>
                  <div className="text-right">
                    <p className="text-3xl font-bold text-warning">{pendingQty}T</p>
                    <p className="text-xs text-muted-foreground">Pending</p>
                  </div>
                </div>
                <div className="h-3 bg-muted rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-success to-success/80 rounded-full transition-all"
                    style={{ width: `${(dispatchedQty / order.totalQuantity) * 100}%` }}
                  />
                </div>
                <div className="flex justify-between mt-2 text-xs text-muted-foreground">
                  <span>{order.dispatches.length} batches completed</span>
                  <span>{Math.round((dispatchedQty / order.totalQuantity) * 100)}% complete</span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Pending Value */}
          {pendingQty > 0 && (
            <Card className="border-warning/30 bg-gradient-to-r from-warning/10 to-warning/5">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Outstanding Value</p>
                    <p className="text-2xl font-bold">{formatCurrency(pendingValue)}</p>
                  </div>
                  {order.nextScheduledDate && (
                    <div className="text-right">
                      <p className="text-sm text-muted-foreground">Next Scheduled</p>
                      <p className="font-semibold flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {format(parseISO(order.nextScheduledDate), 'dd MMM yyyy')}
                      </p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          <Separator />

          {/* Dispatch Timeline */}
          <DispatchTimeline order={order} />

          {/* Notes */}
          {order.notes && (
            <>
              <Separator />
              <div>
                <h4 className="text-sm font-semibold mb-2 flex items-center gap-2">
                  <FileText className="h-4 w-4 text-muted-foreground" />
                  Notes
                </h4>
                <Card className="bg-muted/30 border-border/50">
                  <CardContent className="p-3">
                    <p className="text-sm">{order.notes}</p>
                  </CardContent>
                </Card>
              </div>
            </>
          )}
        </div>
        </div>
      </div>
    </>
  );
};