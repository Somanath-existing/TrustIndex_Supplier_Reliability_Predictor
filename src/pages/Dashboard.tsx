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
  const [categoryDropdownOpen, setCategoryDropdownOpen] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('supplier-management');
  const [stats, setStats] = useState([
    { title: 'Total Suppliers', value: '0', icon: Users, trend: '+0%', trendUp: true, color: 'text-primary' },
    { title: 'Active Products', value: '0', icon: Package, trend: '+0%', trendUp: true, color: 'text-secondary' },
  ]);

  useEffect(() => {
    console.log('Dashboard component mounted');
    // Calculate real statistics from dataset
    try {
      console.log('Parsing CSV data...');
      const parsedData = parseCSVData(supplierCSV);
      console.log('Parsed data:', parsedData.length, 'entries');
      const aggregated = aggregateSupplierData(parsedData);
      console.log('Aggregated data:', aggregated.length, 'suppliers');
      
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
      
      // Calculate trend comparisons (simulated based on performance)
      const supplierTrend = totalSuppliers > 100 ? '+12%' : '+8%';
      const productTrend = activeProducts > 15 ? '+5%' : '+3%';
      
      setStats([
        { 
          title: 'Total Suppliers', 
          value: totalSuppliers.toString(), 
          icon: Users,
          trend: '',
          trendUp: true,
          color: 'text-primary' 
        },
        { 
          title: 'Product Categories', 
          value: Array.from(allCategories).join(', '), 
          icon: Package,
          trend: '',
          trendUp: true,
          color: 'text-secondary' 
        },
      ]);
      console.log('Stats updated successfully');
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

  console.log('Dashboard rendering with activeTab:', activeTab, 'stats:', stats);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card border-b shadow-sm">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center">
              <Building2 className="w-8 h-8 text-primary mr-3" />
              <h1 className="text-xl font-bold text-foreground font-inter">TrustIndex</h1>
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
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          {stats.map((stat) => (
            <Card key={stat.title} className="hover:shadow-lg transition-all duration-200">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {stat.title}
                </CardTitle>
                <stat.icon className={`h-4 w-4 ${stat.color}`} />
              </CardHeader>
              <CardContent>
                {stat.title === 'Product Categories' ? (
                  <div className="relative flex items-center w-full">
                    <button
                      type="button"
                      className="w-7 h-7 flex items-center justify-center rounded-full border border-gray-300 bg-white shadow-sm hover:shadow-md transition focus:outline-none focus:ring-2 focus:ring-primary"
                      aria-haspopup="listbox"
                      aria-expanded={categoryDropdownOpen}
                      aria-label="Show categories"
                      onClick={() => setCategoryDropdownOpen(open => !open)}
                    >
                      <span className="text-base text-primary">▼</span>
                    </button>
                    {categoryDropdownOpen && (
                      <ul
                        className="absolute top-0 left-8 w-36 bg-white border border-gray-200 rounded-lg shadow-lg z-20"
                        role="listbox"
                        tabIndex={-1}
                        style={{maxHeight: '200px', overflowY: 'auto'}}
                      >
                        {stat.value.split(',').map((cat: string, idx: number) => (
                          <li
                            key={cat}
                            role="option"
                            tabIndex={0}
                            className="px-3 py-2 hover:bg-primary/10 text-primary font-medium cursor-pointer transition rounded mb-1 focus:bg-primary/20 text-sm"
                            onKeyDown={e => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                // Optionally handle selection here
                              }
                            }}
                          >
                            {cat}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ) : (
                  <div className="text-2xl font-bold">{stat.value}</div>
                )}
                {/* Removed improvement/trend from last month */}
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