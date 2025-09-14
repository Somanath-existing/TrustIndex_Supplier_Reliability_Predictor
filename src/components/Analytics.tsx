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
  const [showAllSuppliers, setShowAllSuppliers] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState<SupplierScore | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState('all');
  const [selectedLocation, setSelectedLocation] = useState('all');

  // Model factor weights
  const [delayWeight, setDelayWeight] = useState([30]);
  const [qualityWeight, setQualityWeight] = useState([35]);
  const [responsivenessWeight, setResponsivenessWeight] = useState([20]);
  const [profitWeight, setProfitWeight] = useState([15]);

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
              delay: (100 - supplier.delivery) / 100,
              quality: supplier.quality / 100,
              responsiveness: supplier.reliability / 100,
              profit: supplier.price / 100,
              supplier_region: supplier.location,
              product_category: supplier.categories?.[0] || 'General',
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
      delayWeight[0] +
      qualityWeight[0] +
      responsivenessWeight[0] +
      profitWeight[0];

    if (totalWeight === 0) {
      return 0;
    }

    const weightedScore =
      (supplier.delivery * delayWeight[0] +
        supplier.quality * qualityWeight[0] +
        supplier.reliability * responsivenessWeight[0] +
        supplier.price * profitWeight[0]) /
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
    { name: 'Delay', value: delayWeight[0], color: 'hsl(var(--chart-1))' },
    { name: 'Quality', value: qualityWeight[0], color: 'hsl(var(--chart-2))' },
    { name: 'Responsiveness', value: responsivenessWeight[0], color: 'hsl(var(--chart-3))' },
    { name: 'Profit', value: profitWeight[0], color: 'hsl(var(--chart-4))' },
  ];

  return (
    <div className="space-y-6">
      {/* Filters and Model Status */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="font-inter">Supplier Analytics Dashboard</CardTitle>
              <CardDescription>Supplier predictions integrated with analysis</CardDescription>
            </div>
            {modelStatus && (
              <div className="flex items-center gap-2">
                <Badge variant={modelStatus.status === 'ready' ? 'default' : 'secondary'}>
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
              <Label className="text-sm font-medium">Model Factor Weights</Label>
              <Badge variant="secondary">
                Total: {delayWeight[0] + qualityWeight[0] + responsivenessWeight[0] + profitWeight[0]}%
              </Badge>
            </div>

            {/* Sliders */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Delay */}
              <div>
                <div className="flex justify-between mb-2">
                  <Label className="text-sm">Delay</Label>
                  <span className="text-sm font-medium">{delayWeight[0]}%</span>
                </div>
                <Slider value={delayWeight} onValueChange={setDelayWeight} max={100} step={1} />
              </div>

              {/* Quality */}
              <div>
                <div className="flex justify-between mb-2">
                  <Label className="text-sm">Quality</Label>
                  <span className="text-sm font-medium">{qualityWeight[0]}%</span>
                </div>
                <Slider value={qualityWeight} onValueChange={setQualityWeight} max={100} step={1} />
              </div>

              {/* Responsiveness */}
              <div>
                <div className="flex justify-between mb-2">
                  <Label className="text-sm">Responsiveness</Label>
                  <span className="text-sm font-medium">{responsivenessWeight[0]}%</span>
                </div>
                <Slider value={responsivenessWeight} onValueChange={setResponsivenessWeight} max={100} step={1} />
              </div>

              {/* Profit */}
              <div>
                <div className="flex justify-between mb-2">
                  <Label className="text-sm">Profit</Label>
                  <span className="text-sm font-medium">{profitWeight[0]}%</span>
                </div>
                <Slider value={profitWeight} onValueChange={setProfitWeight} max={100} step={1} />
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
            Top Supplier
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

        {/* Supplier List */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-inter">Top Suppliers</CardTitle>
            <CardDescription>Based on current filters and model weights</CardDescription>
          </CardHeader>
          <CardContent>
            {sortedSuppliers.slice(0, 5).map(supplier => (
              <div key={supplier.supplier} className="flex justify-between py-2 border-b last:border-b-0">
                <div>
                  <p className="text-sm font-medium">{supplier.supplier}</p>
                  <p className="text-xs text-primary-foreground/80">{supplier.location}</p>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => { setSelectedSupplier(supplier); setShowModal(true); }}>
                    View Details
                  </Button>
                </div>
              </div>
            ))}
            <div className="mt-4 flex justify-end">
              <Button variant="default" size="sm" onClick={() => setShowAllSuppliers(true)}>
                All Suppliers
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
      {/* Supplier Details Modal */}
      {showModal && selectedSupplier && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
          <div className="bg-white rounded-lg shadow-lg p-6 w-full max-w-md">
            <h2 className="text-xl font-bold mb-2">Supplier Details</h2>
            <div className="mb-4">
              <p><span className="font-semibold">Name:</span> {selectedSupplier.supplier}</p>
              <p><span className="font-semibold">Location:</span> {selectedSupplier.location}</p>
              <p><span className="font-semibold">Weighted Score:</span> {selectedSupplier.overall}</p>
              <p><span className="font-semibold">Price:</span> {selectedSupplier.price}%</p>
              <p><span className="font-semibold">Quality:</span> {selectedSupplier.quality}%</p>
              <p><span className="font-semibold">Delivery:</span> {selectedSupplier.delivery}%</p>
              <p><span className="font-semibold">Reliability:</span> {selectedSupplier.reliability}%</p>
              {selectedSupplier.categories && (
                <p><span className="font-semibold">Categories:</span> {selectedSupplier.categories.join(', ')}</p>
              )}
            </div>
            <Button variant="default" onClick={() => setShowModal(false)}>
              Close
            </Button>
          </div>
        </div>
      )}
      {/* All Suppliers Modal */}
      {showAllSuppliers && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
          <div className="bg-white rounded-lg shadow-lg p-6 w-full max-w-2xl overflow-auto max-h-[80vh]">
            <h2 className="text-xl font-bold mb-4">All Suppliers</h2>
            <table className="w-full text-left border">
              <thead>
                <tr>
                  <th className="py-2 px-3 border-b">Name</th>
                  <th className="py-2 px-3 border-b">Location</th>
                  <th className="py-2 px-3 border-b">Reliability Score</th>
                  <th className="py-2 px-3 border-b">Weighted Score</th>
                </tr>
              </thead>
              <tbody>
                {sortedSuppliers.map(supplier => (
                  <tr key={supplier.supplier}>
                    <td className="py-2 px-3 border-b">{supplier.supplier}</td>
                    <td className="py-2 px-3 border-b">{supplier.location}</td>
                    <td className="py-2 px-3 border-b">{supplier.reliability}%</td>
                    <td className="py-2 px-3 border-b">{supplier.overall}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="mt-4 flex justify-end">
              <Button variant="default" onClick={() => setShowAllSuppliers(false)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Analytics;