import { X, TrendingUp, Calendar, Package, IndianRupee, History } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { StatusBadge } from './StatusBadge';
import { ClientHistory } from '@/types/order';
import { format, parseISO } from 'date-fns';

interface ClientHistoryDrawerProps {
  client: ClientHistory | null;
  isOpen: boolean;
  onClose: () => void;
}

export const ClientHistoryDrawer = ({ client, isOpen, onClose }: ClientHistoryDrawerProps) => {
  if (!isOpen || !client) return null;

  return (
    <>
      {/* Overlay */}
      <div 
        className="fixed inset-0 bg-foreground/20 backdrop-blur-sm z-40 animate-fade-in"
        onClick={onClose}
      />
      
      {/* Drawer */}
      <div className="fixed right-0 top-0 h-full w-full sm:max-w-md bg-card border-l shadow-2xl z-50 animate-slide-up overflow-y-auto">
        <div className="sticky top-0 bg-card z-10 border-b">
          <div className="flex items-start justify-between gap-3 p-4">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                <span className="text-lg font-bold text-primary">
                  {client.clientName.charAt(0)}
                </span>
              </div>
              <div className="min-w-0">
                <h2 className="font-semibold truncate">{client.clientName}</h2>
                <p className="text-sm text-muted-foreground">Client History</p>
              </div>
            </div>
            <Button variant="ghost" size="icon" onClick={onClose} className="shrink-0">
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="p-4 space-y-6">
          {/* Stats Grid */}
          <div className="grid grid-cols-2 gap-3">
            <Card className="bg-muted/50">
              <CardContent className="p-3">
                <div className="flex items-center gap-2 text-muted-foreground mb-1">
                  <Package className="h-3.5 w-3.5" />
                  <span className="text-xs">Total Orders</span>
                </div>
                <p className="text-xl font-bold">{client.totalOrders}</p>
              </CardContent>
            </Card>
            <Card className="bg-muted/50">
              <CardContent className="p-3">
                <div className="flex items-center gap-2 text-muted-foreground mb-1">
                  <TrendingUp className="h-3.5 w-3.5" />
                  <span className="text-xs">Avg Quantity</span>
                </div>
                <p className="text-xl font-bold">{client.avgQuantity}T</p>
              </CardContent>
            </Card>
            <Card className="bg-muted/50">
              <CardContent className="p-3">
                <div className="flex items-center gap-2 text-muted-foreground mb-1">
                  <IndianRupee className="h-3.5 w-3.5" />
                  <span className="text-xs">Avg Price</span>
                </div>
                <p className="text-xl font-bold">₹{client.avgPrice}/kg</p>
              </CardContent>
            </Card>
            <Card className="bg-muted/50">
              <CardContent className="p-3">
                <div className="flex items-center gap-2 text-muted-foreground mb-1">
                  <Calendar className="h-3.5 w-3.5" />
                  <span className="text-xs">Avg Interval</span>
                </div>
                <p className="text-xl font-bold">{client.avgInterval}d</p>
              </CardContent>
            </Card>
          </div>

          {/* Prediction Card */}
          <Card className="border-accent/30 bg-accent/5">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <History className="h-4 w-4 text-accent" />
                <span className="font-medium">Reorder Prediction</span>
              </div>
              <p className="text-sm text-muted-foreground mb-2">
                Based on ordering patterns, {client.clientName} typically reorders every{' '}
                <span className="font-medium text-foreground">{client.avgInterval - 10} to {client.avgInterval + 10} days</span>
              </p>
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between bg-card rounded-lg p-3 mt-3">
                <span className="text-sm">Predicted reorder</span>
                <span className="font-semibold text-accent shrink-0">
                  {format(parseISO(client.predictedReorderDate), 'dd MMM yyyy')}
                </span>
              </div>
            </CardContent>
          </Card>

          <Separator />

          {/* Order History */}
          <div>
            <h3 className="font-semibold mb-3 flex items-center gap-2">
              <Package className="h-4 w-4" />
              Recent Orders
            </h3>
            <div className="space-y-3">
              {client.orders.map((order) => (
                <Card key={order.id} className="hover:shadow-sm transition-shadow">
                  <CardContent className="p-3">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-medium">{order.poNumber}</span>
                      <StatusBadge status={order.status} />
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-xs sm:text-sm">
                      <div>
                        <p className="text-muted-foreground text-xs">Quantity</p>
                        <p className="font-medium">{order.totalQuantity}T</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground text-xs">Rate</p>
                        <p className="font-medium">₹{order.poRatePerKg}/kg</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground text-xs">Date</p>
                        <p className="font-medium">{format(parseISO(order.orderDate), 'dd MMM')}</p>
                      </div>
                    </div>
                    {order.productName && (
                      <p className="text-xs text-muted-foreground mt-2">{order.productName}</p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};
