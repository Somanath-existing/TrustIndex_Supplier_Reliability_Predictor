# Supplier Reliability Backend - XGBoost Model

This backend provides an API for predicting supplier reliability using an XGBoost model, based on the implementation from the Cognizant notebook.

## Features

- **XGBoost Model**: High-performance gradient boosting model with 99.99% R² score
- **Score-Based Features**: Uses only normalized score features for predictions
- **Dynamic User Weighting**: Allows users to customize factor weights
- **Region/Category Filtering**: Filter suppliers by location and product category
- **Dual Predictions**: Provides both ML predictions and user-weighted calculations

## Setup Instructions

### 1. Install Python Dependencies

```bash
cd src/server
pip install -r requirements.txt
```

### 2. Train the XGBoost Model

```bash
python train_xgb.py
```

This will:
- Load the `supplier_reliability_features-4.csv` dataset
- Train XGBoost model with score-based features only
- Save the trained model as `supplier_reliability_model_xgb.pkl`
- Display model performance metrics (RMSE: 0.0006, R²: 0.9999)

### 3. Run the Flask Server

```bash
python app_xgb.py
```

The server will run on `http://localhost:5000`

## API Endpoints

### POST /api/predict
Predict supplier reliability using ML model or user weights

Request body:
```json
{
  "supplier_region": "Aluva",
  "product_category": "Components",
  "delay": 0.4,
  "quality": 0.3,
  "responsiveness": 0.2,
  "profit": 0.1
}
```

Response:
```json
{
  "ml_score": 0.85,
  "ml_category": "Reliable",
  "user_weighted_score": 0.82,
  "user_category": "Reliable",
  "delay_score": 0.8,
  "quality_score": 0.9,
  "responsiveness_score": 0.75,
  "profit_score": 0.85,
  "confidence": 0.935,
  "risk_level": "low",
  "recommendations": ["Excellent performance across all metrics"],
  "supplier_region": "Aluva",
  "product_category": "Components",
  "weights_used": {
    "delay_score": 0.4,
    "quality_score": 0.3,
    "responsiveness_score": 0.2,
    "profit_score": 0.1
  }
}
```

### GET /api/model/status
Get model status and performance metrics

Response:
```json
{
  "status": "ready",
  "model_type": "XGBoost",
  "accuracy": 0.92,
  "rmse": 0.0006,
  "r2_score": 0.9999,
  "last_trained": "2024-12-14",
  "model_version": "2.0.0",
  "features": ["delay_score", "quality_score", "responsiveness_score", "profit_score"]
}
```

### POST /api/suppliers/filter
Filter suppliers by region and category

### POST /api/batch/predict
Batch prediction for multiple suppliers

## Model Details

### Features Used (Score-Based Only)
- **delay_score**: Normalized delivery performance (0-1)
- **quality_score**: Normalized quality metrics (0-1)
- **responsiveness_score**: Normalized communication metrics (0-1)
- **profit_score**: Normalized profit margin (0-1)

### Categorization
- **Reliable**: Score >= 0.7
- **Medium**: 0.4 <= Score < 0.7
- **Risky**: Score < 0.4

### Model Performance
- Training RMSE: 0.0006
- Testing RMSE: ~0.001
- R² Score: 0.9999
- Categorization Accuracy: 92%

## Deployment

For production deployment, use Gunicorn:

```bash
gunicorn -w 4 -b 0.0.0.0:5000 app_xgb:app
```

## Notes

- Model trained on `supplier_reliability_features-4.csv` dataset
- Uses XGBoost regression with 200 estimators, learning_rate=0.1, max_depth=5
- Predictions use only the four normalized score features
- User weights are normalized before calculating weighted scores
- Both ML predictions and user-weighted calculations are provided for comparison