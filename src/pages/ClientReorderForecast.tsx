import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from '@/hooks/use-toast';
import { RefreshCw, CalendarDays, TrendingUp, User, Package, DollarSign, ArrowLeft, Plus } from 'lucide-react';
import { format, isThisWeek, isThisMonth, addDays, isBefore, isAfter, differenceInDays } from 'date-fns';
import { ClientHistory } from '@/types/order';
import { cn } from '@/lib/utils';
import { useClientForecastData } from '@/hooks/useDashboardData';
import { useIsMobile } from '@/hooks/use-mobile';
import { DashboardHeader } from '@/components/dashboard/DashboardHeader';
import { ClientHistoryDrawer } from '@/components/dashboard/ClientHistoryDrawer';

type FilterType = 'this-week' | '15-days' | 'this-month' | '60-days' | 'all' | 'custom';

const ClientReorderForecast = () => {
  const isMobile = useIsMobile();
  const navigate = useNavigate();
  const { clientHistories, isLoading, createClient } = useClientForecastData();
  const [filter, setFilter] = useState<FilterType>('this-month');
  const [customDateRange, setCustomDateRange] = useState<{ from: Date | undefined; to: Date | undefined }>({
    from: undefined,
    to: undefined,
  });
  const [selectedClient, setSelectedClient] = useState<ClientHistory | null>(null);
  const [isClientHistoryOpen, setIsClientHistoryOpen] = useState(false);
  const [isAddClientOpen, setIsAddClientOpen] = useState(false);
  const [newClientData, setNewClientData] = useState({
    clientName: '',
    contactEmail: '',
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
          case 'all':
            return true;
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
  }, [clientHistories, filter, customDateRange]);

  const getUrgencyStyle = (daysUntil: number, isOverdue: boolean) => {
    if (isOverdue) return 'border-l-4 border-l-destructive bg-destructive/5';
    if (daysUntil <= 7) return 'border-l-4 border-l-warning bg-warning/5';
    if (daysUntil <= 14) return 'border-l-4 border-l-accent bg-accent/5';
    return 'border-l-4 border-l-success bg-success/5';
  };

  const getUrgencyBadge = (daysUntil: number, isOverdue: boolean) => {
    if (isOverdue) return { label: 'Overdue', className: 'bg-destructive text-destructive-foreground' };
    if (daysUntil <= 7) return { label: 'This Week', className: 'bg-warning text-warning-foreground' };
    if (daysUntil <= 14) return { label: '2 Weeks', className: 'bg-accent text-accent-foreground' };
    return { label: 'Upcoming', className: 'bg-success text-success-foreground' };
  };

  const handleViewClientHistory = (client: ClientHistory) => {
    setSelectedClient(client);
    setIsClientHistoryOpen(true);
  };

  const stats = useMemo(() => {
    const overdue = filteredPredictions.filter(c => c.isOverdue).length;
    const thisWeek = filteredPredictions.filter(c => !c.isOverdue && c.daysUntil <= 7).length;
    const thisMonth = filteredPredictions.filter(c => !c.isOverdue && c.daysUntil <= 30).length;
    
    return {
      total: filteredPredictions.length,
      overdue,
      thisWeek,
      thisMonth,
    };
  }, [filteredPredictions]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-sm text-muted-foreground">Loading forecast…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <DashboardHeader alertCount={0} alerts={[]} />
      
      <main className="container mx-auto py-4 sm:py-6 space-y-4 sm:space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start sm:items-center gap-3 sm:gap-4 min-w-0">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate('/')}
              className="hover:bg-primary/10 shrink-0"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Client Reorder Forecast</h1>
              <p className="text-xs sm:text-sm text-muted-foreground">Predict and track client reorder patterns</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Dialog open={isAddClientOpen} onOpenChange={setIsAddClientOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2 w-full sm:w-auto">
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

                try {
                  await createClient({
                    clientName: newClientData.clientName,
                    contactEmail: newClientData.contactEmail || undefined,
                    productName: newClientData.productName,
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
                    contactEmail: '',
                    productName: '',
                    avgQuantity: '',
                    avgPrice: '',
                    avgInterval: '',
                    lastOrderDate: new Date().toISOString().split('T')[0],
                    predictedReorderDate: '',
                  });
                  setIsAddClientOpen(false);
                } catch {
                  toast({
                    title: "Could not add client",
                    description: "Please try again.",
                    variant: "destructive",
                  });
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
                  <Label htmlFor="contactEmail">Contact Email</Label>
                  <Input
                    id="contactEmail"
                    type="email"
                    placeholder="client@company.com"
                    value={newClientData.contactEmail}
                    onChange={(e) => setNewClientData({ ...newClientData, contactEmail: e.target.value })}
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
                  <Button type="submit">
                    Add Client
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Clients</p>
                  <p className="text-2xl font-bold">{stats.total}</p>
                </div>
                <div className="p-2 rounded-lg bg-primary/10">
                  <User className="h-5 w-5 text-primary" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Overdue</p>
                  <p className="text-2xl font-bold text-destructive">{stats.overdue}</p>
                </div>
                <div className="p-2 rounded-lg bg-destructive/10">
                  <CalendarDays className="h-5 w-5 text-destructive" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">This Week</p>
                  <p className="text-2xl font-bold text-warning">{stats.thisWeek}</p>
                </div>
                <div className="p-2 rounded-lg bg-warning/10">
                  <TrendingUp className="h-5 w-5 text-warning" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">This Month</p>
                  <p className="text-2xl font-bold text-success">{stats.thisMonth}</p>
                </div>
                <div className="p-2 rounded-lg bg-success/10">
                  <RefreshCw className="h-5 w-5 text-success" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Forecast Card */}
        <Card className="bg-card/50 backdrop-blur border-border/50">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg font-semibold flex items-center gap-2">
                <div className="p-2 rounded-lg bg-gradient-to-br from-accent to-accent/50">
                  <RefreshCw className="h-4 w-4 text-accent-foreground" />
                </div>
                Reorder Predictions
              </CardTitle>
              <Badge variant="outline" className="bg-accent/10 text-accent border-accent/30">
                {filteredPredictions.length} clients
              </Badge>
            </div>
            
            {/* Filter Buttons */}
            <div className="flex items-center gap-2 mt-3 overflow-x-auto pb-1 -mx-1 px-1 sm:flex-wrap sm:overflow-visible sm:pb-0 sm:mx-0 sm:px-0">
              {[
                { key: 'all', label: 'All' },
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
                    "text-xs",
                    filter === key && "bg-gradient-to-r from-accent to-primary"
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
                      "text-xs",
                      filter === 'custom' && "bg-gradient-to-r from-accent to-primary"
                    )}
                  >
                    <CalendarDays className="h-3 w-3 mr-1" />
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
          
          <CardContent className="space-y-3 max-h-[600px] overflow-y-auto">
            {filteredPredictions.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <RefreshCw className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p>No reorder predictions for this period</p>
              </div>
            ) : (
              filteredPredictions.map((client) => {
                const urgency = getUrgencyBadge(client.daysUntil, client.isOverdue);
                
                return (
                  <div
                    key={client.clientName}
                    className={cn(
                      "p-4 rounded-lg transition-all hover:shadow-md cursor-pointer",
                      getUrgencyStyle(client.daysUntil, client.isOverdue)
                    )}
                    onClick={() => handleViewClientHistory(client)}
                  >
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between mb-3">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="p-1.5 rounded-full bg-primary/10 shrink-0">
                          <User className="h-4 w-4 text-primary" />
                        </div>
                        <span className="font-semibold text-foreground break-words">{client.clientName}</span>
                      </div>
                      <Badge className={cn(urgency.className, "self-start shrink-0")}>
                        {urgency.label}
                      </Badge>
                    </div>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <CalendarDays className="h-3.5 w-3.5" />
                        <span>
                          {client.isOverdue ? 'Expected: ' : 'Predicted: '}
                          <span className="text-foreground font-medium">
                            {format(client.predictedDate, 'MMM dd, yyyy')}
                          </span>
                        </span>
                      </div>
                      
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <TrendingUp className="h-3.5 w-3.5" />
                        <span>
                          Cycle: <span className="text-foreground font-medium">{client.avgInterval} days</span>
                        </span>
                      </div>
                      
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Package className="h-3.5 w-3.5" />
                        <span>
                          Avg Qty: <span className="text-foreground font-medium">{client.avgQuantity}T</span>
                        </span>
                      </div>
                      
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <DollarSign className="h-3.5 w-3.5" />
                        <span>
                          Avg Rate: <span className="text-foreground font-medium">₹{client.avgPrice}/kg</span>
                        </span>
                      </div>
                    </div>
                    
                    <div className="mt-3 pt-3 border-t border-border/50 flex items-center justify-between text-xs text-muted-foreground">
                      <span>Last order: {format(new Date(client.lastOrderDate), 'MMM dd, yyyy')}</span>
                      <span className="font-medium">
                        {client.isOverdue 
                          ? `${Math.abs(client.daysUntil)} days overdue`
                          : client.daysUntil === 0 
                            ? 'Today'
                            : `In ${client.daysUntil} days`
                        }
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </main>

      {/* Client History Drawer */}
      <ClientHistoryDrawer
        client={selectedClient}
        isOpen={isClientHistoryOpen}
        onClose={() => setIsClientHistoryOpen(false)}
      />
    </div>
  );
};

export default ClientReorderForecast;

