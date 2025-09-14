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
import { Search, MapPin, Package, Clock, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { toast } from 'sonner';

interface Supplier {
  region: string;
  id: string;
  itemCategory: string;
  avgDeliveryDelay: number;
  onTimeRate: number;
  avgDefectiveRate: number;
  avgDefectiveUnits: number;
  avgResponseTime: number;
  avgProfitMargin: number;
  totalOrders: number;
  delayScore: number;
  qualityScore: number;
  responsivenessScore: number;
  profitScore: number;
  reliabilityScore: number;
}

const SupplierManagement = () => {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterLocation, setFilterLocation] = useState('all');
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null);
  const [newInsight, setNewInsight] = useState('');
  const [supplierInsights, setSupplierInsights] = useState<Map<string, string[]>>(new Map());

  useEffect(() => {
    const loadData = async () => {
      try {
        const response = await fetch('/supplier_reliability_features-4.csv');
        const csvText = await response.text();
        
        // Parse the CSV data
    const lines = csvText.split('\n');
    const headers = lines[0].split(',');
    const parsedSuppliers: Supplier[] = [];

    for (let i = 1; i < lines.length; i++) {
      if (!lines[i] || lines[i].trim() === '') continue;
      const values = lines[i].split(',');
      if (values.length < 15) continue; // Skip malformed rows
      
      parsedSuppliers.push({
        region: values[0],
        id: values[2],
        itemCategory: values[1],
        avgDeliveryDelay: parseFloat(values[3]) || 0,
        onTimeRate: parseFloat(values[4]) || 0,
        avgDefectiveRate: parseFloat(values[5]) || 0,
        avgDefectiveUnits: parseFloat(values[6]) || 0,
        avgResponseTime: parseFloat(values[7]) || 0,
        avgProfitMargin: parseFloat(values[8]) || 0,
        totalOrders: parseInt(values[9]) || 0,
        delayScore: parseFloat(values[10]) || 0,
        qualityScore: parseFloat(values[11]) || 0,
        responsivenessScore: parseFloat(values[12]) || 0,
        profitScore: parseFloat(values[13]) || 0,
        reliabilityScore: parseFloat(values[14]) || 0
      });
    }
    
    console.log(`Loaded ${parsedSuppliers.length} suppliers from CSV`);
    setSuppliers(parsedSuppliers);
      } catch (error) {
        console.error('Error loading CSV data:', error);
      }
    };
    loadData();
  }, []);

  const categories = [...new Set(suppliers.map(s => s.itemCategory))];
  const locations = [...new Set(suppliers.map(s => s.region))];

  const filteredSuppliers = suppliers.filter(supplier => {
    const matchesSearch = supplier.id.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = filterCategory === 'all' || supplier.itemCategory === filterCategory;
    const matchesLocation = filterLocation === 'all' || supplier.region === filterLocation;
    
    return matchesSearch && matchesCategory && matchesLocation;
  });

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

  const getStatusBadge = (supplier: Supplier) => {
    const score = supplier.reliabilityScore * 100;
    if (score >= 60) {
      return <Badge className="bg-gradient-primary text-primary-foreground">Excellent</Badge>;
    }
    if (score >= 40) {
      return <Badge className="bg-accent text-accent-foreground">Good</Badge>;
    }
    if (score >= 20) {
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
    <div className="container mx-auto p-6 space-y-6">
      {/* Header and Filters */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-3xl font-bold bg-gradient-primary bg-clip-text text-transparent">
            Supplier Management
          </h2>
          <Badge variant="outline" className="text-lg px-4 py-2">
            {filteredSuppliers.length} Suppliers
          </Badge>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search suppliers..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>

          <Select value={filterLocation} onValueChange={setFilterLocation}>
            <SelectTrigger>
              <SelectValue placeholder="All Locations" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Locations</SelectItem>
              {locations.sort().map(location => (
                <SelectItem key={location} value={location}>
                  <div className="flex items-center gap-2">
                    <MapPin className="h-3 w-3" />
                    {location}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={filterCategory} onValueChange={setFilterCategory}>
            <SelectTrigger>
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories.sort().map(category => (
                <SelectItem key={category} value={category}>
                  <div className="flex items-center gap-2">
                    <Package className="h-3 w-3" />
                    {category}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Supplier Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredSuppliers.map(supplier => (
          <Card key={supplier.id} className="hover:shadow-lg transition-all duration-300">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="text-lg">{supplier.id}</CardTitle>
                  <CardDescription className="space-y-1 mt-1">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-3 w-3" />
                      {supplier.region}
                    </div>
                    <div className="flex items-center gap-2">
                      <Package className="h-3 w-3" />
                      {supplier.itemCategory}
                    </div>
                  </CardDescription>
                </div>
                {getStatusBadge(supplier)}
              </div>
            </CardHeader>
            
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Reliability Score</span>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{(supplier.reliabilityScore * 100).toFixed(1)}%</span>
                    {getPerformanceIcon(supplier.reliabilityScore * 100, 40)}
                  </div>
                </div>
                <Progress value={supplier.reliabilityScore * 100} className="h-2" />
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="space-y-1">
                  <p className="text-muted-foreground">Orders</p>
                  <p className="font-semibold flex items-center gap-1">
                    <Package className="h-3 w-3" />
                    {supplier.totalOrders}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-muted-foreground">On-Time Rate</p>
                  <p className="font-semibold flex items-center gap-1">
                    {(supplier.onTimeRate * 100).toFixed(0)}%
                    {getPerformanceIcon(supplier.onTimeRate * 100, 70)}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-muted-foreground">Defect Rate</p>
                  <p className="font-semibold flex items-center gap-1">
                    {(supplier.avgDefectiveRate * 100).toFixed(2)}%
                    {getPerformanceIcon(supplier.avgDefectiveRate * 100, 2, true)}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-muted-foreground">Avg Delay</p>
                  <p className="font-semibold flex items-center gap-1">
                    {supplier.avgDeliveryDelay.toFixed(1)}d
                    {getPerformanceIcon(supplier.avgDeliveryDelay, 2, true)}
                  </p>
                </div>
              </div>
            </CardContent>

            <CardFooter>
              <Dialog>
                <DialogTrigger asChild>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="w-full"
                    onClick={() => setSelectedSupplier(supplier)}
                  >
                    View Details
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden">
                  <DialogHeader>
                    <DialogTitle className="text-2xl">{supplier.id}</DialogTitle>
                    <DialogDescription className="flex items-center gap-4">
                      <span className="flex items-center gap-1">
                        <MapPin className="h-4 w-4" />
                        {supplier.region}
                      </span>
                      <span className="flex items-center gap-1">
                        <Package className="h-4 w-4" />
                        {supplier.itemCategory}
                      </span>
                      <span>{supplier.totalOrders} Orders</span>
                    </DialogDescription>
                  </DialogHeader>
                  
                  <Tabs defaultValue="overview" className="mt-4">
                    <TabsList className="grid w-full grid-cols-2">
                      <TabsTrigger value="overview">Overview</TabsTrigger>
                      <TabsTrigger value="insights">Insights</TabsTrigger>
                    </TabsList>
                    
                    <TabsContent value="overview" className="space-y-4 mt-4">
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <Card>
                          <CardHeader className="pb-2">
                            <CardDescription>Total Orders</CardDescription>
                          </CardHeader>
                          <CardContent>
                            <p className="text-2xl font-bold">{supplier.totalOrders}</p>
                          </CardContent>
                        </Card>
                        <Card>
                          <CardHeader className="pb-2">
                            <CardDescription>Delay Score</CardDescription>
                          </CardHeader>
                          <CardContent>
                            <p className="text-2xl font-bold">{(supplier.delayScore * 100).toFixed(1)}</p>
                          </CardContent>
                        </Card>
                        <Card>
                          <CardHeader className="pb-2">
                            <CardDescription>Quality Score</CardDescription>
                          </CardHeader>
                          <CardContent>
                            <p className="text-2xl font-bold">{(supplier.qualityScore * 100).toFixed(1)}</p>
                          </CardContent>
                        </Card>
                        <Card>
                          <CardHeader className="pb-2">
                            <CardDescription>Response Score</CardDescription>
                          </CardHeader>
                          <CardContent>
                            <p className="text-2xl font-bold">{(supplier.responsivenessScore * 100).toFixed(1)}</p>
                          </CardContent>
                        </Card>
                      </div>

                      <Card>
                        <CardHeader>
                          <CardTitle>Key Metrics</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          <div className="flex items-center justify-between">
                            <span>Overall Reliability</span>
                            <div className="flex items-center gap-2">
                              <Progress value={supplier.reliabilityScore * 100} className="w-32" />
                              <span className="font-semibold">{(supplier.reliabilityScore * 100).toFixed(1)}%</span>
                            </div>
                          </div>
                          <div className="flex items-center justify-between">
                            <span>On-Time Delivery Rate</span>
                            <div className="flex items-center gap-2">
                              <Progress value={supplier.onTimeRate * 100} className="w-32" />
                              <span className="font-semibold">{(supplier.onTimeRate * 100).toFixed(1)}%</span>
                            </div>
                          </div>
                          <div className="flex items-center justify-between">
                            <span>Average Delivery Delay</span>
                            <span className="font-semibold">{supplier.avgDeliveryDelay.toFixed(2)} days</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span>Average Defect Rate</span>
                            <span className="font-semibold text-destructive">{(supplier.avgDefectiveRate * 100).toFixed(2)}%</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span>Profit Margin</span>
                            <span className="font-semibold text-primary">{(supplier.avgProfitMargin * 100).toFixed(2)}%</span>
                          </div>
                        </CardContent>
                      </Card>
                    </TabsContent>

                    <TabsContent value="insights" className="space-y-4 mt-4">
                      <Card>
                        <CardHeader>
                          <CardTitle>Add New Insight</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          <Textarea
                            placeholder="Enter your insight about this supplier..."
                            value={newInsight}
                            onChange={(e) => setNewInsight(e.target.value)}
                            rows={3}
                          />
                          <Button 
                            onClick={() => handleAddInsight(supplier.id)}
                            className="w-full"
                          >
                            Add Insight
                          </Button>
                        </CardContent>
                      </Card>

                      <Card>
                        <CardHeader>
                          <CardTitle>Previous Insights</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <ScrollArea className="h-[200px]">
                            {supplierInsights.get(supplier.id)?.length ? (
                              <div className="space-y-2">
                                {supplierInsights.get(supplier.id)?.map((insight, index) => (
                                  <div key={index} className="p-3 bg-muted rounded-lg">
                                    <p className="text-sm">{insight}</p>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <p className="text-muted-foreground text-center py-4">No insights recorded yet</p>
                            )}
                          </ScrollArea>
                        </CardContent>
                      </Card>
                    </TabsContent>
                  </Tabs>
                </DialogContent>
              </Dialog>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default SupplierManagement;