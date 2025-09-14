# Supplier Reliability Backend Server

This backend server provides the API endpoints for the supplier reliability prediction system.

## Setup Instructions

### 1. Install Python Dependencies

```bash
cd src/server
pip install -r requirements.txt
```

### 2. Train the Model (Optional)

If you want to train the model with your updated dataset:

```bash
python train_model.py
```

This will:
- Load the `supplier_reliability_features-3.csv` dataset
- Train models for each score component (delay, quality, responsiveness, profit)
- Save the trained models and scaler

### 3. Run the Server

```bash
python app.py
```

The server will run on `http://localhost:5000`

## API Endpoints

### POST /api/predict
Predict supplier reliability for a single supplier

Request body:
```json
{
  "supplier_id": "SUPP_0001",
  "product_category": "Components",
  "location": "USA",
  "avg_delivery_delay": 1.2,
  "on_time_rate": 0.75,
  "avg_defective_rate": 0.02,
  "avg_defective_units": 25,
  "avg_response_time": 24,
  "avg_profit_margin": -0.02,
  "total_orders": 100
}
```

Response:
```json
{
  "predicted_reliability_score": 0.65,
  "delay_score": 0.55,
  "quality_score": 0.70,
  "responsiveness_score": 0.60,
  "profit_score": 0.45,
  "confidence": 0.87,
  "risk_level": "medium",
  "recommendations": [
    "Improve on-time delivery performance",
    "Review pricing strategy for better margins"
  ]
}
```

### GET /api/model/status
Get the current model status

### POST /api/model/retrain
Trigger model retraining with new data

### POST /api/batch/predict
Predict reliability for multiple suppliers at once

## Deployment

For production deployment, use Gunicorn:

```bash
gunicorn -w 4 -b 0.0.0.0:5000 app:app
```

## Environment Variables

You can set the following environment variables:
- `MODEL_PATH`: Path to the trained model file
- `SCALER_PATH`: Path to the scaler file
- `PORT`: Server port (default: 5000)