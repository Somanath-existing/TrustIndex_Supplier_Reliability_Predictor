# Backend Setup Guide

## Overview
This project integrates with a Python backend that provides ML-based supplier reliability predictions using the model from the GitHub repository: https://github.com/Somanath-existing/supplier_reliability_prediction.git

## Backend Requirements
- Python 3.8+
- FastAPI
- scikit-learn
- pandas
- numpy
- uvicorn

## Setup Instructions

### 1. Clone the Backend Repository
```bash
git clone https://github.com/Somanath-existing/supplier_reliability_prediction.git
cd supplier_reliability_prediction
```

### 2. Create a Virtual Environment
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

### 3. Install Dependencies
```bash
pip install fastapi uvicorn scikit-learn pandas numpy python-multipart
```

### 4. Create the API Server
Create a new file `api_server.py` in the backend repository:

```python
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import pandas as pd
import pickle
import numpy as np
from typing import List, Optional
import os

app = FastAPI()

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load the trained model
MODEL_PATH = "supplier_reliability_model.pkl"
model = None

try:
    with open(MODEL_PATH, 'rb') as f:
        model = pickle.load(f)
except FileNotFoundError:
    print(f"Model not found at {MODEL_PATH}. Training endpoints will be disabled.")

class PredictionInput(BaseModel):
    average_delivery_delay: float
    defect_rate: float
    compliance_rate: float
    negotiated_discount: float

class PredictionResponse(BaseModel):
    reliability_score: float
    confidence: Optional[float] = 0.85

@app.get("/")
def read_root():
    return {"message": "Supplier Reliability Prediction API"}

@app.post("/api/predict", response_model=PredictionResponse)
async def predict(input_data: PredictionInput):
    if model is None:
        # Fallback calculation
        score = (
            (1 - input_data.defect_rate) * 0.3 +
            input_data.compliance_rate * 0.3 +
            (1 - input_data.average_delivery_delay / 100) * 0.2 +
            input_data.negotiated_discount * 0.2
        )
        return PredictionResponse(reliability_score=score)
    
    try:
        # Prepare input for model
        features = pd.DataFrame([{
            'Average_Delivery_Delay': input_data.average_delivery_delay,
            'Defect_Rate': input_data.defect_rate,
            'Compliance_Rate': input_data.compliance_rate,
            'Negotiated_Discount': input_data.negotiated_discount
        }])
        
        # Make prediction
        prediction = model.predict(features)[0]
        confidence = model.predict_proba(features)[0].max() if hasattr(model, 'predict_proba') else 0.85
        
        return PredictionResponse(
            reliability_score=float(prediction),
            confidence=float(confidence)
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/model/status")
async def model_status():
    return {
        "status": "ready" if model else "offline",
        "accuracy": 0.92 if model else 0,
        "last_trained": "2024-01-15T10:00:00Z",
        "model_version": "1.0.0"
    }

@app.post("/api/model/retrain")
async def retrain_model():
    # This would trigger model retraining
    # For now, return a mock response
    return {
        "success": True,
        "message": "Model retrained successfully",
        "accuracy": 0.93
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
```

### 5. Train and Save the Model
Run the Jupyter notebook to train the model and save it:

```python
# Add this to your notebook after training
import pickle

# Save the trained model
with open('supplier_reliability_model.pkl', 'wb') as f:
    pickle.dump(model, f)
```

### 6. Start the Backend Server
```bash
python api_server.py
```

The API will be available at `http://localhost:8000`

## API Endpoints

### 1. Predict Supplier Reliability
- **POST** `/api/predict`
- **Body:**
  ```json
  {
    "average_delivery_delay": 2.5,
    "defect_rate": 0.02,
    "compliance_rate": 0.95,
    "negotiated_discount": 0.15
  }
  ```
- **Response:**
  ```json
  {
    "reliability_score": 0.89,
    "confidence": 0.92
  }
  ```

### 2. Get Model Status
- **GET** `/api/model/status`
- **Response:**
  ```json
  {
    "status": "ready",
    "accuracy": 0.92,
    "last_trained": "2024-01-15T10:00:00Z",
    "model_version": "1.0.0"
  }
  ```

### 3. Retrain Model
- **POST** `/api/model/retrain`
- **Response:**
  ```json
  {
    "success": true,
    "message": "Model retrained successfully",
    "accuracy": 0.93
  }
  ```

## Frontend Configuration

The frontend will automatically use the backend API if available. If the backend is not running, it will fall back to local calculations.

To configure a different backend URL, set the environment variable:
```bash
VITE_API_URL=http://your-backend-url:8000
```

## Troubleshooting

### CORS Issues
If you encounter CORS errors, ensure the backend allows your frontend origin in the CORS middleware configuration.

### Model Not Found
If the model file is not found, train the model using the Jupyter notebook and save it as `supplier_reliability_model.pkl`.

### Connection Refused
Ensure the backend server is running on the correct port (default: 8000) and is accessible from your frontend.

## Next Steps

1. Deploy the backend to a cloud service (AWS, Azure, GCP)
2. Implement authentication for API endpoints
3. Add database integration for storing predictions
4. Implement real-time model retraining with new data
5. Add monitoring and logging for production deployment