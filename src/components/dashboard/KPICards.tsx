import { useState } from 'react';
import { Package, Clock, AlertTriangle, IndianRupee, TrendingUp, CheckCircle, Eye } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { Order, Alert } from '@/types/order';

interface KPICardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  trend?: 'up' | 'down' | 'neutral';
  variant?: 'default' | 'warning' | 'success' | 'destructive' | 'accent';
  iconVariant?: 'default' | 'warning' | 'success' | 'destructive' | 'accent';
  onViewDetails?: () => void;
}

const KPICard = ({ title, value, subtitle, icon, variant = 'default', iconVariant, onViewDetails }: KPICardProps) => {
  const variantStyles = {
    default: 'border-border/50 hover:border-primary/30 bg-card',
    warning: 'border-warning/30 bg-gradient-to-br from-warning/10 to-warning/5 hover:from-warning/15 hover:to-warning/10',
    success: 'border-success/30 bg-gradient-to-br from-success/10 to-success/5 hover:from-success/15 hover:to-success/10',
    destructive: 'border-destructive/30 bg-gradient-to-br from-destructive/10 to-destructive/5 hover:from-destructive/15 hover:to-destructive/10',
    accent: 'border-accent/30 bg-gradient-to-br from-accent/10 to-accent/5 hover:from-accent/15 hover:to-accent/10',
  };

  const iconStyles = {
    default: 'bg-gradient-to-br from-primary to-primary/80 text-primary-foreground shadow-lg shadow-primary/25',
    warning: 'bg-gradient-to-br from-warning to-warning/80 text-warning-foreground shadow-lg shadow-warning/25',
    success: 'bg-gradient-to-br from-success to-success/80 text-success-foreground shadow-lg shadow-success/25',
    destructive: 'bg-gradient-to-br from-destructive to-destructive/80 text-destructive-foreground shadow-lg shadow-destructive/25',
    accent: 'bg-gradient-to-br from-accent to-accent/80 text-accent-foreground shadow-lg shadow-accent/25',
  };

  return (
    <Card className={cn('animate-fade-in transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5', variantStyles[variant])}>
      <CardContent className="p-5">
        <div className="flex items-start justify-between mb-3">
          <div className="space-y-1">
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            <p className="text-2xl sm:text-3xl font-bold tracking-tight">{value}</p>
            {subtitle && (
              <p className="text-xs text-muted-foreground">{subtitle}</p>
            )}
          </div>
          <div className={cn('rounded-xl p-3', iconStyles[iconVariant || variant])}>
            {icon}
          </div>
        </div>
        {onViewDetails && (
          <Button
            variant="outline"
            size="sm"
            className="w-full text-xs"
            onClick={onViewDetails}
          >
            <Eye className="h-3 w-3 mr-1" />
            View Details
          </Button>
        )}
      </CardContent>
    </Card>
  );
};

interface KPICardsProps {
  stats: {
    openOrders: number;
    partialOrders: number;
    closedOrders: number;
    totalPendingQty: number;
    totalValue: number;
    activeAlerts: number;
  };
  orders?: Order[];
  alerts?: Alert[];
}

type DetailType = 'open' | 'partial' | 'closed' | 'pendingQty' | 'pendingValue' | 'alerts' | null;

const KPIDetailsDialog = ({ 
  type, 
  isOpen, 
  onClose, 
  orders = [], 
  alerts = [] 
}: { 
  type: DetailType; 
  isOpen: boolean; 
  onClose: () => void;
  orders: Order[];
  alerts: Alert[];
}) => {
  const formatCurrency = (value: number) => {
    if (value >= 10000000) {
      return `₹${(value / 10000000).toFixed(2)} Cr`;
    } else if (value >= 100000) {
      return `₹${(value / 100000).toFixed(2)} L`;
    }
    return `₹${value.toLocaleString('en-IN')}`;
  };

  const getTitle = () => {
    switch (type) {
      case 'open': return 'Open Orders';
      case 'partial': return 'Partial Orders';
      case 'closed': return 'Closed Orders';
      case 'pendingQty': return 'Pending Quantity Breakdown';
      case 'pendingValue': return 'Pending Value Breakdown';
      case 'alerts': return 'Active Alerts';
      default: return 'Details';
    }
  };

  const getFilteredOrders = () => {
    switch (type) {
      case 'open': return orders.filter(o => o.status === 'open');
      case 'partial': return orders.filter(o => o.status === 'partial');
      case 'closed': return orders.filter(o => o.status === 'closed');
      case 'pendingQty':
      case 'pendingValue': return orders.filter(o => o.status !== 'closed');
      default: return [];
    }
  };

  const renderContent = () => {
    if (type === 'alerts') {
      return (
        <div className="space-y-3 max-h-[60vh] overflow-y-auto">
          {alerts.length === 0 ? (
            <p className="text-muted-foreground text-center py-4">No active alerts</p>
          ) : (
            alerts.map((alert) => (
              <div key={alert.id} className="p-4 border rounded-lg">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className={cn(
                        "px-2 py-1 rounded text-xs font-medium",
                        alert.severity === 'critical' 
                          ? "bg-destructive/10 text-destructive" 
                          : "bg-warning/10 text-warning"
                      )}>
                        {alert.severity}
                      </span>
                      <span className="text-xs text-muted-foreground">{alert.type.replace('_', ' ')}</span>
                    </div>
                    <p className="font-medium mb-1">{alert.message}</p>
                    <div className="text-sm text-muted-foreground">
                      <span>{alert.poNumber}</span> • <span>{alert.clientName}</span> • <span>{new Date(alert.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      );
    }

    const filteredOrders = getFilteredOrders();
    
    if (filteredOrders.length === 0) {
      return <p className="text-muted-foreground text-center py-4">No orders found</p>;
    }

    return (
      <div className="space-y-3 max-h-[60vh] overflow-y-auto">
        {filteredOrders.map((order) => {
          const dispatched = order.dispatches.reduce((sum, d) => sum + d.quantityDispatched, 0);
          const pending = order.totalQuantity - dispatched;
          const pendingValue = pending * order.poRatePerKg * 1000;

          return (
            <div key={order.id} className="p-4 border rounded-lg">
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-semibold">{order.poNumber}</span>
                    <span className="text-xs px-2 py-1 rounded bg-muted">{order.status}</span>
                  </div>
                  <p className="text-sm text-muted-foreground mb-2">
                    {order.clientName} • {order.productName}
                  </p>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <span className="text-muted-foreground">Total:</span> {order.totalQuantity}T
                    </div>
                    <div>
                      <span className="text-muted-foreground">Dispatched:</span> {dispatched}T
                    </div>
                    {(type === 'pendingQty' || type === 'pendingValue') && (
                      <>
                        <div>
                          <span className="text-muted-foreground">Pending:</span> {pending}T
                        </div>
                        {type === 'pendingValue' && (
                          <div>
                            <span className="text-muted-foreground">Value:</span> {formatCurrency(pendingValue)}
                          </div>
                        )}
                      </>
                    )}
                    <div>
                      <span className="text-muted-foreground">Rate:</span> ₹{order.poRatePerKg}/kg
                    </div>
                    <div>
                      <span className="text-muted-foreground">Order Date:</span> {new Date(order.orderDate).toLocaleDateString()}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader className="pr-6">
          <DialogTitle>{getTitle()}</DialogTitle>
          <DialogDescription>
            {type === 'alerts' 
              ? `Showing ${alerts.length} active alert${alerts.length !== 1 ? 's' : ''}`
              : `Showing ${getFilteredOrders().length} order${getFilteredOrders().length !== 1 ? 's' : ''}`
            }
          </DialogDescription>
        </DialogHeader>
        {renderContent()}
      </DialogContent>
    </Dialog>
  );
};

export const KPICards = ({ stats, orders = [], alerts = [] }: KPICardsProps) => {
  const [detailType, setDetailType] = useState<DetailType>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  const formatCurrency = (value: number) => {
    if (value >= 10000000) {
      return `₹${(value / 10000000).toFixed(2)} Cr`;
    } else if (value >= 100000) {
      return `₹${(value / 100000).toFixed(2)} L`;
    }
    return `₹${value.toLocaleString('en-IN')}`;
  };

  const handleViewDetails = (type: DetailType) => {
    setDetailType(type);
    setIsDetailsOpen(true);
  };

  return (
    <>
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
      <KPICard
        title="Open Orders"
        value={stats.openOrders}
        subtitle="Awaiting dispatch"
        icon={<Package className="h-5 w-5" />}
        variant="accent"
          onViewDetails={() => handleViewDetails('open')}
      />
      <KPICard
        title="Partial Orders"
        value={stats.partialOrders}
        subtitle="In progress"
        icon={<Clock className="h-5 w-5" />}
        variant="warning"
          onViewDetails={() => handleViewDetails('partial')}
      />
      <KPICard
        title="Closed Orders"
        value={stats.closedOrders}
        subtitle="Completed"
        icon={<CheckCircle className="h-5 w-5" />}
        variant="success"
          onViewDetails={() => handleViewDetails('closed')}
      />
      <KPICard
        title="Pending Quantity"
        value={`${stats.totalPendingQty}T`}
        subtitle="Total across all POs"
        icon={<TrendingUp className="h-5 w-5" />}
          onViewDetails={() => handleViewDetails('pendingQty')}
      />
      <KPICard
        title="Pending Value"
        value={formatCurrency(stats.totalValue)}
        subtitle="Outstanding amount"
        icon={<IndianRupee className="h-5 w-5" />}
          onViewDetails={() => handleViewDetails('pendingValue')}
      />
      <KPICard
        title="Active Alerts"
        value={stats.activeAlerts}
        subtitle="Require attention"
        icon={<AlertTriangle className="h-5 w-5" />}
        variant="default"
        iconVariant={stats.activeAlerts > 0 ? 'destructive' : 'default'}
        onViewDetails={() => handleViewDetails('alerts')}
      />
      </div>
      <KPIDetailsDialog
        type={detailType}
        isOpen={isDetailsOpen}
        onClose={() => setIsDetailsOpen(false)}
        orders={orders}
        alerts={alerts}
      />
    </>
  );
};