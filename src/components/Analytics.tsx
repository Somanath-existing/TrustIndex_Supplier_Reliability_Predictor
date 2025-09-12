import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
} from 'recharts';
import {
  Trophy,
  TrendingUp,
  Package,
  MapPin,
  DollarSign,
  Star,
  Truck,
  Filter,
  Award,
} from 'lucide-react';

interface SupplierScore {
  supplier: string;
  price: number;
  quality: number;
  delivery: number;
  overall: number;
  location: string;
}

const Analytics = () => {
  const [selectedProduct, setSelectedProduct] = useState('steel');
  const [selectedLocation, setSelectedLocation] = useState('asia');
  const [priceWeight, setPriceWeight] = useState([33]);
  const [qualityWeight, setQualityWeight] = useState([33]);
  const [deliveryWeight, setDeliveryWeight] = useState([34]);

  // Mock data
  const products = ['Steel', 'Aluminum', 'Copper', 'Electronics', 'Plastics'];
  const locations = ['Asia', 'Europe', 'North America', 'South America'];

  const supplierScores: SupplierScore[] = [
    { supplier: 'Global Materials Co.', price: 85, quality: 92, delivery: 78, overall: 85, location: 'Shanghai' },
    { supplier: 'EuroTech Supplies', price: 72, quality: 96, delivery: 95, overall: 88, location: 'Munich' },
    { supplier: 'American Raw Materials', price: 90, quality: 78, delivery: 70, overall: 79, location: 'Texas' },
    { supplier: 'Asian Industries', price: 95, quality: 85, delivery: 82, overall: 87, location: 'Tokyo' },
    { supplier: 'Nordic Materials', price: 75, quality: 94, delivery: 88, overall: 86, location: 'Stockholm' },
  ];

  // Calculate weighted scores
  const calculateWeightedScore = (supplier: SupplierScore) => {
    const totalWeight = priceWeight[0] + qualityWeight[0] + deliveryWeight[0];
    return Math.round(
      (supplier.price * priceWeight[0] +
        supplier.quality * qualityWeight[0] +
        supplier.delivery * deliveryWeight[0]) /
        totalWeight
    );
  };

  const sortedSuppliers = [...supplierScores]
    .map(s => ({ ...s, overall: calculateWeightedScore(s) }))
    .sort((a, b) => b.overall - a.overall);

  const bestSupplier = sortedSuppliers[0];

  // Chart data
  const barChartData = sortedSuppliers.map(s => ({
    name: s.supplier.split(' ')[0],
    score: s.overall,
  }));

  const pieChartData = [
    { name: 'Price', value: priceWeight[0], color: '#3B82F6' },
    { name: 'Quality', value: qualityWeight[0], color: '#10B981' },
    { name: 'Delivery', value: deliveryWeight[0], color: '#F59E0B' },
  ];

  const radarData = sortedSuppliers.slice(0, 3).map(s => ({
    supplier: s.supplier.split(' ')[0],
    price: s.price,
    quality: s.quality,
    delivery: s.delivery,
  }));

  const lineChartData = [
    { month: 'Jan', price: 82, quality: 90, delivery: 75 },
    { month: 'Feb', price: 85, quality: 88, delivery: 78 },
    { month: 'Mar', price: 80, quality: 92, delivery: 80 },
    { month: 'Apr', price: 78, quality: 91, delivery: 82 },
    { month: 'May', price: 83, quality: 93, delivery: 85 },
    { month: 'Jun', price: 86, quality: 94, delivery: 88 },
  ];

  return (
    <div className="space-y-6">
      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="font-inter">Analytics Dashboard</CardTitle>
          <CardDescription>Select product and location to find the best supplier</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div>
              <Label htmlFor="product" className="mb-2 block">
                <Package className="w-4 h-4 inline mr-2" />
                Product Category
              </Label>
              <Select value={selectedProduct} onValueChange={setSelectedProduct}>
                <SelectTrigger id="product">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {products.map(product => (
                    <SelectItem key={product.toLowerCase()} value={product.toLowerCase()}>
                      {product}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="location" className="mb-2 block">
                <MapPin className="w-4 h-4 inline mr-2" />
                Supplier Location
              </Label>
              <Select value={selectedLocation} onValueChange={setSelectedLocation}>
                <SelectTrigger id="location">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {locations.map(location => (
                    <SelectItem key={location.toLowerCase()} value={location.toLowerCase()}>
                      {location}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Weight Adjustments */}
          <div className="space-y-4 p-4 bg-gradient-subtle rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <Label className="text-sm font-medium">Criteria Weights</Label>
              <Badge variant="secondary">Total: 100%</Badge>
            </div>
            
            <div className="space-y-3">
              <div>
                <div className="flex justify-between mb-2">
                  <Label className="text-sm">
                    <DollarSign className="w-3 h-3 inline mr-1" />
                    Price Weight
                  </Label>
                  <span className="text-sm font-medium">{priceWeight[0]}%</span>
                </div>
                <Slider
                  value={priceWeight}
                  onValueChange={setPriceWeight}
                  max={100}
                  step={1}
                  className="w-full"
                />
              </div>

              <div>
                <div className="flex justify-between mb-2">
                  <Label className="text-sm">
                    <Star className="w-3 h-3 inline mr-1" />
                    Quality Weight
                  </Label>
                  <span className="text-sm font-medium">{qualityWeight[0]}%</span>
                </div>
                <Slider
                  value={qualityWeight}
                  onValueChange={setQualityWeight}
                  max={100}
                  step={1}
                  className="w-full"
                />
              </div>

              <div>
                <div className="flex justify-between mb-2">
                  <Label className="text-sm">
                    <Truck className="w-3 h-3 inline mr-1" />
                    Delivery Weight
                  </Label>
                  <span className="text-sm font-medium">{deliveryWeight[0]}%</span>
                </div>
                <Slider
                  value={deliveryWeight}
                  onValueChange={setDeliveryWeight}
                  max={100}
                  step={1}
                  className="w-full"
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Best Supplier Card */}
      <Card className="bg-gradient-primary text-primary-foreground">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 font-inter">
            <Trophy className="w-6 h-6" />
            Recommended Supplier
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <p className="text-primary-foreground/80 text-sm">Supplier</p>
              <p className="text-2xl font-bold">{bestSupplier.supplier}</p>
              <p className="text-primary-foreground/80">{bestSupplier.location}</p>
            </div>
            <div>
              <p className="text-primary-foreground/80 text-sm">Overall Score</p>
              <p className="text-3xl font-bold">{bestSupplier.overall}</p>
              <Badge className="bg-primary-foreground/20 text-primary-foreground mt-1">
                <Award className="w-3 h-3 mr-1" />
                Top Performer
              </Badge>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-primary-foreground/80">Price:</span>
                <span className="font-medium">{bestSupplier.price}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-primary-foreground/80">Quality:</span>
                <span className="font-medium">{bestSupplier.quality}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-primary-foreground/80">Delivery:</span>
                <span className="font-medium">{bestSupplier.delivery}%</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Bar Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-inter">Supplier Comparison</CardTitle>
            <CardDescription>Overall scores by supplier</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={barChartData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="name" className="text-xs" />
                <YAxis className="text-xs" />
                <Tooltip />
                <Bar dataKey="score" fill="hsl(var(--primary))" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Pie Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-inter">Weight Distribution</CardTitle>
            <CardDescription>Criteria importance breakdown</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={pieChartData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, value }) => `${name}: ${value}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {pieChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Radar Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-inter">Performance Matrix</CardTitle>
            <CardDescription>Top 3 suppliers comparison</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <RadarChart data={radarData}>
                <PolarGrid className="stroke-muted" />
                <PolarAngleAxis dataKey="supplier" className="text-xs" />
                <PolarRadiusAxis className="text-xs" />
                <Radar name="Price" dataKey="price" stroke="#3B82F6" fill="#3B82F6" fillOpacity={0.3} />
                <Radar name="Quality" dataKey="quality" stroke="#10B981" fill="#10B981" fillOpacity={0.3} />
                <Radar name="Delivery" dataKey="delivery" stroke="#F59E0B" fill="#F59E0B" fillOpacity={0.3} />
                <Legend />
              </RadarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Line Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-inter">Historical Trends</CardTitle>
            <CardDescription>Performance over time</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={lineChartData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="month" className="text-xs" />
                <YAxis className="text-xs" />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="price" stroke="#3B82F6" strokeWidth={2} />
                <Line type="monotone" dataKey="quality" stroke="#10B981" strokeWidth={2} />
                <Line type="monotone" dataKey="delivery" stroke="#F59E0B" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Analytics;