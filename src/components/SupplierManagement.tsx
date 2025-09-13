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
import { Search, MapPin, Package, AlertCircle, Clock, TrendingUp, TrendingDown, Minus, CheckCircle, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { parseCSVData, aggregateSupplierData, SupplierSummary } from '@/utils/dataProcessing';
import supplierDataset from '@/data/supplier_dataset.csv?raw';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const SupplierManagement = () => {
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

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search suppliers..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          
          <Select value={filterRegion} onValueChange={setFilterRegion}>
            <SelectTrigger>
              <SelectValue placeholder="All Regions" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Regions</SelectItem>
              {regions.map(region => (
                <SelectItem key={region} value={region}>{region}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={filterCategory} onValueChange={setFilterCategory}>
            <SelectTrigger>
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories.map(category => (
                <SelectItem key={category} value={category}>{category}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger>
              <SelectValue placeholder="All Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="flagged">Flagged</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Supplier Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredSuppliers.map(supplier => (
          <Card key={supplier.id} className={`hover:shadow-lg transition-all duration-300 ${
            flaggedSuppliers.has(supplier.id) ? 'border-destructive' : ''
          }`}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="text-lg">{supplier.name}</CardTitle>
                  <CardDescription className="flex items-center gap-2 mt-1">
                    <MapPin className="h-3 w-3" />
                    {supplier.region}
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
                    <span className="font-semibold">{supplier.reliability.toFixed(1)}%</span>
                    {getPerformanceIcon(supplier.reliability, 70)}
                  </div>
                </div>
                <Progress value={supplier.reliability} className="h-2" />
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
                  <p className="text-muted-foreground">Completion</p>
                  <p className="font-semibold flex items-center gap-1">
                    {((supplier.completedOrders / supplier.totalOrders) * 100).toFixed(0)}%
                    {getPerformanceIcon((supplier.completedOrders / supplier.totalOrders) * 100, 90)}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-muted-foreground">Defect Rate</p>
                  <p className="font-semibold flex items-center gap-1">
                    {supplier.avgDefectRate.toFixed(2)}%
                    {getPerformanceIcon(supplier.avgDefectRate, 2, true)}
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

              <div className="flex flex-wrap gap-1">
                {supplier.categories.map(cat => (
                  <Badge key={cat} variant="secondary" className="text-xs">
                    {cat}
                  </Badge>
                ))}
              </div>
            </CardContent>

            <CardFooter className="flex gap-2">
              <Dialog>
                <DialogTrigger asChild>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="flex-1"
                    onClick={() => setSelectedSupplier(supplier)}
                  >
                    View Details
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden">
                  <DialogHeader>
                    <DialogTitle className="text-2xl">{supplier.name}</DialogTitle>
                    <DialogDescription className="flex items-center gap-2">
                      <MapPin className="h-4 w-4" />
                      {supplier.region} • ID: {supplier.id}
                    </DialogDescription>
                  </DialogHeader>
                  
                  <Tabs defaultValue="overview" className="mt-4">
                    <TabsList className="grid w-full grid-cols-4">
                      <TabsTrigger value="overview">Overview</TabsTrigger>
                      <TabsTrigger value="performance">Performance</TabsTrigger>
                      <TabsTrigger value="orders">Recent Orders</TabsTrigger>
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
                            <CardDescription>Quality Score</CardDescription>
                          </CardHeader>
                          <CardContent>
                            <p className="text-2xl font-bold">{supplier.qualityScore.toFixed(1)}</p>
                          </CardContent>
                        </Card>
                        <Card>
                          <CardHeader className="pb-2">
                            <CardDescription>Response Time</CardDescription>
                          </CardHeader>
                          <CardContent>
                            <p className="text-2xl font-bold">{supplier.avgResponseTime.toFixed(1)}h</p>
                          </CardContent>
                        </Card>
                        <Card>
                          <CardHeader className="pb-2">
                            <CardDescription>Compliance</CardDescription>
                          </CardHeader>
                          <CardContent>
                            <p className="text-2xl font-bold">{supplier.complianceRate.toFixed(0)}%</p>
                          </CardContent>
                        </Card>
                      </div>

                      <Card>
                        <CardHeader>
                          <CardTitle>Performance Metrics</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          <div className="flex items-center justify-between">
                            <span>Reliability Score</span>
                            <div className="flex items-center gap-2">
                              <Progress value={supplier.reliability} className="w-32" />
                              <span className="font-semibold">{supplier.reliability.toFixed(1)}%</span>
                            </div>
                          </div>
                          <div className="flex items-center justify-between">
                            <span>Capacity Utilization</span>
                            <div className="flex items-center gap-2">
                              <Progress value={supplier.capacityUtilization} className="w-32" />
                              <span className="font-semibold">{supplier.capacityUtilization.toFixed(1)}%</span>
                            </div>
                          </div>
                          <div className="flex items-center justify-between">
                            <span>Average Negotiated Discount</span>
                            <span className="font-semibold text-primary">{supplier.avgNegotiatedDiscount.toFixed(2)}%</span>
                          </div>
                        </CardContent>
                      </Card>
                    </TabsContent>

                    <TabsContent value="performance" className="mt-4">
                      <Card>
                        <CardHeader>
                          <CardTitle>Performance Trend (Last 6 Months)</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <ResponsiveContainer width="100%" height={300}>
                            <LineChart data={supplier.performanceTrend}>
                              <CartesianGrid strokeDasharray="3 3" />
                              <XAxis dataKey="month" />
                              <YAxis />
                              <Tooltip />
                              <Legend />
                              <Line type="monotone" dataKey="qualityScore" stroke="hsl(var(--primary))" name="Quality" />
                              <Line type="monotone" dataKey="deliveryScore" stroke="hsl(var(--accent))" name="Delivery" />
                              <Line type="monotone" dataKey="defectRate" stroke="hsl(var(--destructive))" name="Defect Rate" />
                            </LineChart>
                          </ResponsiveContainer>
                        </CardContent>
                      </Card>
                    </TabsContent>

                    <TabsContent value="orders" className="mt-4">
                      <Card>
                        <CardHeader>
                          <CardTitle>Recent Orders</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <ScrollArea className="h-[400px]">
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead>PO ID</TableHead>
                                  <TableHead>Date</TableHead>
                                  <TableHead>Status</TableHead>
                                  <TableHead>Quantity</TableHead>
                                  <TableHead>Quality</TableHead>
                                  <TableHead>Delay</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {supplier.recentOrders.map(order => (
                                  <TableRow key={order.PO_ID}>
                                    <TableCell className="font-mono text-sm">{order.PO_ID}</TableCell>
                                    <TableCell>{new Date(order.Order_Date).toLocaleDateString()}</TableCell>
                                    <TableCell>
                                      <Badge variant={
                                        order.Order_Status === 'Delivered' ? 'default' :
                                        order.Order_Status === 'Cancelled' ? 'destructive' : 'secondary'
                                      }>
                                        {order.Order_Status}
                                      </Badge>
                                    </TableCell>
                                    <TableCell>{order.Quantity_Ordered}</TableCell>
                                    <TableCell>{order.Product_Quality}</TableCell>
                                    <TableCell>
                                      {order.Delivery_Delay_days > 0 ? (
                                        <span className="text-destructive">{order.Delivery_Delay_days}d</span>
                                      ) : (
                                        <span className="text-primary">On time</span>
                                      )}
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </ScrollArea>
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

              {!flaggedSuppliers.has(supplier.id) ? (
                <Button 
                  variant="destructive" 
                  size="sm"
                  onClick={() => handleFlagSupplier(supplier.id)}
                  className="flex-1"
                >
                  <AlertCircle className="h-4 w-4 mr-1" />
                  Flag
                </Button>
              ) : (
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => handleUnflagSupplier(supplier.id)}
                  className="flex-1"
                >
                  <CheckCircle className="h-4 w-4 mr-1" />
                  Unflag
                </Button>
              )}
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default SupplierManagement;