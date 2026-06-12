import { AlertTriangle, Calendar, IndianRupee, Truck, Package, FileText, Pencil, Trash2 } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { StatusBadge } from './StatusBadge';
import { AddDispatchDialog } from './AddDispatchDialog';
import { AuditBadge } from './AuditBadge';
import { Order, Dispatch } from '@/types/order';
import { cn } from '@/lib/utils';
import { format, parseISO, differenceInDays } from 'date-fns';
import { useState, useMemo } from 'react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';

interface OrdersTableProps {
  orders: Order[];
  onSelectOrder: (order: Order) => void;
  onAddDispatch?: (orderId: string, dispatch: Dispatch, expectedNextOrderDate?: string) => void;
  onEditOrder?: (order: Order) => void;
  onDeleteOrder?: (orderId: string) => void;
  clients?: string[];
}

export const OrdersTable = ({ orders, onSelectOrder, onAddDispatch, onEditOrder, onDeleteOrder, clients = [] }: OrdersTableProps) => {
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [orderToDelete, setOrderToDelete] = useState<Order | null>(null);

  const ongoingOrders = useMemo(() => orders.filter(order => order.status !== 'closed'), [orders]);
  const completedOrders = useMemo(() => orders.filter(order => order.status === 'closed'), [orders]);
  const overdueOrders = useMemo(() => {
    return orders.filter(order => {
      if (order.status === 'closed' || !order.nextScheduledDate) return false;
      return differenceInDays(new Date(), parseISO(order.nextScheduledDate)) > 0;
    });
  }, [orders]);

  const getDispatchProgress = (order: Order) => {
    const dispatched = order.dispatches.reduce((sum, d) => sum + d.quantityDispatched, 0);
    return (dispatched / order.totalQuantity) * 100;
  };

  const getPendingQuantity = (order: Order) => {
    const dispatched = order.dispatches.reduce((sum, d) => sum + d.quantityDispatched, 0);
    return order.totalQuantity - dispatched;
  };

  const hasPriceMismatch = (order: Order) => {
    return order.dispatches.some(d => !d.pricingAsPerPO);
  };

  const isOverdue = (order: Order) => {
    if (order.status === 'closed' || !order.nextScheduledDate) return false;
    return differenceInDays(new Date(), parseISO(order.nextScheduledDate)) > 0;
  };

  const getNextBatchInfo = (order: Order) => {
    if (order.status === 'closed') return null;
    if (!order.nextScheduledDate) return 'Not scheduled';
    
    const daysUntil = differenceInDays(parseISO(order.nextScheduledDate), new Date());
    if (daysUntil < 0) {
      return { text: `${Math.abs(daysUntil)}d overdue`, isOverdue: true };
    }
    return { text: format(parseISO(order.nextScheduledDate), 'dd MMM'), isOverdue: false };
  };

  return (
    <Card className="overflow-hidden border-border/50 shadow-sm">
      <CardHeader className="pb-4 border-b border-border/50">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <FileText className="h-5 w-5 text-primary shrink-0 mt-0.5 sm:mt-0" />
            <div className="min-w-0">
              <CardTitle className="text-lg sm:text-xl font-semibold">Order Management</CardTitle>
              <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">Track and manage all purchase orders</p>
            </div>
          </div>
          <Badge variant="outline" className="bg-muted/50 self-start sm:self-auto shrink-0">
            {orders.length} {orders.length === 1 ? 'order' : 'orders'}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <Tabs defaultValue="ongoing" className="w-full">
          <TabsList className="w-full justify-start border-b rounded-none h-auto p-0 bg-transparent py-3 overflow-x-auto flex-nowrap">
            <TabsTrigger 
              value="ongoing" 
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent"
            >
              Ongoing Orders
              <Badge className="ml-2 bg-primary/10 text-primary border-primary/20">
                {ongoingOrders.length}
              </Badge>
            </TabsTrigger>
            <TabsTrigger 
              value="overdue" 
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent"
            >
              Overdue
              <Badge className="ml-2 bg-destructive/10 text-destructive border-destructive/20">
                {overdueOrders.length}
              </Badge>
            </TabsTrigger>
            <TabsTrigger 
              value="completed" 
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent"
            >
              Completed Orders
              <Badge className="ml-2 bg-success/10 text-success border-success/20">
                {completedOrders.length}
              </Badge>
            </TabsTrigger>
          </TabsList>
          <TabsContent value="ongoing" className="mt-0">
            {renderTable(ongoingOrders)}
          </TabsContent>
          <TabsContent value="overdue" className="mt-0">
            {renderTable(overdueOrders)}
          </TabsContent>
          <TabsContent value="completed" className="mt-0">
            {renderTable(completedOrders)}
          </TabsContent>
        </Tabs>
      </CardContent>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Order</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete order <strong>{orderToDelete?.poNumber}</strong>? 
              This action cannot be undone and will remove all associated dispatch records.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (orderToDelete && onDeleteOrder) {
                  onDeleteOrder(orderToDelete.id);
                  setDeleteDialogOpen(false);
                  setOrderToDelete(null);
                }
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );

  function renderTable(ordersToRender: Order[]) {
    return (
      <div className="overflow-x-auto max-h-[600px] overflow-y-auto relative">
        <Table>
          <TableHeader className="sticky top-0 z-10 bg-background">
            <TableRow className="bg-muted/30 hover:bg-muted/30 border-b border-border/50">
              <TableHead className="font-semibold text-foreground">PO Number</TableHead>
              <TableHead className="font-semibold text-foreground">Client</TableHead>
              <TableHead className="font-semibold text-foreground">Product</TableHead>
              <TableHead className="font-semibold text-foreground whitespace-nowrap">Total Qty</TableHead>
              <TableHead className="font-semibold text-right text-foreground">PO Rate</TableHead>
              <TableHead className="font-semibold text-foreground">Progress</TableHead>
              <TableHead className="font-semibold text-foreground">Pending</TableHead>
              <TableHead className="font-semibold text-foreground min-w-[140px]">Next Batch</TableHead>
              <TableHead className="font-semibold text-center text-foreground whitespace-nowrap">Days to Go</TableHead>
              <TableHead className="font-semibold text-foreground">Status</TableHead>
              <TableHead className="font-semibold text-foreground whitespace-nowrap">Updated By</TableHead>
              <TableHead className="w-[100px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {ordersToRender.map((order) => {
            const nextBatchInfo = getNextBatchInfo(order);
            const priceMismatch = hasPriceMismatch(order);
            const overdue = isOverdue(order);
            
            return (
              <TableRow
                key={order.id}
                className={cn(
                  'cursor-pointer transition-all duration-200 hover:bg-muted/40 border-b border-border/30',
                  (priceMismatch || overdue) && 'bg-rose-50/30 hover:bg-rose-50/50'
                )}
              >
                <TableCell 
                  className="font-semibold"
                  onClick={() => onSelectOrder(order)}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-primary hover:text-primary/80 transition-colors">{order.poNumber}</span>
                    {(priceMismatch || overdue) && (
                      <AlertTriangle className={cn(
                        'h-3.5 w-3.5',
                        priceMismatch ? 'text-destructive' : 'text-warning'
                      )} />
                    )}
                  </div>
                </TableCell>
                <TableCell 
                  className="font-medium"
                  onClick={() => onSelectOrder(order)}
                >
                  {order.clientName}
                </TableCell>
                <TableCell 
                  className="text-muted-foreground" 
                  onClick={() => onSelectOrder(order)}
                >
                  {order.productName || <span className="text-muted-foreground/50">—</span>}
                </TableCell>
                <TableCell 
                  className="font-semibold" 
                  onClick={() => onSelectOrder(order)}
                >
                  {order.totalQuantity}<span className="text-muted-foreground text-xs ml-1">T</span>
                </TableCell>
                <TableCell 
                  className="text-right" 
                  onClick={() => onSelectOrder(order)}
                >
                  <span className="inline-flex items-center gap-1 font-medium">
                    <IndianRupee className="h-3.5 w-3.5 text-muted-foreground" />
                    {order.poRatePerKg}<span className="text-xs text-muted-foreground ml-0.5">/kg</span>
                  </span>
                </TableCell>
                <TableCell onClick={() => onSelectOrder(order)}>
                  <div className="flex items-center gap-2.5 min-w-[140px]">
                    <div className="flex-1">
                      <Progress 
                        value={getDispatchProgress(order)} 
                        className={cn(
                          "h-2.5",
                          getDispatchProgress(order) === 100 && "bg-success"
                        )} 
                      />
                    </div>
                    <span className="text-xs font-medium text-muted-foreground whitespace-nowrap min-w-[35px]">
                      {Math.round(getDispatchProgress(order))}%
                    </span>
                  </div>
                </TableCell>
                <TableCell 
                  className="font-semibold" 
                  onClick={() => onSelectOrder(order)}
                >
                  {order.status === 'closed' ? (
                    <span className="text-muted-foreground/50">—</span>
                  ) : (
                    <span className="text-foreground">
                      {getPendingQuantity(order)}<span className="text-muted-foreground text-xs ml-1">T</span>
                    </span>
                  )}
                </TableCell>
                <TableCell onClick={() => onSelectOrder(order)} className="whitespace-nowrap">
                  {nextBatchInfo && typeof nextBatchInfo === 'object' && 'text' in nextBatchInfo ? (
                    <div className={cn(
                      'inline-flex items-center gap-1.5 text-sm px-2 py-1 rounded-md whitespace-nowrap',
                      nextBatchInfo.isOverdue 
                        ? 'bg-rose-100 text-rose-700 border border-rose-200' 
                        : 'bg-blue-50 text-blue-700 border border-blue-200'
                    )}>
                      <Calendar className="h-3.5 w-3.5 flex-shrink-0" />
                      <span className="font-medium">{nextBatchInfo.text}</span>
                    </div>
                  ) : (
                    <span className="text-muted-foreground text-sm whitespace-nowrap">{typeof nextBatchInfo === 'string' ? nextBatchInfo : '—'}</span>
                  )}
                </TableCell>
                <TableCell className="text-center">
                  {order.status === 'closed' ? (
                    <span className="text-muted-foreground/50 text-sm">—</span>
                  ) : order.nextScheduledDate ? (
                    (() => {
                      const daysUntil = differenceInDays(parseISO(order.nextScheduledDate), new Date());
                      if (daysUntil < 0) {
                        return (
                          <span className="text-destructive font-semibold text-sm">
                            {Math.abs(daysUntil)}d overdue
                          </span>
                        );
                      } else if (daysUntil === 0) {
                        return (
                          <span className="text-warning font-semibold text-sm">
                            Today
                          </span>
                        );
                      } else {
                        return (
                          <span className="text-muted-foreground text-sm">
                            {daysUntil}d
                          </span>
                        );
                      }
                    })()
                  ) : (
                    <span className="text-muted-foreground/50 text-sm">—</span>
                  )}
                </TableCell>
                <TableCell onClick={() => onSelectOrder(order)}>
                  <StatusBadge status={order.status} />
                </TableCell>
                <TableCell>
                  <AuditBadge audit={order.audit} compact />
                </TableCell>
                <TableCell>
                  <div className="flex items-center justify-end gap-1">
                    {order.status !== 'closed' && onAddDispatch && (
                      <AddDispatchDialog 
                        order={order} 
                        onAddDispatch={onAddDispatch}
                        trigger={
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-8 w-8 text-success hover:text-success hover:bg-success/10 rounded-md"
                            onClick={(e) => e.stopPropagation()}
                            title="Add Dispatch"
                          >
                            <Truck className="h-4 w-4" />
                          </Button>
                        }
                      />
                    )}
                    {onEditOrder && (
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-8 w-8 text-primary hover:text-primary hover:bg-primary/10 rounded-md"
                        onClick={(e) => {
                          e.stopPropagation();
                          onEditOrder(order);
                        }}
                        title="Edit Order"
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                    )}
                    {onDeleteOrder && (
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10 rounded-md"
                        onClick={(e) => {
                          e.stopPropagation();
                          setOrderToDelete(order);
                          setDeleteDialogOpen(true);
                        }}
                        title="Delete Order"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
          </TableBody>
        </Table>
        {ordersToRender.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
            <div className="p-4 rounded-full bg-muted/50 w-fit mb-4">
              <Package className="h-10 w-10 opacity-50" />
            </div>
            <p className="font-medium">No orders found</p>
            <p className="text-sm mt-1">No orders match the current filter</p>
          </div>
        )}
      </div>
    );
  }
};