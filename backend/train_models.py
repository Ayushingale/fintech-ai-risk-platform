import os
import joblib
import pandas as pd
import numpy as np
from xgboost import XGBClassifier
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import LabelEncoder
from ml.pipeline_logic import RiskPipeline

print("Initializing Financial Risk Models via 7-Layer Pipeline...\n")

data_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data")
pipeline = RiskPipeline(data_dir=data_dir)

# 1. Load Data
news_file = os.path.join(data_dir, "IndianFinancialNews.csv")
print("Loading News Data...")
news_df = pipeline.load_and_clean_news(news_file)
# Given computation scale, limit samples to 500 for demonstration training
news_df = news_df.head(500).copy()

# 2. Extract NER
print("Extracting NLP Tuples via spaCy...")
nlp_tuples = pipeline.extract_ner(news_df['Description'].tolist())
news_df['NLP_Tuples'] = [str(t) for t in nlp_tuples]

# 3. Process NIFTY data for Proxy Labeling
print("Processing NIFTY 50 and executing Proxy Labeling...")
nifty_df = pipeline.process_nifty_data()
labeled_df = pipeline.proxy_labeling(news_df, nifty_df)

# Read PhraseBank sentences for sentiment baseline augment
phrase_file = os.path.join(data_dir, "FinancialPhraseBank-v1.0", "Sentences_AllAgree.txt")
try:
    with open(phrase_file, 'r', encoding='latin-1') as f:
        # e.g., Text sentence@sentiment
        phrases = [line.strip().split('@') for line in f if '@' in line]
    phrase_df = pd.DataFrame(phrases, columns=['text', 'sentiment'])
    print(f"Loaded {len(phrase_df)} PhraseBank records for sentiment grounding.")
except Exception as e:
    print("Could not load PhraseBank:", e)

# 4. Feature Engineering
print("Computing 5-Dimensional Feature Vectors via SentenceBERT...")
embeddings, features_df = pipeline.compute_features(labeled_df['Description'].tolist())
X = np.hstack([embeddings, features_df.values])

# 5. Model Training preparations
y_event = labeled_df['Event_Type'].tolist()
y_severity = labeled_df['Risk_Severity'].tolist()
y_duration = labeled_df['Impact_Duration'].tolist()

# Augmented dummy inputs for 'Corporate Fraud' and 'Market Crash' exactly as requested
aug_emb = pipeline.encoder.encode(["Multi-million corporate fraud exposed", "Stock market crashes steeply amid global panic"])
aug_feat = pd.DataFrame([
    [0.9, 0.4, 0.95, 0.1, 1.0],
    [0.99, 0.8, 0.95, 0.1, 1.0]
])
X_aug = np.hstack([aug_emb, aug_feat.values])

# Append augmentations to features and labels
X = np.vstack([X, X_aug])
y_event.extend(["fraud", "market_crash"])
y_severity.extend(["high", "high"])
y_duration.extend(["long_term", "long_term"])

# Safely Encode targets since all classes are now guaranteed to be present
le_event = LabelEncoder()
le_severity = LabelEncoder()
le_duration = LabelEncoder()

y_event_enc = le_event.fit_transform(y_event)
y_severity_enc = le_severity.fit_transform(y_severity)
y_duration_enc = le_duration.fit_transform(y_duration)

# --- Model 1: XGBoost (Event Classification) ---
print("Training Model 1: XGBoost (Event Type)...")
xgb_model = XGBClassifier(use_label_encoder=False, eval_metric='mlogloss')
xgb_model.fit(X, y_event_enc)

# --- Model 2: Random Forest (Risk Severity) ---
print("Training Model 2: Random Forest (Risk Severity, 200 estimators)...")
rf_model = RandomForestClassifier(n_estimators=200, random_state=42)
rf_model.fit(X, y_severity_enc)

# --- Model 3: Logistic Regression (Impact Duration) ---
print("Training Model 3: Multinomial Logistic Regression (Impact Duration)...")
lr_model = LogisticRegression(max_iter=1000)
lr_model.fit(X, y_duration_enc)

# Save models
os.makedirs("ml", exist_ok=True)
joblib.dump(xgb_model, "ml/xgb_event_classifier.pkl")
joblib.dump(rf_model, "ml/rf_severity_classifier.pkl")
joblib.dump(lr_model, "ml/lr_duration_classifier.pkl")

# Save Encoders
joblib.dump(le_event, "ml/le_event.pkl")
joblib.dump(le_severity, "ml/le_severity.pkl")
joblib.dump(le_duration, "ml/le_duration.pkl")

print("\nPipeline Complete. Models saved locally in /ml/")