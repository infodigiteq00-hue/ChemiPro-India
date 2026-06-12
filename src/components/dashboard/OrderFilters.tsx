import { Search, Filter, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { OrderStatus } from '@/types/order';

interface OrderFiltersProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectedClient: string;
  onClientChange: (value: string) => void;
  selectedStatus: OrderStatus | 'all';
  onStatusChange: (value: OrderStatus | 'all') => void;
  clients: string[];
  onClearFilters: () => void;
  hasActiveFilters: boolean;
}

export const OrderFilters = ({
  searchQuery,
  onSearchChange,
  selectedClient,
  onClientChange,
  selectedStatus,
  onStatusChange,
  clients,
  onClearFilters,
  hasActiveFilters,
}: OrderFiltersProps) => {
  return (
    <div className="flex flex-col gap-3 w-full min-w-0">
      <div className="relative w-full min-w-0">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search by PO number, client name, product name..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-9 bg-card w-full placeholder:italic"
        />
      </div>

      <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2 sm:gap-3 w-full">
        <Select value={selectedClient} onValueChange={onClientChange}>
          <SelectTrigger className="w-full sm:w-[180px] bg-card">
            <SelectValue placeholder="All Clients" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Clients</SelectItem>
            {clients.map((client) => (
              <SelectItem key={client} value={client}>
                {client}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={selectedStatus} onValueChange={(v) => onStatusChange(v as OrderStatus | 'all')}>
          <SelectTrigger className="w-full sm:w-[140px] bg-card">
            <SelectValue placeholder="All Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="open">Open</SelectItem>
            <SelectItem value="partial">Partial</SelectItem>
            <SelectItem value="closed">Closed</SelectItem>
          </SelectContent>
        </Select>

        <div className="flex items-center gap-2 sm:ml-auto">
          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onClearFilters}
              className="text-muted-foreground hover:text-foreground"
            >
              <X className="mr-1 h-4 w-4" />
              Clear filters
            </Button>
          )}
          <Badge variant="secondary" className="font-normal">
            <Filter className="mr-1 h-3 w-3" />
            Filters
          </Badge>
        </div>
      </div>
    </div>
  );
};
