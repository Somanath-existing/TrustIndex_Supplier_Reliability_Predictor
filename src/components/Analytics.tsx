import React, { useState, useEffect } from 'react';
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
  Brain,
  RefreshCw,
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { predictSupplierReliability, getModelStatus, retrainModel } from '@/services/api';
import { parseCSVData, aggregateSupplierData, SupplierSummary } from '@/utils/dataProcessing';
// @ts-ignore
import supplierCSV from '@/data/supplier_dataset.csv?raw';

interface SupplierScore {
  supplier: string;
  price: number;
  quality: number;
  delivery: number;
  reliability: number;
  overall: number;
  location: string;
  categories?: string[];
  mlPrediction?: number;
}

const Analytics = () => {
  const [selectedProduct, setSelectedProduct] = useState('all');
  const [selectedLocation, setSelectedLocation] = useState('all');
  const [priceWeight, setPriceWeight] = useState([25]);
  const [qualityWeight, setQualityWeight] = useState([25]);
  const [deliveryWeight, setDeliveryWeight] = useState([25]);
  const [reliabilityWeight, setReliabilityWeight] = useState([25]);
  const [supplierScores, setSupplierScores] = useState<SupplierScore[]>([]);
  const [loading, setLoading] = useState(false);
  const [modelStatus, setModelStatus] = useState<any>(null);
  const [availableCategories, setAvailableCategories] = useState<string[]>([]);

  useEffect(() => {
    loadSupplierData();
    checkModelStatus();
  }, []);

  const loadSupplierData = async () => {
    try {
      const parsedData = parseCSVData(supplierCSV);
      const aggregated = aggregateSupplierData(parsedData);
      
      // Extract unique product categories from all suppliers
      const allCategories = new Set<string>();
      aggregated.forEach(supplier => {
        supplier.categories.forEach(cat => {
          if (cat && cat.trim()) {
            allCategories.add(cat.trim());
          }
        });
      });
      setAvailableCategories(Array.from(allCategories).sort());
      
      // Convert to SupplierScore format
      const scores: SupplierScore[] = aggregated.map(s => ({
        supplier: s.name || s.id,
        price: Math.round(100 - (s.avgNegotiatedDiscount || 0) * 100), // Higher discount = better price score
        quality: Math.round(s.qualityScore),
        delivery: Math.round(100 - s.avgDeliveryDelay), // Lower delay = better delivery score
        reliability: Math.round(s.reliability),
        overall: Math.round(s.reliability),
        location: s.region || 'Global',
        categories: s.categories,
        mlPrediction: undefined
      }));

      setSupplierScores(scores);
      
      // Try to get ML predictions
      await getMlPredictions(scores);
    } catch (error) {
      console.error('Error loading supplier data:', error);
      toast({
        title: "Data Loading",
        description: "Using local data analysis",
        variant: "default"
      });
    }
  };

  const getMlPredictions = async (suppliers: SupplierScore[]) => {
    try {
      setLoading(true);
      const predictions = await Promise.all(
        suppliers.slice(0, 5).map(async (supplier) => {
          try {
            const prediction = await predictSupplierReliability({
              average_delivery_delay: 100 - supplier.delivery,
              defect_rate: (100 - supplier.quality) / 100,
              compliance_rate: supplier.reliability / 100,
              negotiated_discount: (100 - supplier.price) / 100
            });
            return { ...supplier, mlPrediction: Math.round(prediction.reliability_score * 100) };
          } catch {
            return supplier;
          }
        })
      );
      
      setSupplierScores(prev => {
        const updated = [...prev];
        predictions.forEach((pred, idx) => {
          if (pred.mlPrediction !== undefined) {
            updated[idx] = pred;
          }
        });
        return updated;
      });
    } catch (error) {
      console.error('ML predictions error:', error);
    } finally {
      setLoading(false);
    }
  };

  const checkModelStatus = async () => {
    try {
      const status = await getModelStatus();
      setModelStatus(status);
    } catch (error) {
      console.error('Model status error:', error);
    }
  };

  const handleRetrainModel = async () => {
    try {
      setLoading(true);
      const result = await retrainModel();
      const accuracy = (result as any).accuracy;
      toast({
        title: result.success ? "Model Retrained" : "Retraining Info",
        description: accuracy ? `New accuracy: ${(accuracy * 100).toFixed(2)}%` : result.message,
      });
      await checkModelStatus();
    } catch (error) {
      toast({
        title: "Retraining Failed",
        description: "Could not retrain the model. Backend might not be available.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  // Calculate weighted scores
  const calculateWeightedScore = (supplier: SupplierScore) => {
    const totalWeight = priceWeight[0] + qualityWeight[0] + deliveryWeight[0] + reliabilityWeight[0];
    const mlBonus = supplier.mlPrediction ? supplier.mlPrediction * 0.1 : 0; // ML prediction bonus
    return Math.round(
      (supplier.price * priceWeight[0] +
        supplier.quality * qualityWeight[0] +
        supplier.delivery * deliveryWeight[0] +
        supplier.reliability * reliabilityWeight[0]) /
        totalWeight + mlBonus
    );
  };

  const sortedSuppliers = [...supplierScores]
    .filter(s => {
      const locationMatch = selectedLocation === 'all' || s.location === selectedLocation;
      const categoryMatch = selectedProduct === 'all' || 
        (s.categories && s.categories.includes(selectedProduct));
      return locationMatch && categoryMatch;
    })
    .map(s => ({ ...s, overall: calculateWeightedScore(s) }))
    .sort((a, b) => b.overall - a.overall);

  const bestSupplier = sortedSuppliers[0] || {
    supplier: 'No data',
    location: 'N/A',
    overall: 0,
    price: 0,
    quality: 0,
    delivery: 0,
    reliability: 0
  };

  // Extract unique locations from data
  const locations = ['all', ...new Set(supplierScores.map(s => s.location).filter(Boolean))];

  // Chart data
  const barChartData = sortedSuppliers.slice(0, 5).map(s => ({
    name: s.supplier.slice(0, 10),
    score: s.overall,
    ml: s.mlPrediction || 0
  }));

  const pieChartData = [
    { name: 'Price', value: priceWeight[0], color: 'hsl(var(--chart-1))' },
    { name: 'Quality', value: qualityWeight[0], color: 'hsl(var(--chart-2))' },
    { name: 'Delivery', value: deliveryWeight[0], color: 'hsl(var(--chart-3))' },
    { name: 'Reliability', value: reliabilityWeight[0], color: 'hsl(var(--chart-4))' },
  ];

  const radarData = sortedSuppliers.slice(0, 3).map(s => ({
    supplier: s.supplier.slice(0, 10),
    price: s.price,
    quality: s.quality,
    delivery: s.delivery,
    reliability: s.reliability,
  }));

  return (
    <div className="space-y-6">
      {/* Filters and Model Status */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="font-inter">AI-Powered Analytics Dashboard</CardTitle>
              <CardDescription>ML predictions integrated with supplier analysis</CardDescription>
            </div>
            {modelStatus && (
              <div className="flex items-center gap-2">
                <Badge variant={modelStatus.status === 'ready' ? 'default' : 'secondary'}>
                  <Brain className="w-3 h-3 mr-1" />
                  Model: {modelStatus.status || 'offline'}
                </Badge>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleRetrainModel}
                  disabled={loading}
                >
                  <RefreshCw className={`w-4 h-4 mr-1 ${loading ? 'animate-spin' : ''}`} />
                  Retrain
                </Button>
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div>
              <Label htmlFor="location" className="mb-2 block">
                <MapPin className="w-4 h-4 inline mr-2" />
                Supplier Region
              </Label>
              <Select value={selectedLocation} onValueChange={setSelectedLocation}>
                <SelectTrigger id="location">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {locations.map(location => (
                    <SelectItem key={location} value={location}>
                      {location === 'all' ? 'All Regions' : location}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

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
                  <SelectItem value="all">All Categories</SelectItem>
                  {availableCategories.map(category => (
                    <SelectItem key={category} value={category}>
                      {category}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Weight Adjustments */}
          <div className="space-y-4 p-4 bg-gradient-subtle rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <Label className="text-sm font-medium">Criteria Weights (AI-Enhanced)</Label>
              <Badge variant="secondary">Total: {priceWeight[0] + qualityWeight[0] + deliveryWeight[0] + reliabilityWeight[0]}%</Badge>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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

              <div>
                <div className="flex justify-between mb-2">
                  <Label className="text-sm">
                    <Brain className="w-3 h-3 inline mr-1" />
                    Reliability Weight
                  </Label>
                  <span className="text-sm font-medium">{reliabilityWeight[0]}%</span>
                </div>
                <Slider
                  value={reliabilityWeight}
                  onValueChange={setReliabilityWeight}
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
            AI-Recommended Supplier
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
              <p className="text-primary-foreground/80 text-sm">Weighted Score</p>
              <p className="text-3xl font-bold">{bestSupplier.overall}</p>
              <Badge className="bg-primary-foreground/20 text-primary-foreground mt-1">
                <Award className="w-3 h-3 mr-1" />
                Top Performer
              </Badge>
              {bestSupplier.mlPrediction && (
                <Badge className="bg-primary-foreground/20 text-primary-foreground mt-1 ml-2">
                  <Brain className="w-3 h-3 mr-1" />
                  ML Score: {bestSupplier.mlPrediction}
                </Badge>
              )}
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
              <div className="flex justify-between">
                <span className="text-primary-foreground/80">Reliability:</span>
                <span className="font-medium">{bestSupplier.reliability}%</span>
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
            <CardDescription>Overall scores with ML predictions</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={barChartData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="name" className="text-xs" />
                <YAxis className="text-xs" />
                <Tooltip />
                <Legend />
                <Bar dataKey="score" name="Weighted Score" fill="hsl(var(--primary))" radius={[8, 8, 0, 0]} />
                <Bar dataKey="ml" name="ML Prediction" fill="hsl(var(--chart-4))" radius={[8, 8, 0, 0]} />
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
            <CardDescription>Multi-criteria supplier analysis</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <RadarChart data={radarData}>
                <PolarGrid className="stroke-muted" />
                <PolarAngleAxis dataKey="supplier" className="text-xs" />
                <PolarRadiusAxis className="text-xs" />
                <Radar name="Price" dataKey="price" stroke="hsl(var(--chart-1))" fill="hsl(var(--chart-1))" fillOpacity={0.3} />
                <Radar name="Quality" dataKey="quality" stroke="hsl(var(--chart-2))" fill="hsl(var(--chart-2))" fillOpacity={0.3} />
                <Radar name="Delivery" dataKey="delivery" stroke="hsl(var(--chart-3))" fill="hsl(var(--chart-3))" fillOpacity={0.3} />
                <Radar name="Reliability" dataKey="reliability" stroke="hsl(var(--chart-4))" fill="hsl(var(--chart-4))" fillOpacity={0.3} />
                <Legend />
              </RadarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Performance Trends */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-inter">Reliability Trends</CardTitle>
            <CardDescription>Historical performance analysis</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={sortedSuppliers.slice(0, 5).map((s, idx) => ({
                name: s.supplier.slice(0, 10),
                reliability: s.reliability,
                predicted: s.mlPrediction || s.reliability,
                quality: s.quality
              }))}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="name" className="text-xs" />
                <YAxis className="text-xs" />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="reliability" name="Actual" stroke="hsl(var(--chart-1))" strokeWidth={2} />
                <Line type="monotone" dataKey="predicted" name="ML Predicted" stroke="hsl(var(--chart-4))" strokeWidth={2} strokeDasharray="5 5" />
                <Line type="monotone" dataKey="quality" name="Quality" stroke="hsl(var(--chart-2))" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Analytics;