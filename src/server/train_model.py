"""
Train the supplier reliability prediction model
Run this script after updating the dataset to retrain the model
"""

import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestRegressor
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import mean_absolute_error, r2_score
import joblib
import os

def load_and_prepare_data(filepath=r'D:\Cognizant\rawmaterial-connect\supplier_reliability_features-4.csv'):
    """Load and prepare the dataset for training"""
    # Load the dataset
    df = pd.read_csv(filepath)
    
    # Feature columns based on the new scoring system
    feature_columns = [
        'avg_delivery_delay', 'on_time_rate', 'avg_defective_rate',
        'avg_defective_units', 'avg_response_time', 'avg_profit_margin',
        'total_orders'
    ]
    
    # Score columns that we want to predict
    target_columns = [
        'delay_score', 'quality_score', 'responsiveness_score', 
        'profit_score', 'reliability_score'
    ]
    
    # Prepare features and targets
    X = df[feature_columns]
    y = df[target_columns]
    
    return X, y, feature_columns, target_columns

def train_model(X, y):
    """Train the Random Forest model"""
    # Split the data
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42
    )
    
    # Scale the features
    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)
    
    # Train separate models for each score
    models = {}
    metrics = {}
    
    for col in y.columns:
        print(f"Training model for {col}...")
        model = RandomForestRegressor(
            n_estimators=100,
            max_depth=10,
            random_state=42,
            n_jobs=-1
        )
        model.fit(X_train_scaled, y_train[col])
        
        # Evaluate
        y_pred = model.predict(X_test_scaled)
        mae = mean_absolute_error(y_test[col], y_pred)
        r2 = r2_score(y_test[col], y_pred)
        
        models[col] = model
        metrics[col] = {'mae': mae, 'r2': r2}
        print(f"  MAE: {mae:.4f}, R2: {r2:.4f}")
    
    return models, scaler, metrics

def save_models(models, scaler, metrics):
    """Save the trained models and scaler"""
    # Save the main reliability score model
    if 'reliability_score' in models:
        joblib.dump(models['reliability_score'], 'supplier_reliability_model.pkl')
        print("Main model saved as supplier_reliability_model.pkl")
    
    # Save all models in a dictionary
    joblib.dump(models, 'all_score_models.pkl')
    print("All models saved as all_score_models.pkl")
    
    # Save the scaler
    joblib.dump(scaler, 'scaler.pkl')
    print("Scaler saved as scaler.pkl")
    
    # Save metrics for reference
    import json
    with open('model_metrics.json', 'w') as f:
        json.dump(metrics, f, indent=2)
    print("Metrics saved as model_metrics.json")

def main():
    """Main training pipeline"""
    print("Loading dataset...")
    X, y, feature_cols, target_cols = load_and_prepare_data()
    print(f"Dataset loaded: {X.shape[0]} samples, {X.shape[1]} features")
    
    print("\nTraining models...")
    models, scaler, metrics = train_model(X, y)
    
    print("\nSaving models...")
    save_models(models, scaler, metrics)
    
    print("\nTraining complete!")
    print("\nModel Performance Summary:")
    for col, metric in metrics.items():
        print(f"  {col}: MAE={metric['mae']:.4f}, R2={metric['r2']:.4f}")

if __name__ == "__main__":
    main()