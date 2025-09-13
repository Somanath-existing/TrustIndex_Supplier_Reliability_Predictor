// Types for the supplier dataset
export interface SupplierOrder {
  PO_ID: string;
  Supplier_ID: string;
  Order_Date: string;
  Requested_Delivery_Date: string;
  Promised_Lead_Time_days: number;
  Delivery_Date: string;
  Order_Status: 'Delivered' | 'Cancelled' | 'Pending';
  Quantity_Ordered: number;
  Quantity_Delivered: number;
  Unit_Price: number;
  Negotiated_Price: number;
  Defective_Units: number;
  Compliance: 'Yes' | 'No';
  Reason_for_delay: string;
  Region: string;
  Item_Category: string;
  Urgency: 'Normal' | 'Urgent' | 'Critical';
  Recorded_Communication_ResponseTime_hrs: number;
  Capacity_per_month: number;
  Min_Order_Qty: number;
  Max_Order_Qty: number;
  Shipping_Delay_days: number;
  Defective_Rate: number;
  Product_Quality: 'High Quality' | 'Medium Quality' | 'Low Quality';
  Product_Quality_Encoded: number;
  Delivery_Delay_days: number;
}

export interface SupplierSummary {
  id: string;
  name: string;
  region: string;
  categories: string[];
  totalOrders: number;
  completedOrders: number;
  cancelledOrders: number;
  avgDeliveryDelay: number;
  avgDefectRate: number;
  avgResponseTime: number;
  qualityScore: number;
  complianceRate: number;
  avgNegotiatedDiscount: number;
  capacityUtilization: number;
  reliability: number;
  recentOrders: SupplierOrder[];
  performanceTrend: Array<{
    month: string;
    qualityScore: number;
    deliveryScore: number;
    defectRate: number;
  }>;
}

// Parse CSV data
export function parseCSVData(csvText: string): SupplierOrder[] {
  const lines = csvText.split('\n');
  const headers = lines[0].split(',');
  const orders: SupplierOrder[] = [];

  for (let i = 1; i < lines.length; i++) {
    if (!lines[i].trim()) continue;
    
    const values = lines[i].split(',');
    const order: any = {};
    
    headers.forEach((header, index) => {
      const value = values[index];
      const key = header.trim();
      
      // Parse numbers
      if (['Promised_Lead_Time_days', 'Quantity_Ordered', 'Quantity_Delivered', 
           'Unit_Price', 'Negotiated_Price', 'Defective_Units', 
           'Recorded_Communication_ResponseTime_hrs', 'Capacity_per_month',
           'Min_Order_Qty', 'Max_Order_Qty', 'Shipping_Delay_days', 
           'Defective_Rate', 'Product_Quality_Encoded', 'Delivery_Delay_days'].includes(key)) {
        order[key] = parseFloat(value) || 0;
      } else {
        order[key] = value || '';
      }
    });
    
    orders.push(order as SupplierOrder);
  }
  
  return orders;
}

// Aggregate supplier data
export function aggregateSupplierData(orders: SupplierOrder[]): SupplierSummary[] {
  const supplierMap = new Map<string, SupplierOrder[]>();
  
  // Group orders by supplier
  orders.forEach(order => {
    if (!supplierMap.has(order.Supplier_ID)) {
      supplierMap.set(order.Supplier_ID, []);
    }
    supplierMap.get(order.Supplier_ID)!.push(order);
  });
  
  // Calculate summary for each supplier
  return Array.from(supplierMap.entries()).map(([supplierId, supplierOrders]) => {
    const completedOrders = supplierOrders.filter(o => o.Order_Status === 'Delivered');
    const cancelledOrders = supplierOrders.filter(o => o.Order_Status === 'Cancelled');
    
    // Calculate average metrics
    const avgDeliveryDelay = completedOrders.length > 0
      ? completedOrders.reduce((sum, o) => sum + o.Delivery_Delay_days, 0) / completedOrders.length
      : 0;
    
    const avgDefectRate = completedOrders.length > 0
      ? completedOrders.reduce((sum, o) => sum + o.Defective_Rate, 0) / completedOrders.length
      : 0;
    
    const avgResponseTime = supplierOrders.length > 0
      ? supplierOrders.reduce((sum, o) => sum + o.Recorded_Communication_ResponseTime_hrs, 0) / supplierOrders.length
      : 0;
    
    const complianceRate = supplierOrders.length > 0
      ? supplierOrders.filter(o => o.Compliance === 'Yes').length / supplierOrders.length
      : 0;
    
    // Calculate quality score (0-100)
    const qualityScores = completedOrders.map(o => o.Product_Quality_Encoded);
    const avgQualityScore = qualityScores.length > 0
      ? (qualityScores.reduce((sum, s) => sum + s, 0) / qualityScores.length) * 50 // Scale to 0-100
      : 0;
    
    // Calculate negotiated discount
    const avgNegotiatedDiscount = completedOrders.length > 0
      ? completedOrders.reduce((sum, o) => 
          sum + ((o.Unit_Price - o.Negotiated_Price) / o.Unit_Price), 0) / completedOrders.length
      : 0;
    
    // Calculate capacity utilization
    const totalCapacity = supplierOrders[0]?.Capacity_per_month || 0;
    const avgMonthlyOrders = supplierOrders.length > 0
      ? supplierOrders.reduce((sum, o) => sum + o.Quantity_Ordered, 0) / 12
      : 0;
    const capacityUtilization = totalCapacity > 0 ? avgMonthlyOrders / totalCapacity : 0;
    
    // Calculate reliability score (0-100)
    const reliability = (
      (1 - avgDefectRate) * 30 +  // 30% weight for low defect rate
      (complianceRate) * 30 +      // 30% weight for compliance
      (1 - Math.min(avgDeliveryDelay / 10, 1)) * 20 +  // 20% weight for on-time delivery
      (completedOrders.length / supplierOrders.length) * 20  // 20% weight for completion rate
    );
    
    // Get unique categories
    const categories = [...new Set(supplierOrders.map(o => o.Item_Category))];
    
    // Get region (assuming all orders from same supplier have same region)
    const region = supplierOrders[0]?.Region || 'Unknown';
    
    // Calculate performance trend by month
    const performanceTrend = calculatePerformanceTrend(completedOrders);
    
    return {
      id: supplierId,
      name: `Supplier ${supplierId}`,
      region,
      categories,
      totalOrders: supplierOrders.length,
      completedOrders: completedOrders.length,
      cancelledOrders: cancelledOrders.length,
      avgDeliveryDelay,
      avgDefectRate: avgDefectRate * 100, // Convert to percentage
      avgResponseTime,
      qualityScore: avgQualityScore,
      complianceRate: complianceRate * 100, // Convert to percentage
      avgNegotiatedDiscount: avgNegotiatedDiscount * 100, // Convert to percentage
      capacityUtilization: capacityUtilization * 100, // Convert to percentage
      reliability,
      recentOrders: supplierOrders.slice(-10), // Last 10 orders
      performanceTrend
    };
  });
}

function calculatePerformanceTrend(orders: SupplierOrder[]): SupplierSummary['performanceTrend'] {
  const monthlyData = new Map<string, SupplierOrder[]>();
  
  orders.forEach(order => {
    const date = new Date(order.Order_Date);
    const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    
    if (!monthlyData.has(monthKey)) {
      monthlyData.set(monthKey, []);
    }
    monthlyData.get(monthKey)!.push(order);
  });
  
  return Array.from(monthlyData.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-6) // Last 6 months
    .map(([month, monthOrders]) => {
      const qualityScore = monthOrders.reduce((sum, o) => sum + o.Product_Quality_Encoded, 0) / monthOrders.length * 50;
      const deliveryScore = 100 - (monthOrders.reduce((sum, o) => sum + o.Delivery_Delay_days, 0) / monthOrders.length * 10);
      const defectRate = monthOrders.reduce((sum, o) => sum + o.Defective_Rate, 0) / monthOrders.length * 100;
      
      return {
        month,
        qualityScore,
        deliveryScore: Math.max(0, deliveryScore),
        defectRate
      };
    });
}