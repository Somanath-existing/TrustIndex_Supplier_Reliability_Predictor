import React, { useState, useEffect } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Building2, Users, BarChart3, Package, LogOut, TrendingUp, TrendingDown, AlertCircle, CheckCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import SupplierManagement from '@/components/SupplierManagement';
import Analytics from '@/components/Analytics';
import { useToast } from '@/hooks/use-toast';
import { parseCSVData, aggregateSupplierData } from '@/utils/dataProcessing';
// @ts-ignore
import supplierCSV from '@/data/supplier_dataset.csv?raw';

const Dashboard = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('supplier-management');
  const [stats, setStats] = useState([
    { title: 'Total Suppliers', value: '0', icon: Users, trend: '+0%', trendUp: true, color: 'text-primary' },
    { title: 'Active Products', value: '0', icon: Package, trend: '+0%', trendUp: true, color: 'text-secondary' },
    { title: 'Flagged Issues', value: '0', icon: AlertCircle, trend: '+0%', trendUp: false, color: 'text-warning' },
    { title: 'Compliance Rate', value: '0%', icon: CheckCircle, trend: '+0%', trendUp: true, color: 'text-success' },
  ]);

  useEffect(() => {
    // Calculate real statistics from dataset
    try {
      const parsedData = parseCSVData(supplierCSV);
      const aggregated = aggregateSupplierData(parsedData);
      
      // Total unique suppliers
      const totalSuppliers = aggregated.length;
      
      // Count unique product categories across all suppliers
      const allCategories = new Set<string>();
      aggregated.forEach(supplier => {
        supplier.categories.forEach(cat => {
          if (cat && cat.trim()) {
            allCategories.add(cat.trim());
          }
        });
      });
      const activeProducts = allCategories.size;
      
      // Count suppliers with low reliability as flagged issues (below 70%)
      const flaggedIssues = aggregated.filter(s => s.reliability < 70).length;
      
      // Calculate average compliance rate
      const avgComplianceRate = aggregated.length > 0 
        ? Math.round(aggregated.reduce((sum, s) => sum + s.complianceRate, 0) / aggregated.length)
        : 0;
      
      // Calculate trend comparisons (simulated based on performance)
      const supplierTrend = totalSuppliers > 100 ? '+12%' : '+8%';
      const productTrend = activeProducts > 15 ? '+5%' : '+3%';
      const issuesTrend = flaggedIssues > 10 ? '+15%' : '-23%';
      const complianceTrend = avgComplianceRate > 90 ? '+3%' : '-2%';
      
      setStats([
        { 
          title: 'Total Suppliers', 
          value: totalSuppliers.toString(), 
          icon: Users, 
          trend: supplierTrend, 
          trendUp: true,
          color: 'text-primary' 
        },
        { 
          title: 'Product Categories', 
          value: activeProducts.toString(), 
          icon: Package, 
          trend: productTrend, 
          trendUp: true,
          color: 'text-secondary' 
        },
        { 
          title: 'Flagged Issues', 
          value: flaggedIssues.toString(), 
          icon: AlertCircle, 
          trend: issuesTrend, 
          trendUp: issuesTrend.startsWith('+'),
          color: 'text-warning' 
        },
        { 
          title: 'Compliance Rate', 
          value: `${avgComplianceRate}%`, 
          icon: CheckCircle, 
          trend: complianceTrend, 
          trendUp: complianceTrend.startsWith('+'),
          color: 'text-success' 
        },
      ]);
    } catch (error) {
      console.error('Error calculating dashboard stats:', error);
    }
  }, []);

  const handleLogout = () => {
    toast({
      title: "Logged out",
      description: "You have been successfully logged out",
    });
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card border-b shadow-sm">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center">
              <Building2 className="w-8 h-8 text-primary mr-3" />
              <h1 className="text-xl font-bold text-foreground font-inter">SupplyChain Pro</h1>
            </div>
            <Button
              variant="ghost"
              onClick={handleLogout}
              className="flex items-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-6">
        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {stats.map((stat) => (
            <Card key={stat.title} className="hover:shadow-lg transition-all duration-200">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {stat.title}
                </CardTitle>
                <stat.icon className={`h-4 w-4 ${stat.color}`} />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stat.value}</div>
                <div className="flex items-center text-xs text-muted-foreground mt-1">
                  {stat.trendUp ? (
                    <TrendingUp className="w-3 h-3 mr-1 text-success" />
                  ) : (
                    <TrendingDown className="w-3 h-3 mr-1 text-destructive" />
                  )}
                  <span className={stat.trendUp ? "text-success" : "text-destructive"}>
                    {stat.trend}
                  </span>
                  <span className="ml-1">from last month</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="grid w-full max-w-md grid-cols-2">
            <TabsTrigger value="supplier-management" className="flex items-center gap-2">
              <Users className="w-4 h-4" />
              Supplier Management
            </TabsTrigger>
            <TabsTrigger value="analytics" className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4" />
              Analytics
            </TabsTrigger>
          </TabsList>

          <TabsContent value="supplier-management" className="space-y-4">
            <SupplierManagement />
          </TabsContent>

          <TabsContent value="analytics" className="space-y-4">
            <Analytics />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default Dashboard;