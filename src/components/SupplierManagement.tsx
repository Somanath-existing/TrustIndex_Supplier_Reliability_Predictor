import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Search, MapPin, Package, AlertCircle, Clock, TrendingUp, TrendingDown, Minus, Star, Factory, CheckCircle, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { parseCSVData, aggregateSupplierData, SupplierSummary } from '@/utils/dataProcessing';
import supplierDataset from '@/data/supplier_dataset.csv?raw';
import { LineChart, Line, BarChart, Bar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';

export function SupplierManagement() {
  const [suppliers, setSuppliers] = useState<SupplierSummary[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRegion, setFilterRegion] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [selectedSupplier, setSelectedSupplier] = useState<SupplierSummary | null>(null);
  const [newInsight, setNewInsight] = useState('');
  const [supplierInsights, setSupplierInsights] = useState<Map<string, string[]>>(new Map());
  const [flaggedSuppliers, setFlaggedSuppliers] = useState<Set<string>>(new Set());

  useEffect(() => {
    // Parse and aggregate the CSV data
    const orders = parseCSVData(supplierDataset);
    const aggregatedData = aggregateSupplierData(orders);
    setSuppliers(aggregatedData);
  }, []);

  const regions = [...new Set(suppliers.map(s => s.region))];
  const categories = [...new Set(suppliers.flatMap(s => s.categories))];

  const filteredSuppliers = suppliers.filter(supplier => {
    const matchesSearch = supplier.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         supplier.id.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRegion = filterRegion === 'all' || supplier.region === filterRegion;
    const matchesCategory = filterCategory === 'all' || supplier.categories.includes(filterCategory);
    const matchesStatus = filterStatus === 'all' || 
                         (filterStatus === 'flagged' && flaggedSuppliers.has(supplier.id)) ||
                         (filterStatus === 'active' && !flaggedSuppliers.has(supplier.id));
    
    return matchesSearch && matchesRegion && matchesCategory && matchesStatus;
  });

  const handleFlagSupplier = (supplierId: string) => {
    setFlaggedSuppliers(prev => new Set(prev).add(supplierId));
    toast.error(`Supplier ${supplierId} has been flagged for review`);
  };

  const handleUnflagSupplier = (supplierId: string) => {
    setFlaggedSuppliers(prev => {
      const newSet = new Set(prev);
      newSet.delete(supplierId);
      return newSet;
    });
    toast.success(`Supplier ${supplierId} flag removed`);
  };

  const handleAddInsight = (supplierId: string) => {
    if (!newInsight.trim()) return;
    
    setSupplierInsights(prev => {
      const newMap = new Map(prev);
      const currentInsights = newMap.get(supplierId) || [];
      newMap.set(supplierId, [...currentInsights, `${new Date().toLocaleDateString()}: ${newInsight}`]);
      return newMap;
    });
    
    setNewInsight('');
    toast.success('Insight added successfully');
  };

  const getStatusBadge = (supplier: SupplierSummary) => {
    if (flaggedSuppliers.has(supplier.id)) {
      return <Badge variant="destructive">Flagged</Badge>;
    }
    if (supplier.reliability >= 80) {
      return <Badge className="bg-gradient-primary text-primary-foreground">Excellent</Badge>;
    }
    if (supplier.reliability >= 60) {
      return <Badge className="bg-accent text-accent-foreground">Good</Badge>;
    }
    if (supplier.reliability >= 40) {
      return <Badge className="bg-muted text-muted-foreground">Fair</Badge>;
    }
    return <Badge variant="outline" className="text-destructive">Poor</Badge>;
  };

  const getPerformanceIcon = (value: number, threshold: number, inverse: boolean = false) => {
    const isGood = inverse ? value < threshold : value > threshold;
    if (isGood) return <TrendingUp className="h-4 w-4 text-primary" />;
    if (Math.abs(value - threshold) < 5) return <Minus className="h-4 w-4 text-muted-foreground" />;
    return <TrendingDown className="h-4 w-4 text-destructive" />;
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