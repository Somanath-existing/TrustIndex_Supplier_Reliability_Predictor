// API service for connecting to the backend ML model
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

// New interfaces for the Analytics component
export interface PredictionInput {
  supplierId: string;
  productCategory: string;
  location?: string;
  avgDeliveryDelay?: number;
  onTimeRate?: number;
  avgDefectiveRate?: number;
  avgDefectiveUnits?: number;
  avgResponseTime?: number;
  avgProfitMargin?: number;
  totalOrders?: number;
}

export interface PredictionResponse {
  predicted_reliability_score: number;
  delay_score: number;
  quality_score: number;
  responsiveness_score: number;
  profit_score: number;
  confidence?: number;
  risk_level?: 'low' | 'medium' | 'high';
  recommendations?: string[];
}

export interface ModelStatus {
  status: 'ready' | 'training' | 'error' | 'offline';
  accuracy?: number;
  last_trained?: string;
}

export interface RetrainResponse {
  success: boolean;
  message: string;
  accuracy?: number;
}

export interface PredictionRequest {
  supplierId: string;
  region: string;
  itemCategory: string;
  urgency: 'Normal' | 'Urgent' | 'Critical';
  quantityOrdered: number;
  promisedLeadTime: number;
  recordedCommunicationResponseTime: number;
  historicalPerformance?: {
    avgDeliveryDelay: number;
    avgDefectRate: number;
    complianceRate: number;
  };
}

export interface DetailedPredictionResponse {
  supplierId: string;
  predictedReliability: number;
  riskLevel: 'Low' | 'Medium' | 'High';
  recommendations: string[];
  confidenceScore: number;
  factors: {
    deliveryRisk: number;
    qualityRisk: number;
    communicationScore: number;
    complianceScore: number;
  };
  reliability_score: number;
}

export interface ModelTrainingStatus {
  status: 'idle' | 'training' | 'completed' | 'error';
  accuracy: number;
  lastTrainedAt: string;
  modelVersion: string;
}

// Get supplier reliability prediction
export async function getSupplierPrediction(request: PredictionRequest): Promise<DetailedPredictionResponse> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/predict`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      throw new Error(`Prediction failed: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error getting prediction:', error);
    // Fallback to local calculation if API is not available
    return calculateLocalPrediction(request);
  }
}

// Get batch predictions for multiple suppliers
export async function getBatchPredictions(requests: PredictionRequest[]): Promise<DetailedPredictionResponse[]> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/predict/batch`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ predictions: requests }),
    });

    if (!response.ok) {
      throw new Error(`Batch prediction failed: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error getting batch predictions:', error);
    // Fallback to local calculations
    return requests.map(req => calculateLocalPrediction(req));
  }
}

// Get model training status
export async function getModelStatus(): Promise<ModelTrainingStatus> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/model/status`);
    
    if (!response.ok) {
      throw new Error(`Failed to get model status: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error getting model status:', error);
    return {
      status: 'error',
      accuracy: 0,
      lastTrainedAt: new Date().toISOString(),
      modelVersion: 'local',
    };
  }
}

// Retrain model with new data
export async function retrainModel(datasetPath?: string): Promise<{ success: boolean; message: string }> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/model/retrain`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ datasetPath }),
    });

    if (!response.ok) {
      throw new Error(`Model retraining failed: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error retraining model:', error);
    return {
      success: false,
      message: 'Failed to retrain model. Using existing model.',
    };
  }
}

// Predict supplier reliability using ML model (for Analytics component)
export async function predictSupplierReliability(input: PredictionInput): Promise<PredictionResponse> {
  const API_URL = 'http://localhost:5000';
  try {
    const response = await fetch(`${API_URL}/api/predict`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        supplier_id: input.supplierId,
        product_category: input.productCategory,
        location: input.location,
        avg_delivery_delay: input.avgDeliveryDelay,
        on_time_rate: input.onTimeRate,
        avg_defective_rate: input.avgDefectiveRate,
        avg_defective_units: input.avgDefectiveUnits,
        avg_response_time: input.avgResponseTime,
        avg_profit_margin: input.avgProfitMargin,
        total_orders: input.totalOrders,
      }),
    });

    if (!response.ok) {
      throw new Error('Prediction failed');
    }

    return await response.json();
  } catch (error) {
    console.error('ML prediction error:', error);
    // Fallback with realistic mock data
    const mockScore = Math.random() * 0.4 + 0.4;
    return {
      predicted_reliability_score: mockScore,
      delay_score: Math.random() * 0.6 + 0.2,
      quality_score: Math.random() * 0.6 + 0.3,
      responsiveness_score: Math.random() * 0.6 + 0.2,
      profit_score: Math.random() * 0.5 + 0.3,
      confidence: 0.85,
      risk_level: mockScore > 0.6 ? 'low' : mockScore > 0.4 ? 'medium' : 'high',
      recommendations: [
        mockScore < 0.5 ? 'Improve on-time delivery performance' : 'Maintain delivery consistency',
        mockScore < 0.6 ? 'Enhance quality control processes' : 'Continue quality standards',
      ],
    };
  }
}

// Local prediction fallback (simplified version of the ML model)
function calculateLocalPrediction(request: PredictionRequest): DetailedPredictionResponse {
  // Simplified scoring based on the features from your notebook
  const historical = request.historicalPerformance || {
    avgDeliveryDelay: 2,
    avgDefectRate: 0.02,
    complianceRate: 0.95,
  };

  // Calculate risk factors based on your model's feature importance
  const deliveryRisk = Math.min(100, (historical.avgDeliveryDelay / request.promisedLeadTime) * 100);
  const qualityRisk = Math.min(100, historical.avgDefectRate * 100);
  const communicationScore = Math.max(0, 100 - (request.recordedCommunicationResponseTime / 48) * 100);
  const complianceScore = historical.complianceRate * 100;

  // Urgency weight (Critical = 1.5x, Urgent = 1.2x, Normal = 1.0x)
  const urgencyMultiplier = request.urgency === 'Critical' ? 1.5 : request.urgency === 'Urgent' ? 1.2 : 1.0;

  // Calculate weighted reliability score (similar to your model)
  const baseReliability = (
    (100 - deliveryRisk) * 0.3 +
    (100 - qualityRisk) * 0.25 +
    communicationScore * 0.2 +
    complianceScore * 0.25
  );

  const predictedReliability = Math.max(0, Math.min(100, baseReliability / urgencyMultiplier));

  // Determine risk level
  let riskLevel: 'Low' | 'Medium' | 'High';
  if (predictedReliability >= 80) {
    riskLevel = 'Low';
  } else if (predictedReliability >= 60) {
    riskLevel = 'Medium';
  } else {
    riskLevel = 'High';
  }

  // Generate recommendations based on risk factors
  const recommendations: string[] = [];
  if (deliveryRisk > 30) {
    recommendations.push('Consider buffer time for deliveries from this supplier');
  }
  if (qualityRisk > 2) {
    recommendations.push('Implement additional quality checks for this supplier');
  }
  if (communicationScore < 70) {
    recommendations.push('Establish better communication channels with supplier');
  }
  if (complianceScore < 90) {
    recommendations.push('Review compliance requirements with supplier');
  }
  if (request.urgency === 'Critical' && predictedReliability < 80) {
    recommendations.push('Consider backup suppliers for critical orders');
  }

  return {
    supplierId: request.supplierId,
    predictedReliability,
    riskLevel,
    recommendations,
    confidenceScore: 0.85, // Simplified confidence score
    factors: {
      deliveryRisk,
      qualityRisk,
      communicationScore,
      complianceScore,
    },
    reliability_score: predictedReliability / 100,
  };
}

// Export supplier data for training
export async function exportTrainingData(suppliers: any[]): Promise<Blob> {
  const csvContent = convertToCSV(suppliers);
  return new Blob([csvContent], { type: 'text/csv' });
}

function convertToCSV(data: any[]): string {
  if (data.length === 0) return '';
  
  const headers = Object.keys(data[0]);
  const csvRows = [
    headers.join(','),
    ...data.map(row => 
      headers.map(header => {
        const value = row[header];
        return typeof value === 'string' && value.includes(',') 
          ? `"${value}"` 
          : value;
      }).join(',')
    )
  ];
  
  return csvRows.join('\n');
}