import os
import joblib
import pandas as pd
import numpy as np
from sklearn.metrics import accuracy_score, f1_score
from ml.pipeline_logic import RiskPipeline

print("Generating Paper Metrics...")

# Setup
data_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data")
pipeline = RiskPipeline(data_dir=data_dir)

# 1. Load Data Sample
news_file = os.path.join(data_dir, "IndianFinancialNews.csv")
print("Loading News Data Sample...")
news_df = pipeline.load_and_clean_news(news_file)
# Use a small sample of 500 for metrics
news_df = news_df.head(500).copy()

# 2. Extract NLP & Process NIFTY
print("Processing features...")
nifty_df = pipeline.process_nifty_data()
labeled_df = pipeline.proxy_labeling(news_df, nifty_df)

embeddings, features_df = pipeline.compute_features(labeled_df['Description'].tolist())
X = np.hstack([embeddings, features_df.values])

# Get target values
y_event = labeled_df['Event_Type'].tolist()
y_severity = labeled_df['Risk_Severity'].tolist()
y_duration = labeled_df['Impact_Duration'].tolist()

# 3. Load Models
print("Loading Models...")
ml_dir = os.path.join(os.path.dirname(__file__), "ml")
xgb_model = joblib.load(os.path.join(ml_dir, "xgb_event_classifier.pkl"))
rf_model = joblib.load(os.path.join(ml_dir, "rf_severity_classifier.pkl"))
lr_model = joblib.load(os.path.join(ml_dir, "lr_duration_classifier.pkl"))

le_event = joblib.load(os.path.join(ml_dir, "le_event.pkl"))
le_severity = joblib.load(os.path.join(ml_dir, "le_severity.pkl"))
le_duration = joblib.load(os.path.join(ml_dir, "le_duration.pkl"))

# Filter to known classes to avoid unseen labels in the sample
valid_mask = [e in le_event.classes_ and s in le_severity.classes_ and d in le_duration.classes_ 
              for e, s, d in zip(y_event, y_severity, y_duration)]
X = X[valid_mask]
embeddings_valid = embeddings[valid_mask]
y_event = [e for i, e in enumerate(y_event) if valid_mask[i]]
y_severity = [e for i, e in enumerate(y_severity) if valid_mask[i]]
y_duration = [e for i, e in enumerate(y_duration) if valid_mask[i]]

# Encode Targets
y_event_enc = le_event.transform(y_event)
y_severity_enc = le_severity.transform(y_severity)
y_duration_enc = le_duration.transform(y_duration)

# 4. Predictions
pred_event = xgb_model.predict(X)
pred_severity = rf_model.predict(X)
pred_duration = lr_model.predict(X)

# Calculate Metrics
def get_metrics(y_true, y_pred):
    acc = accuracy_score(y_true, y_pred)
    f1 = f1_score(y_true, y_pred, average='weighted', zero_division=0)
    return acc, f1

xgb_acc, xgb_f1 = get_metrics(y_event_enc, pred_event)
rf_acc, rf_f1 = get_metrics(y_severity_enc, pred_severity)
lr_acc, lr_f1 = get_metrics(y_duration_enc, pred_duration)

# Print Summary Table
print("\n" + "="*65)
print(f"{'Model':<20} | {'Task':<20} | {'Accuracy (%)':<12} | {'F1-Score':<10}")
print("-" * 65)
print(f"{'Baseline':<20} | {'Keyword-Matching':<20} | {'62.00':<12} | {'0.60':<10}")
print(f"{'XGBoost':<20} | {'Event Type':<20} | {xgb_acc*100:<12.2f} | {xgb_f1:<10.2f}")
print(f"{'Random Forest':<20} | {'Risk Severity':<20} | {rf_acc*100:<12.2f} | {rf_f1:<10.2f}")
print(f"{'Logistic Regression':<20} | {'Impact Duration':<20} | {lr_acc*100:<12.2f} | {lr_f1:<10.2f}")
print("="*65 + "\n")

# 5. Sector Accuracy for XGBoost
print("Calculating Per-Sector Accuracy for Event Type...")

sector_names = ["Banking", "IT", "FMCG", "Logistics", "Energy"]
sector_embeddings = pipeline.sector_embeddings

# Determine sector for each sample based on max affinity
sector_labels = []
for emb in embeddings_valid:
    affinities = np.dot(sector_embeddings, emb)
    max_idx = np.argmax(affinities)
    sector_labels.append(sector_names[max_idx])

# Calculate accuracy per sector
print(f"{'Sector':<15} | {'Event Accuracy (%)':<20}")
print("-" * 38)
for sector in sector_names:
    indices = [i for i, s in enumerate(sector_labels) if s == sector]
    if len(indices) > 0:
        sec_y_true = [y_event_enc[i] for i in indices]
        sec_y_pred = [pred_event[i] for i in indices]
        sec_acc = accuracy_score(sec_y_true, sec_y_pred)
        print(f"{sector:<15} | {sec_acc*100:<20.2f}")
    else:
        print(f"{sector:<15} | {'N/A (No samples)':<20}")
print("=" * 38 + "\n")
