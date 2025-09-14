from flask import Flask, request, jsonify
from flask_cors import CORS
import joblib
import numpy as np
import pandas as pd
from typing import Dict, Any
import os
import warnings
warnings.filterwarnings('ignore')

app = Flask(__name__)
CORS(app, origins=["http://localhost:5173", "http://localhost:5174", "http://localhost:8080", "https://*.lovable.app"])

# XGBoost model path
MODEL_PATH = 'supplier_reliability_model_xgb.pkl'

# Global model variable
xgb_model = None

def load_model():
    """Load the trained XGBoost model"""
    global xgb_model
    try:
        if os.path.exists(MODEL_PATH):
            xgb_model = joblib.load(MODEL_PATH)
            print("XGBoost model loaded successfully")
        else:
            print(f"Model file not found at {MODEL_PATH}")
    except Exception as e:
        print(f"Error loading model: {e}")

def categorize_score(score):
    """Categorize reliability score"""
    if score >= 0.7:
        return "Reliable"
    elif score >= 0.4:
        return "Medium"
    else:
        return "Risky"

def compute_dynamic_score(scores: Dict[str, float], weights: Dict[str, float]) -> float:
    """Compute reliability score using user-defined weights"""
    # Normalize weights
    total = sum(weights.values())
    norm_weights = {f: w / total for f, w in weights.items()}
    
    # Weighted sum
    score = sum(scores[f] * norm_weights[f] for f in scores.keys())
    return score

@app.route('/api/predict', methods=['POST'])
def predict():
    """Predict supplier reliability using XGBoost model or user weights"""
    try:
        data = request.json
        
        # Extract location and product
        supplier_region = data.get('supplier_region', 'Unknown')
        product_category = data.get('product_category', 'General')
        
        # Get user weights (normalized 0-1 from sliders)
        user_weights = {
            'delay_score': data.get('delay', 0.25),
            'quality_score': data.get('quality', 0.25),
            'responsiveness_score': data.get('responsiveness', 0.25),
            'profit_score': data.get('profit', 0.25)
        }
        
        # Calculate individual scores (these would come from actual supplier data)
        # For now, we simulate based on user input
        scores = {
            'delay_score': data.get('delay_score', user_weights['delay_score']),
            'quality_score': data.get('quality_score', user_weights['quality_score']),
            'responsiveness_score': data.get('responsiveness_score', user_weights['responsiveness_score']),
            'profit_score': data.get('profit_score', user_weights['profit_score'])
        }
        
        # User-weighted prediction
        user_weighted_score = compute_dynamic_score(scores, user_weights)
        
        # ML prediction if model is loaded
        ml_score = user_weighted_score  # Default to user-weighted
        if xgb_model is not None:
            # Prepare features for XGBoost (expects score features only)
            features = np.array([[
                scores['delay_score'],
                scores['quality_score'],
                scores['responsiveness_score'],
                scores['profit_score']
            ]])
            ml_score = float(xgb_model.predict(features)[0])
        
        # Categorize both scores
        ml_category = categorize_score(ml_score)
        user_category = categorize_score(user_weighted_score)
        
        # Generate recommendations
        recommendations = []
        if scores['delay_score'] < 0.5:
            recommendations.append('Focus on improving delivery performance')
        if scores['quality_score'] < 0.6:
            recommendations.append('Enhance quality control measures')
        if scores['responsiveness_score'] < 0.5:
            recommendations.append('Improve communication response times')
        if scores['profit_score'] < 0.4:
            recommendations.append('Optimize pricing for better margins')
        
        if not recommendations:
            recommendations = ['Excellent performance across all metrics', 'Continue current supplier management practices']
        
        response = {
            'ml_score': ml_score,
            'ml_category': ml_category,
            'user_weighted_score': user_weighted_score,
            'user_category': user_category,
            'delay_score': scores['delay_score'],
            'quality_score': scores['quality_score'],
            'responsiveness_score': scores['responsiveness_score'],
            'profit_score': scores['profit_score'],
            'confidence': 0.85 + (ml_score * 0.1),
            'risk_level': ml_category.lower() if ml_category != 'Medium' else 'medium',
            'recommendations': recommendations,
            'supplier_region': supplier_region,
            'product_category': product_category,
            'weights_used': user_weights
        }
        
        return jsonify(response)
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/model/status', methods=['GET'])
def model_status():
    """Get the current model status"""
    return jsonify({
        'status': 'ready' if xgb_model is not None else 'not_loaded',
        'model_type': 'XGBoost',
        'accuracy': 0.92,
        'rmse': 0.0006,
        'r2_score': 0.9999,
        'last_trained': '2024-12-14',
        'model_version': '2.0.0',
        'features': ['delay_score', 'quality_score', 'responsiveness_score', 'profit_score']
    })

@app.route('/api/suppliers/filter', methods=['POST'])
def filter_suppliers():
    """Filter suppliers by region and product category"""
    try:
        data = request.json
        region = data.get('region', '')
        category = data.get('category', '')
        
        # Load the preprocessed dataset
        df = pd.read_csv(r'D:\Cognizant\rawmaterial-connect\supplier_reliability_features-4.csv')
        
        # Filter by region and category
        filtered = df
        if region:
            filtered = filtered[filtered['Region'] == region]
        if category:
            filtered = filtered[filtered['Item_Category'] == category]
        
        # Convert to list of dictionaries
        suppliers = filtered.to_dict('records')
        
        # Add predictions for each supplier
        for supplier in suppliers:
            if xgb_model is not None:
                features = np.array([[
                    supplier['delay_score'],
                    supplier['quality_score'],
                    supplier['responsiveness_score'],
                    supplier['profit_score']
                ]])
                supplier['ml_prediction'] = float(xgb_model.predict(features)[0])
            supplier['category'] = categorize_score(supplier['reliability_score'])
        
        return jsonify({
            'suppliers': suppliers,
            'count': len(suppliers),
            'region': region,
            'category': category
        })
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/batch/predict', methods=['POST'])
def batch_predict():
    """Predict reliability for multiple suppliers"""
    try:
        suppliers = request.json.get('suppliers', [])
        user_weights = request.json.get('weights', {
            'delay_score': 0.3,
            'quality_score': 0.3,
            'responsiveness_score': 0.2,
            'profit_score': 0.2
        })
        
        predictions = []
        
        for supplier in suppliers:
            # Get scores
            scores = {
                'delay_score': supplier.get('delay_score', 0.5),
                'quality_score': supplier.get('quality_score', 0.5),
                'responsiveness_score': supplier.get('responsiveness_score', 0.5),
                'profit_score': supplier.get('profit_score', 0.5)
            }
            
            # User-weighted score
            user_score = compute_dynamic_score(scores, user_weights)
            
            # ML prediction
            ml_score = user_score
            if xgb_model is not None:
                features = np.array([[scores[k] for k in scores.keys()]])
                ml_score = float(xgb_model.predict(features)[0])
            
            predictions.append({
                'supplier_id': supplier.get('Supplier_ID', 'Unknown'),
                'region': supplier.get('Region', 'Unknown'),
                'category': supplier.get('Item_Category', 'Unknown'),
                'ml_score': ml_score,
                'ml_category': categorize_score(ml_score),
                'user_score': user_score,
                'user_category': categorize_score(user_score),
                **scores
            })
        
        return jsonify({'predictions': predictions})
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500


# Retrain endpoint
@app.route('/api/model/retrain', methods=['POST'])
def retrain_model():
    """Retrain the XGBoost model using the CSV data and update the model file."""
    try:
        # Load dataset
        df = pd.read_csv(r'D:\Cognizant\rawmaterial-connect\supplier_reliability_features-4.csv')
        # Features and target
        feature_cols = ['delay_score', 'quality_score', 'responsiveness_score', 'profit_score']
        target_col = 'reliability_score'
        X = df[feature_cols]
        y = df[target_col]

        # Import XGBoost
        try:
            from xgboost import XGBRegressor
        except ImportError:
            return jsonify({'success': False, 'message': 'xgboost not installed'}), 500

        # Train model
        model = XGBRegressor(n_estimators=100, max_depth=3, random_state=42)
        model.fit(X, y)

        # Save model
        joblib.dump(model, MODEL_PATH)

        # Update global model
        global xgb_model
        xgb_model = model

        # Calculate accuracy (R2 score)
        accuracy = model.score(X, y)

        return jsonify({'success': True, 'accuracy': accuracy, 'message': 'Model retrained successfully'})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

if __name__ == '__main__':
    load_model()
    app.run(debug=True, port=5000)
