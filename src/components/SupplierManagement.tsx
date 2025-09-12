import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import {
  Search,
  Filter,
  Eye,
  Flag,
  MessageSquare,
  Star,
  MapPin,
  Package,
  Clock,
  AlertTriangle,
  CheckCircle,
  TrendingUp,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface Supplier {
  id: string;
  name: string;
  location: string;
  rating: number;
  products: string[];
  status: 'active' | 'flagged' | 'inactive';
  deliveryTime: string;
  qualityScore: number;
  priceCompetitiveness: string;
  lastOrder: string;
  insights: string[];
}

const mockSuppliers: Supplier[] = [
  {
    id: '1',
    name: 'Global Materials Co.',
    location: 'Shanghai, China',
    rating: 4.5,
    products: ['Steel', 'Aluminum', 'Copper'],
    status: 'active',
    deliveryTime: '14 days',
    qualityScore: 92,
    priceCompetitiveness: 'Competitive',
    lastOrder: '2024-01-15',
    insights: ['Consistent quality', 'Good communication'],
  },
  {
    id: '2',
    name: 'EuroTech Supplies',
    location: 'Munich, Germany',
    rating: 4.8,
    products: ['Electronics', 'Semiconductors'],
    status: 'active',
    deliveryTime: '7 days',
    qualityScore: 96,
    priceCompetitiveness: 'Premium',
    lastOrder: '2024-01-20',
    insights: ['Premium quality', 'Fast delivery'],
  },
  {
    id: '3',
    name: 'American Raw Materials',
    location: 'Texas, USA',
    rating: 3.2,
    products: ['Plastics', 'Polymers'],
    status: 'flagged',
    deliveryTime: '21 days',
    qualityScore: 78,
    priceCompetitiveness: 'Budget',
    lastOrder: '2024-01-10',
    insights: ['Delayed shipments recently', 'Quality issues reported'],
  },
];

const SupplierManagement = () => {
  const [suppliers, setSuppliers] = useState<Supplier[]>(mockSuppliers);
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [newInsight, setNewInsight] = useState('');
  const { toast } = useToast();

  const filteredSuppliers = suppliers.filter((supplier) => {
    const matchesSearch = supplier.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      supplier.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
      supplier.products.some(p => p.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesFilter = filterStatus === 'all' || supplier.status === filterStatus;
    
    return matchesSearch && matchesFilter;
  });

  const handleFlagSupplier = (supplierId: string) => {
    setSuppliers(suppliers.map(s =>
      s.id === supplierId ? { ...s, status: 'flagged' as const } : s
    ));
    toast({
      title: "Supplier Flagged",
      description: "This supplier has been flagged for review",
    });
  };

  const handleAddInsight = (supplierId: string) => {
    if (!newInsight.trim()) return;
    
    setSuppliers(suppliers.map(s =>
      s.id === supplierId
        ? { ...s, insights: [...s.insights, newInsight] }
        : s
    ));
    setNewInsight('');
    toast({
      title: "Insight Added",
      description: "Your insight has been recorded",
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-success text-success-foreground';
      case 'flagged':
        return 'bg-warning text-warning-foreground';
      case 'inactive':
        return 'bg-destructive text-destructive-foreground';
      default:
        return 'bg-muted text-muted-foreground';
    }
  };

  return (
    <div className="space-y-4">
      {/* Search and Filter */}
      <Card>
        <CardHeader>
          <CardTitle className="font-inter">Supplier Directory</CardTitle>
          <CardDescription>Manage and monitor your raw material suppliers</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search suppliers, locations, or products..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <Filter className="w-4 h-4 mr-2" />
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Suppliers</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="flagged">Flagged</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Suppliers Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
        {filteredSuppliers.map((supplier) => (
          <Card key={supplier.id} className="hover:shadow-lg transition-all duration-200">
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle className="text-lg font-inter">{supplier.name}</CardTitle>
                  <CardDescription className="flex items-center mt-1">
                    <MapPin className="w-3 h-3 mr-1" />
                    {supplier.location}
                  </CardDescription>
                </div>
                <Badge className={getStatusColor(supplier.status)}>
                  {supplier.status}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Rating */}
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <Star className="w-4 h-4 text-warning fill-warning mr-1" />
                  <span className="font-medium">{supplier.rating}</span>
                  <span className="text-muted-foreground ml-1">/5</span>
                </div>
                <div className="flex items-center text-sm text-muted-foreground">
                  <Clock className="w-3 h-3 mr-1" />
                  {supplier.deliveryTime}
                </div>
              </div>

              {/* Products */}
              <div className="flex flex-wrap gap-1">
                {supplier.products.map((product) => (
                  <Badge key={product} variant="secondary" className="text-xs">
                    {product}
                  </Badge>
                ))}
              </div>

              {/* Metrics */}
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div className="flex items-center">
                  <CheckCircle className="w-3 h-3 text-success mr-1" />
                  <span className="text-muted-foreground">Quality: </span>
                  <span className="font-medium ml-1">{supplier.qualityScore}%</span>
                </div>
                <div className="flex items-center">
                  <TrendingUp className="w-3 h-3 text-primary mr-1" />
                  <span className="text-muted-foreground">Price: </span>
                  <span className="font-medium ml-1">{supplier.priceCompetitiveness}</span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-2">
                <Dialog>
                  <DialogTrigger asChild>
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      onClick={() => setSelectedSupplier(supplier)}
                    >
                      <Eye className="w-3 h-3 mr-1" />
                      Details
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl">
                    <DialogHeader>
                      <DialogTitle className="font-inter">{supplier.name}</DialogTitle>
                      <DialogDescription>{supplier.location}</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 mt-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label>Quality Score</Label>
                          <div className="flex items-center mt-1">
                            <div className="flex-1 bg-muted rounded-full h-2 mr-2">
                              <div
                                className="bg-success h-2 rounded-full"
                                style={{ width: `${supplier.qualityScore}%` }}
                              />
                            </div>
                            <span className="font-medium">{supplier.qualityScore}%</span>
                          </div>
                        </div>
                        <div>
                          <Label>Last Order</Label>
                          <p className="text-sm text-muted-foreground mt-1">
                            {new Date(supplier.lastOrder).toLocaleDateString()}
                          </p>
                        </div>
                      </div>

                      <div>
                        <Label>Insights & Notes</Label>
                        <div className="space-y-2 mt-2">
                          {supplier.insights.map((insight, index) => (
                            <div key={index} className="flex items-start gap-2">
                              <MessageSquare className="w-3 h-3 text-muted-foreground mt-1" />
                              <p className="text-sm">{insight}</p>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div>
                        <Label>Add New Insight</Label>
                        <div className="flex gap-2 mt-2">
                          <Textarea
                            placeholder="Enter your insight..."
                            value={newInsight}
                            onChange={(e) => setNewInsight(e.target.value)}
                            className="flex-1"
                            rows={2}
                          />
                          <Button
                            onClick={() => handleAddInsight(supplier.id)}
                            variant="secondary"
                          >
                            Add
                          </Button>
                        </div>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>

                {supplier.status !== 'flagged' && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => handleFlagSupplier(supplier.id)}
                  >
                    <Flag className="w-3 h-3 mr-1" />
                    Flag
                  </Button>
                )}
                {supplier.status === 'flagged' && (
                  <Button
                    variant="warning"
                    size="sm"
                    className="flex-1"
                    disabled
                  >
                    <AlertTriangle className="w-3 h-3 mr-1" />
                    Flagged
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default SupplierManagement;