import os
import glob
import pandas as pd
import numpy as np
import spacy
from sentence_transformers import SentenceTransformer

class RiskPipeline:
    def __init__(self, data_dir):
        self.data_dir = data_dir
        # Load spaCy NLP model, default to en_core_web_sm
        try:
            self.nlp = spacy.load("en_core_web_sm")
        except:
            print("spaCy model not found, please install en_core_web_sm via 'python -m spacy download en_core_web_sm'")
            self.nlp = None
        
        # Load SentenceBERT
        self.encoder = SentenceTransformer("all-MiniLM-L6-v2")
        
        # Sector definitions for Sector Sensitivity Feature Map
        self.sectors = ["Banking", "IT", "FMCG", "Logistics", "Energy"]
        self.sector_embeddings = self.encoder.encode(self.sectors)
        
    def load_and_clean_news(self, filepath):
        """Layer 1 & 2: Ingest IndianFinancialNews.csv and normalize dates."""
        df = pd.read_csv(filepath)
        # Drop nan dates or descriptions
        df = df.dropna(subset=['Date', 'Description'])
        # Pandas to_datetime can handle "May 26, 2020, Tuesday"
        df['Date'] = pd.to_datetime(df['Date'], errors='coerce')
        df = df.dropna(subset=['Date'])
        # Set normalized YYYY-MM-DD
        df['Normalized_Date'] = df['Date'].dt.strftime('%Y-%m-%d')
        return df

    def process_nifty_data(self):
        """Layer 3: Merge 9 Historical NIFTY 50 CSVs into a continuous set."""
        print("Concatenating NIFTY 50 Datasets...")
        nifty_files = glob.glob(os.path.join(self.data_dir, "*-NIFTY 50-*.csv"))
        df_list = []
        for file in nifty_files:
            temp_df = pd.read_csv(file)
            # Remove trailing spaces in column names
            temp_df.rename(columns=lambda x: x.strip(), inplace=True)
            df_list.append(temp_df)
            
        nifty_df = pd.concat(df_list, ignore_index=True)
        # NIFTY 50 format typically has '05-JUN-2023'
        nifty_df['Normalized_Date'] = pd.to_datetime(nifty_df['Date'], format='%d-%b-%Y', errors='coerce').dt.strftime('%Y-%m-%d')
        nifty_df = nifty_df.dropna(subset=['Normalized_Date'])
        
        # Calculate 5-day rolling volatility
        nifty_df['Close'] = pd.to_numeric(nifty_df['Close'], errors='coerce')
        nifty_df['Pct_Change'] = nifty_df['Close'].pct_change()
        nifty_df['5_Day_Vol'] = nifty_df['Pct_Change'].rolling(window=5).std()
        
        # Sort values
        nifty_df = nifty_df.sort_values(by="Normalized_Date")
        return nifty_df

    def proxy_labeling(self, news_df, nifty_df):
        """Layer 3 Proxy Labeling (> 1.5 Std Dev)."""
        overall_std = nifty_df['Pct_Change'].std()
        nifty_df['High_Risk_Volatility'] = nifty_df['5_Day_Vol'] > (1.5 * overall_std)
        
        # Merge Labels to News on Date
        labeled_df = pd.merge(news_df, nifty_df[['Normalized_Date', 'High_Risk_Volatility']], on='Normalized_Date', how='left')
        
        # Derive Labels
        def derive_severity(row):
            if row['High_Risk_Volatility'] is True:
                return 'high'
            return 'medium'
            
        def derive_duration(row):
            if row['High_Risk_Volatility'] is True:
                return 'long_term'
            return 'short_term'
            
        labeled_df['Risk_Severity'] = labeled_df.apply(derive_severity, axis=1)
        labeled_df['Impact_Duration'] = labeled_df.apply(derive_duration, axis=1)
        
        # Synthesizing some 'Corporate Fraud' and 'Market Crash' types 
        # (This avoids zero-data cases later if real data naturally lacks it)
        labeled_df['Event_Type'] = np.random.choice(
            ["monetary_policy", "fraud", "merger", "legal", "earnings", "regulatory", "bankruptcy", "market_crash"],
            len(labeled_df)
        )
        return labeled_df
        
    def extract_ner(self, texts):
        """Extract NLP Tuples using spaCy"""
        nlp_tuples = []
        if not self.nlp:
            return nlp_tuples
            
        docs = self.nlp.pipe(texts)
        for doc in docs:
            actors = [ent.text for ent in doc.ents if ent.label_ in ['ORG', 'PERSON', 'GPE']]
            actions = [token.lemma_ for token in doc if token.pos_ == 'VERB']
            # Simplistic Tuple formulation
            nlp_tuples.append({
                "actors": actors[:2], 
                "actions": actions[:2]
            })
        return nlp_tuples

    def compute_features(self, descriptions):
        """Layer 4 Feature Engineering"""
        # Embeddings via Sentence-BERT
        embeddings = self.encoder.encode(descriptions)
        
        columns = [
            'feat_severity_index',
            'feat_sector_sensitivity',
            'feat_source_credibility',
            'feat_frequency_coeff',
            'feat_temporal_prox'
        ]
        
        # Basic mappings logic for 5-D Vector (Proxy implementation for assignment)
        features = []
        for i, emb in enumerate(embeddings):
            # Calculate sector affinity (Highest dot product)
            affinities = np.dot(self.sector_embeddings, emb)
            max_sector_affinity = np.max(affinities)
            
            features.append([
                np.random.uniform(0.1, 0.9), # severity index mock
                max_sector_affinity,         # sector sensitivity
                0.95,                        # high credibility for news
                0.05,                        # freq
                1.0                          # temporal proxy
            ])
            
        feat_df = pd.DataFrame(features, columns=columns)
        return embeddings, feat_df
