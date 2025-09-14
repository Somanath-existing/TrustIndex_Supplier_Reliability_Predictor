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
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  Trophy,
  Package,
  MapPin,
  Award,
  Brain,
  RefreshCw,
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { predictSupplierReliability, getModelStatus, retrainModel } from '@/services/api';
import { parseCSVData, aggregateSupplierData } from '@/utils/dataProcessing';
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

  // New 7 weights
  const [deliveryDelayWeight, setDeliveryDelayWeight] = useState([15]);
  const [onTimeRateWeight, setOnTimeRateWeight] = useState([15]);
  const [defectiveRateWeight, setDefectiveRateWeight] = useState([15]);
  const [defectiveUnitsWeight, setDefectiveUnitsWeight] = useState([15]);
  const [responseTimeWeight, setResponseTimeWeight] = useState([15]);
  const [profitMarginWeight, setProfitMarginWeight] = useState([15]);
  const [ordersWeight, setOrdersWeight] = useState([10]);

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

      // Extract categories
      const allCategories = new Set<string>();
      aggregated.forEach(supplier => {
        supplier.categories.forEach(cat => {
          if (cat && cat.trim()) allCategories.add(cat.trim());
        });
      });
      setAvailableCategories(Array.from(allCategories).sort());

      // Convert to SupplierScore
      const scores: SupplierScore[] = aggregated.map(s => ({
        supplier: s.name || s.id,
        price: Math.round(100 - (s.avgNegotiatedDiscount || 0) * 100),
        quality: Math.round(s.qualityScore),
        delivery: Math.round(100 - s.avgDeliveryDelay),
        reliability: Math.round(s.reliability),
        overall: Math.round(s.reliability),
        location: s.region || 'Global',
        categories: s.categories,
        mlPrediction: undefined,
      }));

      setSupplierScores(scores);
      await getMlPredictions(scores);
    } catch (error) {
      console.error('Error loading supplier data:', error);
      toast({
        title: 'Data Loading Failed',
        description: 'There was an issue processing local data.',
        variant: 'destructive',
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
              supplierId: supplier.supplier,
              productCategory: supplier.categories?.[0] || 'General',
              location: supplier.location,
              avgDeliveryDelay: 100 - supplier.delivery,
              avgDefectiveRate: (100 - supplier.quality) / 100,
              onTimeRate: supplier.reliability / 100,
              avgDefectiveUnits: 20 + Math.random() * 30,
              avgResponseTime: 20 + Math.random() * 10,
              avgProfitMargin: (supplier.price - 100) / 100,
              totalOrders: 50 + Math.floor(Math.random() * 100),
            });
            return { ...supplier, mlPrediction: Math.round(prediction.predicted_reliability_score * 100) };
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
        title: result.success ? 'Model Retrained' : 'Retraining Info',
        description: accuracy ? `New accuracy: ${(accuracy * 100).toFixed(2)}%` : result.message,
      });
      await checkModelStatus();
    } catch (error) {
      toast({
        title: 'Retraining Failed',
        description: 'Could not retrain the model. Backend might not be available.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const calculateWeightedScore = (supplier: SupplierScore): number => {
    const totalWeight =
      deliveryDelayWeight[0] +
      onTimeRateWeight[0] +
      defectiveRateWeight[0] +
      defectiveUnitsWeight[0] +
      responseTimeWeight[0] +
      profitMarginWeight[0] +
      ordersWeight[0];

    if (totalWeight === 0) {
      return 0;
    }

    const weightedScore =
      (supplier.delivery * deliveryDelayWeight[0] +
        supplier.reliability * onTimeRateWeight[0] +
        supplier.quality * defectiveRateWeight[0] +
        supplier.quality * defectiveUnitsWeight[0] +
        supplier.price * profitMarginWeight[0] +
        supplier.reliability * responseTimeWeight[0] +
        supplier.overall * ordersWeight[0]) /
      totalWeight;

    const mlBonus = supplier.mlPrediction ? supplier.mlPrediction / 20 : 0;

    return Math.round(Math.max(0, Math.min(100, weightedScore + mlBonus)));
  };


  const sortedSuppliers = [...supplierScores]
    .filter(s => {
      const locationMatch = selectedLocation === 'all' || s.location === selectedLocation;
      const categoryMatch = selectedProduct === 'all' || (s.categories && s.categories.includes(selectedProduct));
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
    reliability: 0,
  };

  const locations = ['all', ...new Set(supplierScores.map(s => s.location).filter(Boolean))];

  const pieChartData = [
    { name: 'Avg Delivery Delay', value: deliveryDelayWeight[0], color: 'hsl(var(--chart-1))' },
    { name: 'On-time Rate', value: onTimeRateWeight[0], color: 'hsl(var(--chart-2))' },
    { name: 'Defective Rate', value: defectiveRateWeight[0], color: 'hsl(var(--chart-3))' },
    { name: 'Defective Units', value: defectiveUnitsWeight[0], color: 'hsl(var(--chart-4))' },
    { name: 'Response Time', value: responseTimeWeight[0], color: 'hsl(var(--chart-5))' },
    { name: 'Profit Margin', value: profitMarginWeight[0], color: 'hsl(var(--chart-6))' },
    { name: 'Total Orders', value: ordersWeight[0], color: 'hsl(var(--chart-7))' },
  ];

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
          {/* Filters */}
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
              <Badge variant="secondary">
                Total:{' '}
                {deliveryDelayWeight[0] +
                  onTimeRateWeight[0] +
                  defectiveRateWeight[0] +
                  defectiveUnitsWeight[0] +
                  responseTimeWeight[0] +
                  profitMarginWeight[0] +
                  ordersWeight[0]}
                %
              </Badge>
            </div>

            {/* Sliders */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Delivery Delay */}
              <div>
                <div className="flex justify-between mb-2">
                  <Label className="text-sm">Avg Delivery Delay</Label>
                  <span className="text-sm font-medium">{deliveryDelayWeight[0]}%</span>
                </div>
                <Slider value={deliveryDelayWeight} onValueChange={setDeliveryDelayWeight} max={100} step={1} />
              </div>

              {/* On-time Rate */}
              <div>
                <div className="flex justify-between mb-2">
                  <Label className="text-sm">On-time Rate</Label>
                  <span className="text-sm font-medium">{onTimeRateWeight[0]}%</span>
                </div>
                <Slider value={onTimeRateWeight} onValueChange={setOnTimeRateWeight} max={100} step={1} />
              </div>

              {/* Defective Rate */}
              <div>
                <div className="flex justify-between mb-2">
                  <Label className="text-sm">Defective Rate</Label>
                  <span className="text-sm font-medium">{defectiveRateWeight[0]}%</span>
                </div>
                <Slider value={defectiveRateWeight} onValueChange={setDefectiveRateWeight} max={100} step={1} />
              </div>

              {/* Defective Units */}
              <div>
                <div className="flex justify-between mb-2">
                  <Label className="text-sm">Defective Units</Label>
                  <span className="text-sm font-medium">{defectiveUnitsWeight[0]}%</span>
                </div>
                <Slider value={defectiveUnitsWeight} onValueChange={setDefectiveUnitsWeight} max={100} step={1} />
              </div>

              {/* Response Time */}
              <div>
                <div className="flex justify-between mb-2">
                  <Label className="text-sm">Response Time</Label>
                  <span className="text-sm font-medium">{responseTimeWeight[0]}%</span>
                </div>
                <Slider value={responseTimeWeight} onValueChange={setResponseTimeWeight} max={100} step={1} />
              </div>

              {/* Profit Margin */}
              <div>
                <div className="flex justify-between mb-2">
                  <Label className="text-sm">Profit Margin</Label>
                  <span className="text-sm font-medium">{profitMarginWeight[0]}%</span>
                </div>
                <Slider value={profitMarginWeight} onValueChange={setProfitMarginWeight} max={100} step={1} />
              </div>

              {/* Total Orders */}
              <div>
                <div className="flex justify-between mb-2">
                  <Label className="text-sm">Total Orders</Label>
                  <span className="text-sm font-medium">{ordersWeight[0]}%</span>
                </div>
                <Slider value={ordersWeight} onValueChange={setOrdersWeight} max={100} step={1} />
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
                  label={({ name, value }) => `${name.split(' ').pop()}: ${value}%`}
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
      </div>
    </div>
  );
};

export default Analytics;