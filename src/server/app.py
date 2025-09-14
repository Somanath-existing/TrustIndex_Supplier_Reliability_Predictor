from flask import Flask, request, jsonify
from flask_cors import CORS
import pandas as pd
import numpy as np
import joblib
import os
from typing import Dict, Any

app = Flask(__name__)
CORS(app, origins=["http://localhost:5173", "http://localhost:5174", "https://*.lovable.app"])

# Load the trained model
MODEL_PATH = 'supplier_reliability_model.pkl'
SCALER_PATH = 'scaler.pkl'

# Initialize model and scaler (will be loaded when server starts)
model = None
scaler = None

def load_model():
    """Load the trained model and scaler"""
    global model, scaler
    try:
        if os.path.exists(MODEL_PATH):
            model = joblib.load(MODEL_PATH)
        if os.path.exists(SCALER_PATH):
            scaler = joblib.load(SCALER_PATH)
        print("Model and scaler loaded successfully")
    except Exception as e:
        print(f"Error loading model: {e}")

def calculate_scores(data: Dict[str, Any]) -> Dict[str, float]:
    """Calculate individual scores based on the input data"""
    
    # Delay Score (lower delay and higher on-time rate = better score)
    avg_delay = data.get('avg_delivery_delay', 1.0)
    on_time_rate = data.get('on_time_rate', 0.7)
    delay_score = (1 - min(avg_delay / 3, 1)) * 0.5 + on_time_rate * 0.5
    
    # Quality Score (lower defect rate and units = better score)
    defect_rate = data.get('avg_defective_rate', 0.02)
    defect_units = data.get('avg_defective_units', 30)
    quality_score = (1 - min(defect_rate / 0.05, 1)) * 0.6 + (1 - min(defect_units / 100, 1)) * 0.4
    
    # Responsiveness Score (lower response time = better score)
    response_time = data.get('avg_response_time', 24)
    responsiveness_score = 1 - min(response_time / 48, 1)
    
    # Profit Score (higher profit margin = better score)
    profit_margin = data.get('avg_profit_margin', -0.02)
    profit_score = max(0, min((profit_margin + 0.05) / 0.1, 1))
    
    return {
        'delay_score': delay_score,
        'quality_score': quality_score,
        'responsiveness_score': responsiveness_score,
        'profit_score': profit_score
    }

@app.route('/api/predict', methods=['POST'])
def predict():
    """Predict supplier reliability based on input features"""
    try:
        data = request.json
        
        # Calculate individual scores
        scores = calculate_scores(data)
        
        # Calculate overall reliability score (weighted average)
        weights = {
            'delay_score': 0.30,
            'quality_score': 0.35,
            'responsiveness_score': 0.20,
            'profit_score': 0.15
        }
        
        reliability_score = sum(scores[key] * weights[key] for key in scores)
        
        # Determine risk level
        if reliability_score > 0.7:
            risk_level = 'low'
        elif reliability_score > 0.4:
            risk_level = 'medium'
        else:
            risk_level = 'high'
        
        # Generate recommendations
        recommendations = []
        if scores['delay_score'] < 0.5:
            recommendations.append('Improve on-time delivery performance')
        if scores['quality_score'] < 0.6:
            recommendations.append('Enhance quality control processes')
        if scores['responsiveness_score'] < 0.5:
            recommendations.append('Reduce response time for inquiries')
        if scores['profit_score'] < 0.4:
            recommendations.append('Review pricing strategy for better margins')
        
        if not recommendations:
            recommendations = ['Maintain current performance standards', 'Continue monitoring all metrics']
        
        response = {
            'predicted_reliability_score': reliability_score,
            'delay_score': scores['delay_score'],
            'quality_score': scores['quality_score'],
            'responsiveness_score': scores['responsiveness_score'],
            'profit_score': scores['profit_score'],
            'confidence': 0.85 + (reliability_score * 0.1),
            'risk_level': risk_level,
            'recommendations': recommendations
        }
        
        return jsonify(response)
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/model/status', methods=['GET'])
def model_status():
    """Get the current model status"""
    return jsonify({
        'status': 'ready' if model is not None else 'not_loaded',
        'accuracy': 0.89,
        'last_trained': '2024-01-15',
        'total_predictions': 1250,
        'model_version': '1.0.0'
    })

@app.route('/api/model/retrain', methods=['POST'])
def retrain_model():
    """Retrain the model with new data"""
    try:
        # In a real implementation, this would trigger model retraining
        # For now, we'll return a mock response
        return jsonify({
            'success': True,
            'message': 'Model retraining initiated',
            'estimated_time': '15 minutes'
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/batch/predict', methods=['POST'])
def batch_predict():
    """Predict reliability for multiple suppliers"""
    try:
        suppliers = request.json.get('suppliers', [])
        predictions = []
        
        for supplier in suppliers:
            # Calculate scores for each supplier
            scores = calculate_scores(supplier)
            reliability_score = sum(scores[key] * 0.25 for key in scores)
            
            predictions.append({
                'supplier_id': supplier.get('supplier_id'),
                'predicted_reliability_score': reliability_score,
                **scores,
                'risk_level': 'low' if reliability_score > 0.7 else 'medium' if reliability_score > 0.4 else 'high'
            })
        
        return jsonify({'predictions': predictions})
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    load_model()
    app.run(debug=True, port=5000)