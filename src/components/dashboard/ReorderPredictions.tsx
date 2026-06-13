import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RefreshCw, CalendarDays, TrendingUp, User, Package, DollarSign, Mail, CheckCircle2, Beaker, X, Plus } from 'lucide-react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { format, isToday, isThisWeek, isThisMonth, addDays, isBefore, isAfter, differenceInDays } from 'date-fns';
import { ClientHistory } from '@/types/order';
import { cn } from '@/lib/utils';
import { toast } from '@/hooks/use-toast';
import { useIsMobile } from '@/hooks/use-mobile';
import { buildReorderEmail } from '@/lib/reorderEmail';
import { ReorderEmailDialog } from '@/components/dashboard/ReorderEmailDialog';
import type { NewClientInput } from '@/services/dataService';

interface ReorderPredictionsProps {
  clientHistories: ClientHistory[];
  onClientClick?: (clientName: string) => void;
  onCreateClient?: (input: NewClientInput) => Promise<void>;
}

type FilterType = 'this-week' | '15-days' | 'this-month' | '60-days' | 'custom';

const ReorderPredictions: React.FC<ReorderPredictionsProps> = ({
  clientHistories,
  onClientClick,
  onCreateClient,
}) => {
  const isMobile = useIsMobile();
  const [filter, setFilter] = useState<FilterType>('this-month');
  const [customDateRange, setCustomDateRange] = useState<{ from: Date | undefined; to: Date | undefined }>({
    from: undefined,
    to: undefined,
  });
  const [emailsSent, setEmailsSent] = useState<Set<string>>(new Set());
  const [ordersReceived, setOrdersReceived] = useState<Set<string>>(new Set());
  const [remindersRemoved, setRemindersRemoved] = useState<Set<string>>(new Set());
  const [activeTab, setActiveTab] = useState<string>('all');
  const [isAddClientOpen, setIsAddClientOpen] = useState(false);
  const [isAddingClient, setIsAddingClient] = useState(false);
  const [emailDialogClient, setEmailDialogClient] = useState<
    (ClientHistory & { predictedDate: Date; daysUntil: number; isOverdue: boolean }) | null
  >(null);
  const [newClientData, setNewClientData] = useState({
    clientName: '',
    productName: '',
    avgQuantity: '',
    avgPrice: '',
    avgInterval: '',
    lastOrderDate: new Date().toISOString().split('T')[0],
    predictedReorderDate: '',
  });

  const filteredPredictions = useMemo(() => {
    const now = new Date();
    
    return clientHistories
      .map(client => {
        const predictedDate = new Date(client.predictedReorderDate);
        const daysUntil = differenceInDays(predictedDate, now);
        const isOverdue = isBefore(predictedDate, now);
        
        return {
          ...client,
          predictedDate,
          daysUntil,
          isOverdue,
        };
      })
      .filter(client => {
        // Filter out received orders
        if (ordersReceived.has(client.clientName)) return false;
        // Filter out reminders that have been removed
        if (remindersRemoved.has(client.clientName)) return false;
        
        const predictedDate = client.predictedDate;
        
        switch (filter) {
          case 'this-week':
            return isThisWeek(predictedDate, { weekStartsOn: 1 }) || client.isOverdue;
          case '15-days':
            return (isBefore(predictedDate, addDays(now, 15)) && isAfter(predictedDate, addDays(now, -30))) || client.isOverdue;
          case 'this-month':
            return isThisMonth(predictedDate) || client.isOverdue;
          case '60-days':
            return isBefore(predictedDate, addDays(now, 60)) || client.isOverdue;
          case 'custom':
            if (customDateRange.from && customDateRange.to) {
              return (
                (isAfter(predictedDate, customDateRange.from) && isBefore(predictedDate, customDateRange.to)) ||
                client.isOverdue
              );
            }
            return true;
          default:
            return true;
        }
      })
      .sort((a, b) => a.predictedDate.getTime() - b.predictedDate.getTime());
  }, [clientHistories, filter, customDateRange, ordersReceived, remindersRemoved]);

  // Categorize predictions by urgency
  const categorizedPredictions = useMemo(() => {
    const priority = filteredPredictions.filter(client => !client.isOverdue && client.daysUntil <= 7);
    const upcoming = filteredPredictions.filter(client => !client.isOverdue && client.daysUntil > 7);
    const recentlyMissed = filteredPredictions.filter(client => client.isOverdue && Math.abs(client.daysUntil) <= 7);
    const overdue = filteredPredictions.filter(client => client.isOverdue && Math.abs(client.daysUntil) > 7);
    
    // Order for "Show All": Priority -> Upcoming -> Recently Missed -> Overdue
    const allOrdered = [
      ...priority,
      ...upcoming,
      ...recentlyMissed,
      ...overdue,
    ];
    
    return {
      all: allOrdered,
      priority,
      upcoming,
      recentlyMissed,
      overdue,
    };
  }, [filteredPredictions]);

  const getUrgencyInfo = (daysUntil: number, isOverdue: boolean) => {
    if (isOverdue) {
      // Overdue by more than 7 days - Deep Rose/Red
      if (Math.abs(daysUntil) > 7) {
        return {
          borderColor: 'border-rose-300/40',
          textColor: 'text-rose-700',
          badge: { label: 'Overdue', className: 'bg-rose-50 text-rose-700 border border-rose-200' },
          iconBg: 'bg-rose-100',
          iconColor: 'text-rose-600',
          headerBg: 'bg-rose-50'
        };
      }
      // Overdue by less than or equal to 7 days - Soft Amber
      return {
        borderColor: 'border-amber-300/40',
        textColor: 'text-amber-700',
        badge: { label: 'Overdue', className: 'bg-amber-50 text-amber-700 border border-amber-200' },
        iconBg: 'bg-amber-100',
        iconColor: 'text-amber-600',
        headerBg: 'bg-amber-50'
      };
    }
    // Equal to or less than 7 days - Cyan
    if (daysUntil <= 7) {
      return {
        borderColor: 'border-cyan-300/40',
        textColor: 'text-cyan-700',
        badge: { label: 'Priority', className: 'bg-cyan-50 text-cyan-700 border border-cyan-200' },
        iconBg: 'bg-cyan-100',
        iconColor: 'text-cyan-600',
        headerBg: 'bg-cyan-50'
      };
    }
    // More than 7 days - Sky Blue
    return {
      borderColor: 'border-sky-300/40',
      textColor: 'text-sky-700',
      badge: { label: 'Upcoming', className: 'bg-sky-50 text-sky-700 border border-sky-200' },
      iconBg: 'bg-sky-100',
      iconColor: 'text-sky-600',
      headerBg: 'bg-sky-50'
    };
  };

  const handleSendEmail = (
    client: ClientHistory & { predictedDate: Date; daysUntil: number; isOverdue: boolean },
    e: React.MouseEvent
  ) => {
    e.stopPropagation();
    setEmailDialogClient(client);
  };

  const handleEmailSent = (clientName: string) => {
    setEmailsSent((prev) => new Set(prev).add(clientName));
    setEmailDialogClient(null);
  };

  const handleMarkReceived = (client: ClientHistory & { predictedDate: Date; daysUntil: number; isOverdue: boolean }, e: React.MouseEvent) => {
    e.stopPropagation();
    setOrdersReceived(prev => new Set(prev).add(client.clientName));
    
    toast({
      title: "Order marked as received",
      description: `${client.clientName} has been marked as received`,
    });
  };

  const handleRemoveReminder = (client: ClientHistory & { predictedDate: Date; daysUntil: number; isOverdue: boolean }, e: React.MouseEvent) => {
    e.stopPropagation();
    setRemindersRemoved(prev => new Set(prev).add(client.clientName));
    
    toast({
      title: "Reminder removed",
      description: `${client.clientName} has been removed from reminders`,
    });
  };

  const renderClientCards = (clients: typeof filteredPredictions) => {
    if (clients.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
          <div className="p-4 rounded-full bg-muted/50 w-fit mb-4">
            <RefreshCw className="h-10 w-10 opacity-50" />
          </div>
          <p className="font-medium">No clients in this category</p>
          <p className="text-sm mt-1">Try adjusting your filter criteria</p>
        </div>
      );
    }

    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {clients.map((client, index) => {
          const urgencyInfo = getUrgencyInfo(client.daysUntil, client.isOverdue);
        
        return (
          <div
            key={client.clientName}
            className={cn(
                "group relative rounded-xl border-2 bg-card transition-all duration-200 cursor-pointer",
                "hover:shadow-lg hover:-translate-y-0.5",
                client.isOverdue ? urgencyInfo.borderColor : 'border-border',
                "overflow-hidden"
            )}
            onClick={() => onClientClick?.(client.clientName)}
              style={{ animationDelay: `${index * 50}ms` }}
            >
              {/* Section 1: Header */}
              <div className={cn(
                "p-5 relative",
                urgencyInfo.headerBg || "bg-muted/30"
              )}>
                <Button
                  variant="ghost"
                  size="sm"
                  className="absolute top-3 right-3 h-7 w-7 p-0 hover:bg-destructive/10 hover:text-destructive z-10"
                  onClick={(e) => handleRemoveReminder(client, e)}
                  title="Remove from reminders"
                >
                  <X className="h-4 w-4" />
                </Button>
                
                <div className="flex items-start gap-3 sm:gap-4 pr-12">
                  <div className={cn("p-3 rounded-xl", urgencyInfo.iconBg)}>
                    <User className={cn("h-5 w-5", urgencyInfo.iconColor)} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between mb-2">
                      <h3 className="font-semibold text-base sm:text-lg text-foreground leading-tight break-words">
                        {client.clientName}
                      </h3>
                      <Badge className={cn("text-xs font-medium self-start shrink-0", urgencyInfo.badge.className)}>
                        {urgencyInfo.badge.label}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {client.totalOrders} {client.totalOrders === 1 ? 'order' : 'orders'} • {client.avgInterval} day cycle
                    </p>
                  </div>
                </div>
              </div>
              
              {/* Section 2: Main Info - Centered and Welcoming */}
              <div className="p-5 bg-card space-y-5">
                {/* Key Date Info - Prominent */}
                <div className="text-center space-y-2 pb-4 border-b border-border/30">
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Next Order Expected</p>
                    <p className={cn("text-xl font-bold", urgencyInfo.textColor)}>
                      {format(client.predictedDate, 'dd MMM yyyy')}
                    </p>
                  </div>
                  <div>
                    <p className={cn("text-base font-semibold", urgencyInfo.textColor)}>
                      {client.isOverdue 
                        ? `${Math.abs(client.daysUntil)} days overdue`
                        : client.daysUntil === 0 
                          ? 'Due Today'
                          : `In ${client.daysUntil} days`
                      }
                    </p>
                  </div>
                </div>
                
                {/* Product & Stats - Clean Grid */}
                <div className="space-y-4">
                  <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/30">
                    <Beaker className={cn("h-4 w-4 mt-0.5 shrink-0", urgencyInfo.iconColor)} />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-muted-foreground mb-1">Primary Product</p>
                      <p className="text-sm font-semibold text-foreground line-clamp-2">
                        {(() => {
                          const productCounts: Record<string, number> = {};
                          client.orders.forEach(order => {
                            if (order.productName) {
                              productCounts[order.productName] = (productCounts[order.productName] || 0) + 1;
                            }
                          });
                          const mostCommonProduct = Object.entries(productCounts).sort((a, b) => b[1] - a[1])[0];
                          return mostCommonProduct ? mostCommonProduct[0] : 'N/A';
                        })()}
                      </p>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 rounded-lg bg-muted/30">
                      <div className="flex items-center gap-2 mb-1">
                        <Package className={cn("h-3.5 w-3.5", urgencyInfo.iconColor)} />
                        <span className="text-xs text-muted-foreground">Avg Quantity</span>
                      </div>
                      <p className="text-base font-semibold text-foreground">{client.avgQuantity}T</p>
                    </div>
                    
                    <div className="p-3 rounded-lg bg-muted/30">
                      <div className="flex items-center gap-2 mb-1">
                        <DollarSign className={cn("h-3.5 w-3.5", urgencyInfo.iconColor)} />
                        <span className="text-xs text-muted-foreground">Avg Rate</span>
                      </div>
                      <p className="text-base font-semibold text-foreground">₹{client.avgPrice}/kg</p>
                    </div>
                  </div>
                  
                  <div className="pt-2">
                    <p className="text-xs text-muted-foreground">
                      Last order on {format(new Date(client.lastOrderDate), 'dd MMM yyyy')}
                    </p>
                  </div>
                </div>
              </div>
              
              {/* Section 3: Footer Actions */}
              <div className="px-5 py-4 bg-muted/20 border-t border-border/50 space-y-3">
                {emailsSent.has(client.clientName) && (
                  <Badge variant="outline" className="text-xs bg-primary/10 text-primary border-primary/20 w-full justify-center">
                    <Mail className="h-2.5 w-2.5 mr-1" />
                    Email sent
                  </Badge>
                )}
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-8 text-xs gap-2 flex-1 hover:bg-primary/10 hover:text-primary"
                    onClick={(e) => handleSendEmail(client, e)}
                  >
                    <Mail className="h-3.5 w-3.5" />
                    {emailsSent.has(client.clientName) ? 'Resend' : 'Send Email'}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-8 text-xs gap-2 flex-1 hover:bg-success/10 hover:text-success"
                    onClick={(e) => handleMarkReceived(client, e)}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Mark Received
                  </Button>
                </div>
            </div>
          </div>
        );
        })}
      </div>
    );
  };

  return (
    <>
    <Card className="overflow-hidden border-border/50 shadow-sm">
      <CardHeader className="pb-4 border-b border-border/50">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <RefreshCw className="h-5 w-5 text-primary shrink-0 mt-0.5 sm:mt-0" />
            <div className="min-w-0">
              <CardTitle className="text-lg sm:text-xl font-semibold">Client Reorder Forecast</CardTitle>
              <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">Predict and track client reorder patterns</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 shrink-0">
            <Badge variant="outline" className="bg-muted/50">
              {filteredPredictions.length} {filteredPredictions.length === 1 ? 'client' : 'clients'}
          </Badge>
            <Dialog open={isAddClientOpen} onOpenChange={setIsAddClientOpen}>
              <DialogTrigger asChild>
                <Button size="sm" className="gap-2 w-full sm:w-auto">
                  <Plus className="h-4 w-4" />
                  Add New Client
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                  <DialogTitle>Add New Client</DialogTitle>
                  <DialogDescription>
                    Add a new client with their requirements to track reorder forecasts
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={async (e) => {
                  e.preventDefault();
                  if (!newClientData.clientName || !newClientData.productName || !newClientData.avgQuantity || !newClientData.avgPrice || !newClientData.avgInterval || !newClientData.predictedReorderDate) {
                    toast({
                      title: "Missing fields",
                      description: "Please fill in all required fields",
                      variant: "destructive",
                    });
                    return;
                  }

                  if (!onCreateClient) {
                    toast({
                      title: "Cannot add client",
                      description: "Save is not available. Please refresh the page.",
                      variant: "destructive",
                    });
                    return;
                  }

                  setIsAddingClient(true);
                  try {
                    await onCreateClient({
                      clientName: newClientData.clientName.trim(),
                      productName: newClientData.productName.trim(),
                      avgQuantity: parseFloat(newClientData.avgQuantity),
                      avgPrice: parseFloat(newClientData.avgPrice),
                      avgInterval: parseInt(newClientData.avgInterval, 10),
                      lastOrderDate: newClientData.lastOrderDate,
                      predictedReorderDate: newClientData.predictedReorderDate,
                    });

                    toast({
                      title: "Client added",
                      description: `${newClientData.clientName} has been added successfully`,
                    });

                    setNewClientData({
                      clientName: '',
                      productName: '',
                      avgQuantity: '',
                      avgPrice: '',
                      avgInterval: '',
                      lastOrderDate: new Date().toISOString().split('T')[0],
                      predictedReorderDate: '',
                    });
                    setIsAddClientOpen(false);
                  } catch (err) {
                    const message = err instanceof Error ? err.message : 'Please try again.';
                    const isDuplicate = message.toLowerCase().includes('duplicate') || message.includes('clients_name_unique');
                    toast({
                      title: isDuplicate ? 'Client already exists' : 'Could not add client',
                      description: isDuplicate
                        ? 'A client with this name already exists.'
                        : message,
                      variant: 'destructive',
                    });
                  } finally {
                    setIsAddingClient(false);
                  }
                }} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="clientName">Client Name *</Label>
                    <Input
                      id="clientName"
                      placeholder="e.g., ABC Industries"
                      value={newClientData.clientName}
                      onChange={(e) => setNewClientData({ ...newClientData, clientName: e.target.value })}
                      required
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="productName">Product Name *</Label>
                    <Input
                      id="productName"
                      placeholder="e.g., Sodium Hydroxide"
                      value={newClientData.productName}
                      onChange={(e) => setNewClientData({ ...newClientData, productName: e.target.value })}
                      required
                    />
                  </div>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="avgQuantity">Average Quantity (T) *</Label>
                      <Input
                        id="avgQuantity"
                        type="number"
                        placeholder="e.g., 50"
                        value={newClientData.avgQuantity}
                        onChange={(e) => setNewClientData({ ...newClientData, avgQuantity: e.target.value })}
                        required
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="avgPrice">Average Rate (₹/kg) *</Label>
                      <Input
                        id="avgPrice"
                        type="number"
                        placeholder="e.g., 45"
                        value={newClientData.avgPrice}
                        onChange={(e) => setNewClientData({ ...newClientData, avgPrice: e.target.value })}
                        required
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="avgInterval">Average Order Interval (days) *</Label>
                    <Input
                      id="avgInterval"
                      type="number"
                      placeholder="e.g., 45"
                      value={newClientData.avgInterval}
                      onChange={(e) => setNewClientData({ ...newClientData, avgInterval: e.target.value })}
                      required
                    />
                  </div>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="lastOrderDate">Last Order Date *</Label>
                      <Input
                        id="lastOrderDate"
                        type="date"
                        value={newClientData.lastOrderDate}
                        onChange={(e) => setNewClientData({ ...newClientData, lastOrderDate: e.target.value })}
                        required
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="predictedReorderDate">Predicted Reorder Date *</Label>
                      <Input
                        id="predictedReorderDate"
                        type="date"
                        value={newClientData.predictedReorderDate}
                        onChange={(e) => setNewClientData({ ...newClientData, predictedReorderDate: e.target.value })}
                        required
                      />
                    </div>
                  </div>
                  
                  <div className="flex justify-end gap-2 pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsAddClientOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" disabled={isAddingClient}>
                      {isAddingClient ? 'Adding…' : 'Add Client'}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>
        
        <div className="flex items-center gap-2 mt-4 overflow-x-auto flex-nowrap pb-1 -mx-1 px-1 sm:flex-wrap sm:overflow-visible sm:pb-0 sm:mx-0 sm:px-0">
          {[
            { key: 'this-week', label: 'This Week' },
            { key: '15-days', label: '15 Days' },
            { key: 'this-month', label: 'This Month' },
            { key: '60-days', label: '60 Days' },
          ].map(({ key, label }) => (
            <Button
              key={key}
              variant={filter === key ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilter(key as FilterType)}
              className={cn(
                "text-xs h-8",
                filter === key && "gradient-primary text-primary-foreground"
              )}
            >
              {label}
            </Button>
          ))}
          
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant={filter === 'custom' ? 'default' : 'outline'}
                size="sm"
                className={cn(
                  "text-xs h-8",
                  filter === 'custom' && "gradient-primary text-primary-foreground"
                )}
              >
                <CalendarDays className="h-3 w-3 mr-1.5" />
                Custom
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="end">
              <Calendar
                mode="range"
                selected={{ from: customDateRange.from, to: customDateRange.to }}
                onSelect={(range) => {
                  setCustomDateRange({ from: range?.from, to: range?.to });
                  if (range?.from && range?.to) setFilter('custom');
                }}
                numberOfMonths={isMobile ? 1 : 2}
              />
            </PopoverContent>
          </Popover>
        </div>
      </CardHeader>
      
      <CardContent className="p-4 sm:p-6">
        {filteredPredictions.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
            <div className="p-4 rounded-full bg-muted/50 w-fit mb-4">
              <RefreshCw className="h-10 w-10 opacity-50" />
            </div>
            <p className="font-medium">No reorder predictions for this period</p>
            <p className="text-sm mt-1">Try adjusting your filter criteria</p>
          </div>
        ) : (
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="w-full justify-start border-b rounded-none h-auto p-0 bg-transparent py-3 overflow-x-auto flex-nowrap">
              <TabsTrigger 
                value="all" 
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent"
              >
                Show All
                <Badge className="ml-2 bg-muted text-muted-foreground border border-border">
                  {categorizedPredictions.all.length}
                </Badge>
              </TabsTrigger>
              <TabsTrigger 
                value="priority" 
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-cyan-500 data-[state=active]:bg-transparent"
              >
                Priority
                <Badge className="ml-2 bg-cyan-50 text-cyan-700 border border-cyan-200">
                  {categorizedPredictions.priority.length}
                </Badge>
              </TabsTrigger>
              <TabsTrigger 
                value="upcoming" 
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent"
              >
                Upcoming
                <Badge className="ml-2 bg-primary/10 text-primary border-primary/20">
                  {categorizedPredictions.upcoming.length}
                </Badge>
              </TabsTrigger>
              <TabsTrigger 
                value="recentlyMissed" 
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-warning data-[state=active]:bg-transparent"
              >
                Recently Missed
                <Badge className="ml-2 bg-warning/10 text-warning border-warning/20">
                  {categorizedPredictions.recentlyMissed.length}
                </Badge>
              </TabsTrigger>
              <TabsTrigger 
                value="overdue" 
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-destructive data-[state=active]:bg-transparent"
              >
                Overdue
                <Badge className="ml-2 bg-destructive/10 text-destructive border-destructive/20">
                  {categorizedPredictions.overdue.length}
                  </Badge>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="all" className="mt-6">
              {renderClientCards(categorizedPredictions.all)}
            </TabsContent>
            <TabsContent value="priority" className="mt-6">
              {renderClientCards(categorizedPredictions.priority)}
            </TabsContent>
            <TabsContent value="upcoming" className="mt-6">
              {renderClientCards(categorizedPredictions.upcoming)}
            </TabsContent>
            <TabsContent value="recentlyMissed" className="mt-6">
              {renderClientCards(categorizedPredictions.recentlyMissed)}
            </TabsContent>
            <TabsContent value="overdue" className="mt-6">
              {renderClientCards(categorizedPredictions.overdue)}
            </TabsContent>
          </Tabs>
        )}
      </CardContent>
    </Card>

    {emailDialogClient && (
      <ReorderEmailDialog
        open
        onOpenChange={(open) => {
          if (!open) setEmailDialogClient(null);
        }}
        clientName={emailDialogClient.clientName}
        initialContent={buildReorderEmail(emailDialogClient)}
        onSent={() => handleEmailSent(emailDialogClient.clientName)}
      />
    )}
    </>
  );
};

export default ReorderPredictions;
