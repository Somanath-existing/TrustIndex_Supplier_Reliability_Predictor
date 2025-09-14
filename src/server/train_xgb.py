"""
Train XGBoost model for supplier reliability prediction
Based on the Cognizant.ipynb notebook implementation
"""

import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_squared_error, r2_score, classification_report, accuracy_score
from xgboost import XGBRegressor
import joblib
import warnings
warnings.filterwarnings('ignore')

def load_and_prepare_data(filepath=r'D:\Cognizant\rawmaterial-connect\supplier_reliability_features-4.csv'):
    """Load and prepare the dataset for training"""
    df = pd.read_csv(filepath)
    
    # Use ONLY score features (as per notebook)
    feature_cols = ["delay_score", "quality_score", "responsiveness_score", "profit_score"]
    print("✅ Using SCORE-based features only")
    
    X = df[feature_cols]
    y = df["reliability_score"]
    
    return X, y, feature_cols, df

def train_xgb_model(X, y):
    """Train XGBoost model"""
    # Train-test split
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42
    )
    
    # Train XGBoost model with parameters from notebook
    xgb_model = XGBRegressor(
        n_estimators=200,
        learning_rate=0.1,
        max_depth=5,
        random_state=42
    )
    
    print("Training XGBoost model...")
    xgb_model.fit(X_train, y_train)
    
    # Make predictions
    y_pred_train = xgb_model.predict(X_train)
    y_pred_test = xgb_model.predict(X_test)
    
    # Calculate metrics
    train_rmse = np.sqrt(mean_squared_error(y_train, y_pred_train))
    test_rmse = np.sqrt(mean_squared_error(y_test, y_pred_test))
    train_r2 = r2_score(y_train, y_pred_train)
    test_r2 = r2_score(y_test, y_pred_test)
    
    print(f"\n📊 Model Performance:")
    print(f"Training - RMSE: {train_rmse:.4f}, R²: {train_r2:.4f}")
    print(f"Testing  - RMSE: {test_rmse:.4f}, R²: {test_r2:.4f}")
    
    return xgb_model, {
        'train_rmse': train_rmse,
        'test_rmse': test_rmse,
        'train_r2': train_r2,
        'test_r2': test_r2
    }

def categorize_score(score):
    """Categorize reliability score"""
    if score >= 0.7:
        return "Reliable"
    elif score >= 0.4:
        return "Medium"
    else:
        return "Risky"

def evaluate_categorization(y_true, y_pred):
    """Evaluate categorization performance"""
    true_categories = [categorize_score(score) for score in y_true]
    pred_categories = [categorize_score(score) for score in y_pred]
    
    print("\n📊 Categorization Report:")
    print(classification_report(true_categories, pred_categories))
    
    accuracy = accuracy_score(true_categories, pred_categories)
    print(f"✅ Categorization Accuracy: {accuracy:.4f}")
    
    return accuracy

def save_model(model, metrics):
    """Save the trained model"""
    # Save model
    joblib.dump(model, 'supplier_reliability_model_xgb.pkl')
    print("\n💾 Model saved as 'supplier_reliability_model_xgb.pkl'")
    
    # Save metrics
    import json
    with open('xgb_model_metrics.json', 'w') as f:
        json.dump(metrics, f, indent=2)
    print("📊 Metrics saved as 'xgb_model_metrics.json'")

def test_dynamic_scoring(df, xgb_model, feature_cols):
    """Test dynamic weighted scoring vs ML predictions"""
    # Example user weights
    user_weights = {
        "delay_score": 0.4,
        "quality_score": 0.3,
        "responsiveness_score": 0.2,
        "profit_score": 0.1
    }
    
    # Filter example: Aluva Components
    filtered = df[(df["Region"] == "Aluva") & (df["Item_Category"] == "Components")]
    
    if not filtered.empty:
        print(f"\n🔍 Testing on {len(filtered)} suppliers from Aluva - Components")
        
        # ML predictions
        ml_preds = xgb_model.predict(filtered[feature_cols])
        
        # User-weighted predictions
        total_weight = sum(user_weights.values())
        norm_weights = {k: v/total_weight for k, v in user_weights.items()}
        user_preds = filtered[feature_cols].apply(
            lambda row: sum(row[k] * norm_weights[k] for k in feature_cols), 
            axis=1
        ).values
        
        # Compare with actual
        actual = filtered["reliability_score"].values
        
        ml_rmse = np.sqrt(mean_squared_error(actual, ml_preds))
        user_rmse = np.sqrt(mean_squared_error(actual, user_preds))
        
        print(f"ML Model     → RMSE: {ml_rmse:.4f}")
        print(f"User-Weighted→ RMSE: {user_rmse:.4f}")

def main():
    """Main training pipeline"""
    print("=" * 60)
    print("XGBoost Supplier Reliability Model Training")
    print("=" * 60)
    
    # Load data
    print("\nLoading dataset...")
    X, y, feature_cols, df = load_and_prepare_data()
    print(f"Dataset: {X.shape[0]} suppliers, {X.shape[1]} features")
    
    # Train model
    print("\nTraining XGBoost model...")
    xgb_model, metrics = train_xgb_model(X, y)
    
    # Evaluate categorization
    y_pred = xgb_model.predict(X)
    accuracy = evaluate_categorization(y, y_pred)
    metrics['categorization_accuracy'] = accuracy
    
    # Test dynamic scoring
    test_dynamic_scoring(df, xgb_model, feature_cols)
    
    # Save model
    save_model(xgb_model, metrics)
    
    print("\n✅ Training complete!")
    print("=" * 60)

if __name__ == "__main__":
    main()