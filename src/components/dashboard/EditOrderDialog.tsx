import { useState, useMemo, useEffect } from 'react';
import { Plus, Trash2, CalendarPlus, Package, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card } from '@/components/ui/card';
import { Order, Dispatch } from '@/types/order';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

interface ScheduledDispatch {
  id: string;
  quantity: string;
  date: string;
}

interface Product {
  id: string;
  name: string;
  quantity: string;
  rate: string;
  scheduledDispatches: ScheduledDispatch[];
  isNewProduct?: boolean;
}

interface EditOrderDialogProps {
  order: Order | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  clients: string[];
  existingOrders?: Order[];
  onSave: (order: Order) => void;
}

export const EditOrderDialog = ({ order, open, onOpenChange, clients, existingOrders = [], onSave }: EditOrderDialogProps) => {
  const [formData, setFormData] = useState({
    poNumber: '',
    clientName: '',
    newClientName: '',
    orderDate: '',
    notes: '',
  });
  
  const [products, setProducts] = useState<Product[]>([]);

  // Get available products from existing orders
  const availableProducts = useMemo(() => {
    const productSet = new Set<string>();
    existingOrders.forEach(order => {
      if (order.productName) {
        productSet.add(order.productName);
      }
    });
    return Array.from(productSet).sort();
  }, [existingOrders]);

  // Initialize form data from order
  useEffect(() => {
    if (order) {
      setFormData({
        poNumber: order.poNumber,
        clientName: order.clientName,
        newClientName: '',
        orderDate: order.orderDate,
        notes: order.notes || '',
      });

      // Convert order to products format
      // Combine scheduled dispatches and actual dispatches for display
      const allDispatches = [
        ...(order.dispatches || []),
        ...(order.scheduledDispatches || [])
      ];

      // Convert dispatches to scheduled dispatches format
      const scheduledDispatches: ScheduledDispatch[] = allDispatches.length > 0
        ? allDispatches.map((dispatch, index) => ({
            id: dispatch.id || `dispatch-${index}`,
            quantity: dispatch.quantityDispatched.toString(),
            date: dispatch.dispatchDate,
          }))
        : [{ id: '1', quantity: '', date: '' }];

      setProducts([
        {
          id: '1',
          name: order.productName || '',
          quantity: order.totalQuantity.toString(),
          rate: order.poRatePerKg.toString(),
          scheduledDispatches,
          isNewProduct: order.productName ? !availableProducts.includes(order.productName) : false
        }
      ]);
    }
  }, [order, availableProducts]);

  const addProduct = () => {
    setProducts(prev => [
      ...prev,
      {
        id: Date.now().toString(),
        name: '',
        quantity: '',
        rate: '',
        scheduledDispatches: [{ id: Date.now().toString(), quantity: '', date: '' }],
        isNewProduct: false
      }
    ]);
  };

  const removeProduct = (productId: string) => {
    if (products.length > 1) {
      setProducts(prev => prev.filter(p => p.id !== productId));
    }
  };

  const updateProduct = (productId: string, field: 'name' | 'quantity' | 'rate', value: string) => {
    setProducts(prev => prev.map(p => {
      if (p.id === productId) {
        if (field === 'name' && value === 'new') {
          return { ...p, name: '', isNewProduct: true };
        }
        if (field === 'name' && value !== 'new' && availableProducts.includes(value)) {
          return { ...p, name: value, isNewProduct: false };
        }
        return { ...p, [field]: value };
      }
      return p;
    }));
  };

  const addDispatchRow = (productId: string) => {
    setProducts(prev => prev.map(p => {
      if (p.id === productId) {
        return {
          ...p,
          scheduledDispatches: [
            ...p.scheduledDispatches,
            { id: Date.now().toString(), quantity: '', date: '' }
          ]
        };
      }
      return p;
    }));
  };

  const removeDispatchRow = (productId: string, dispatchId: string) => {
    setProducts(prev => prev.map(p => {
      if (p.id === productId && p.scheduledDispatches.length > 1) {
        return {
          ...p,
          scheduledDispatches: p.scheduledDispatches.filter(d => d.id !== dispatchId)
        };
      }
      return p;
    }));
  };

  const updateDispatchRow = (productId: string, dispatchId: string, field: 'quantity' | 'date', value: string) => {
    setProducts(prev => prev.map(p => {
      if (p.id === productId) {
        return {
          ...p,
          scheduledDispatches: p.scheduledDispatches.map(d => 
            d.id === dispatchId ? { ...d, [field]: value } : d
          )
        };
      }
      return p;
    }));
  };

  const getTotalScheduled = (productId: string) => {
    const product = products.find(p => p.id === productId);
    if (!product) return 0;
    return product.scheduledDispatches.reduce((sum, d) => {
      const qty = parseFloat(d.quantity) || 0;
      return sum + qty;
    }, 0);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const clientName = formData.clientName === 'new' ? formData.newClientName : formData.clientName;
    
    if (!formData.poNumber || !clientName) {
      toast({
        title: "Missing fields",
        description: "Please fill in PO Number and Client",
        variant: "destructive",
      });
      return;
    }

    const validProducts = products.filter(p => p.name && p.quantity && p.rate);
    if (validProducts.length === 0) {
      toast({
        title: "Missing products",
        description: "Please add at least one product with name, quantity, and rate",
        variant: "destructive",
      });
      return;
    }

    if (!order) return;

    // Process each product and create orders
    // For now, we'll update the single order (can be extended for multiple products)
    const product = validProducts[0];
    
    // Create dispatches from schedule (as planned, not executed)
    const plannedDispatches: Dispatch[] = product.scheduledDispatches
      .filter(sd => sd.quantity && sd.date)
      .map((sd, index) => ({
        id: sd.id || `dispatch-${Date.now()}-${index}`,
        batchNo: `B${String(index + 1).padStart(3, '0')}`,
        quantityDispatched: parseFloat(sd.quantity),
        dispatchDate: sd.date,
        invoiceRaised: false,
        pricingAsPerPO: true,
        isPlanned: true,
        audit: {
          createdBy: 'Current User',
          createdAt: new Date().toISOString(),
        },
      }));

    // Find earliest scheduled date
    const validDates = product.scheduledDispatches
      .filter(sd => sd.date)
      .map(sd => sd.date)
      .sort();
  
    const updatedOrder: Order = {
      ...order,
      poNumber: formData.poNumber,
      clientName,
      productName: product.name,
      totalQuantity: parseFloat(product.quantity),
      poRatePerKg: parseFloat(product.rate),
      orderDate: formData.orderDate,
      status: order.status, // Keep existing status
      nextScheduledDate: validDates[0] || undefined,
      notes: formData.notes || undefined,
      scheduledDispatches: plannedDispatches.length > 0 ? plannedDispatches : undefined,
      dispatches: order.dispatches, // Keep existing dispatches
      audit: {
        ...order.audit,
        updatedBy: 'Current User',
        updatedAt: new Date().toISOString(),
      },
    };

    onSave(updatedOrder);
    onOpenChange(false);
    
    toast({
      title: "Order updated!",
      description: `${formData.poNumber} has been updated successfully`,
    });
  };

  const resetForm = () => {
    if (order) {
      setFormData({
        poNumber: order.poNumber,
        clientName: order.clientName,
        newClientName: '',
        orderDate: order.orderDate,
        notes: order.notes || '',
      });
      
      const allDispatches = [
        ...(order.dispatches || []),
        ...(order.scheduledDispatches || [])
      ];

      const scheduledDispatches: ScheduledDispatch[] = allDispatches.length > 0
        ? allDispatches.map((dispatch, index) => ({
            id: dispatch.id || `dispatch-${index}`,
            quantity: dispatch.quantityDispatched.toString(),
            date: dispatch.dispatchDate,
          }))
        : [{ id: '1', quantity: '', date: '' }];

      setProducts([
        {
          id: '1',
          name: order.productName || '',
          quantity: order.totalQuantity.toString(),
          rate: order.poRatePerKg.toString(),
          scheduledDispatches,
          isNewProduct: order.productName ? !availableProducts.includes(order.productName) : false
        }
      ]);
    }
  };

  const handleOpenChange = (isOpen: boolean) => {
    onOpenChange(isOpen);
    if (!isOpen) {
      resetForm();
    }
  };

  if (!order) return null;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="h-[calc(100dvh-2rem)] max-h-[calc(100dvh-2rem)] gap-0 overflow-hidden p-0 sm:h-auto sm:max-w-[800px]">
        <div className="shrink-0 border-b border-border/50 px-4 pb-3 pt-4 sm:px-6 sm:pt-6">
          <DialogHeader className="space-y-1">
            <DialogTitle className="text-lg sm:text-xl">Edit Purchase Order</DialogTitle>
            <DialogDescription>
              Update order details, products, and dispatch schedules for {order.poNumber}
            </DialogDescription>
          </DialogHeader>
        </div>
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="poNumber">PO Number *</Label>
              <Input
                id="poNumber"
                placeholder="PO#3010"
                value={formData.poNumber}
                onChange={(e) => setFormData({ ...formData, poNumber: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="orderDate">Order Date *</Label>
              <Input
                id="orderDate"
                type="date"
                value={formData.orderDate}
                onChange={(e) => setFormData({ ...formData, orderDate: e.target.value })}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="clientName">Client *</Label>
            <Select
              value={formData.clientName}
              onValueChange={(value) => setFormData({ ...formData, clientName: value })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select client" />
              </SelectTrigger>
              <SelectContent>
                {clients.map((client) => (
                  <SelectItem key={client} value={client}>
                    {client}
                  </SelectItem>
                ))}
                <SelectItem value="new">+ Add New Client</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {formData.clientName === 'new' && (
            <div className="space-y-2">
              <Label htmlFor="newClientName">New Client Name *</Label>
              <Input
                id="newClientName"
                placeholder="Enter client name"
                value={formData.newClientName}
                onChange={(e) => setFormData({ ...formData, newClientName: e.target.value })}
              />
            </div>
          )}

          {/* Products Section */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label className="text-base font-semibold flex items-center gap-2">
                <Package className="h-4 w-4 text-primary shrink-0" />
                Products
              </Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addProduct}
                className="gap-2 shrink-0"
              >
                <Plus className="h-3 w-3" />
                Add Product
              </Button>
            </div>

            <div className="space-y-4">
              {products.map((product, productIndex) => {
                const totalQty = parseFloat(product.quantity) || 0;
                const scheduledQty = getTotalScheduled(product.id);
                const remainingQty = totalQty - scheduledQty;

                return (
                  <Card key={product.id} className="p-4 border-border/50 min-w-0 overflow-hidden">
                    <div className="space-y-4">
                      {/* Product Header */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-muted-foreground">Product {productIndex + 1}</span>
                        </div>
                        {products.length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-destructive"
                            onClick={() => removeProduct(product.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>

                      {/* Product Details */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        <div className="space-y-2">
                          <Label>Product Name *</Label>
                          {availableProducts.length > 0 ? (
                            <>
                              <Select
                                value={product.isNewProduct ? 'new' : (product.name && availableProducts.includes(product.name) ? product.name : undefined)}
                                onValueChange={(value) => updateProduct(product.id, 'name', value)}
                              >
                                <SelectTrigger>
                                  <SelectValue placeholder="Select product" />
                                </SelectTrigger>
                                <SelectContent>
                                  {availableProducts.map((productName) => (
                                    <SelectItem key={productName} value={productName}>
                                      {productName}
                                    </SelectItem>
                                  ))}
                                  <SelectItem value="new">+ Add New Product</SelectItem>
                                </SelectContent>
                              </Select>
                              {product.isNewProduct && (
                                <Input
                                  placeholder="e.g., Sodium Hydroxide"
                                  value={product.name}
                                  onChange={(e) => updateProduct(product.id, 'name', e.target.value)}
                                  className="mt-2"
                                />
                              )}
                            </>
                          ) : (
                            <Input
                              placeholder="e.g., Sodium Hydroxide"
                              value={product.name}
                              onChange={(e) => updateProduct(product.id, 'name', e.target.value)}
                            />
                          )}
                        </div>
                        <div className="space-y-2">
                          <Label>Quantity (Tons) *</Label>
                          <Input
                            type="number"
                            placeholder="100"
                            value={product.quantity}
                            onChange={(e) => updateProduct(product.id, 'quantity', e.target.value)}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Rate (₹/kg) *</Label>
                          <Input
                            type="number"
                            placeholder="55"
                            value={product.rate}
                            onChange={(e) => updateProduct(product.id, 'rate', e.target.value)}
                          />
                        </div>
                      </div>

                      {/* Dispatch Schedule for this Product */}
                      <div className="space-y-3 p-3 bg-muted/30 rounded-lg border border-border/50">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Label className="text-sm font-semibold flex items-center gap-2">
                            <CalendarPlus className="h-3.5 w-3.5 text-primary shrink-0" />
                            Dispatch Schedule
                          </Label>
                          {totalQty > 0 && (
                            <span className={cn(
                              "text-xs font-medium",
                              remainingQty < 0 ? 'text-destructive' : remainingQty === 0 ? 'text-success' : 'text-muted-foreground'
                            )}>
                              {remainingQty === 0 ? '✓ Fully scheduled' : remainingQty < 0 ? `Over by ${Math.abs(remainingQty)}T` : `${remainingQty}T remaining`}
                            </span>
                          )}
                        </div>
                        
                        <div className="space-y-2">
                          {product.scheduledDispatches.map((dispatch, dispatchIndex) => (
                            <div key={dispatch.id} className="flex flex-col gap-2 sm:flex-row sm:items-center min-w-0">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="text-xs text-muted-foreground w-5 shrink-0">{dispatchIndex + 1}.</span>
                                <Input
                                  type="number"
                                  placeholder="Qty (T)"
                                  className="w-full sm:w-20"
                                  value={dispatch.quantity}
                                  onChange={(e) => updateDispatchRow(product.id, dispatch.id, 'quantity', e.target.value)}
                                />
                              </div>
                              <div className="flex items-center gap-2 min-w-0 flex-1">
                                <span className="text-xs text-muted-foreground shrink-0">on</span>
                                <Input
                                  type="date"
                                  className="min-w-0 flex-1"
                                  value={dispatch.date}
                                  onChange={(e) => updateDispatchRow(product.id, dispatch.id, 'date', e.target.value)}
                                />
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 shrink-0 text-muted-foreground hover:text-destructive"
                                  onClick={() => removeDispatchRow(product.id, dispatch.id)}
                                  disabled={product.scheduledDispatches.length === 1}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                        
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="w-full mt-2 border-dashed text-xs"
                          onClick={() => addDispatchRow(product.id)}
                        >
                          <Plus className="h-3 w-3 mr-1" />
                          Add Dispatch Date
                        </Button>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              placeholder="Any special instructions or remarks..."
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            />
          </div>

          </div>
          <DialogFooter className="shrink-0 border-t border-border/50 bg-background px-4 py-3 sm:px-6 sm:py-4">
            <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" className="gradient-primary text-primary-foreground">
              Save Changes
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
