# Financial Risk Intelligence Platform 🚀

A full-stack, state-of-the-art **Fintech AI platform** that monitors, classifies, and evaluates systemic financial risks from news headlines and regulatory policies. The project utilizes a advanced **7-Layer Natural Language Processing & Machine Learning Pipeline** to ingest datasets, perform named-entity extraction, automatically label events, engineer deep features, and predict risk profiles with explainable AI (XAI) using SHAP.

---

## 📖 Table of Contents
1. [🛠️ Teammates Setup & Run Guide](#️-teammates-setup--run-guide)
   - [Prerequisites](#prerequisites)
   - [Backend Setup (FastAPI)](#backend-setup-fastapi)
   - [Frontend Setup (React + Vite)](#frontend-setup-react--vite)
   - [How to Test the System](#how-to-test-the-system)
2. [🎓 Viva Exam Study Guide & Project Overview](#-viva-exam-study-guide--project-overview)
   - [1. Core Project Architecture](#1-core-project-architecture)
   - [2. The 7-Layer ML & NLP Pipeline](#2-the-7-layer-ml--nlp-pipeline)
   - [3. The Three Machine Learning Models](#3-the-three-machine-learning-models)
   - [4. Explainable AI (SHAP) & Sector Knowledge Base](#4-explainable-ai-shap--sector-knowledge-base)
   - [5. Database Schema & Data Ingestion](#5-database-schema--data-ingestion)
3. [🎯 High-Frequency Viva Questions & Answers](#-high-frequency-viva-questions--answers)

---

## 🛠️ Teammates Setup & Run Guide

Follow these steps to set up and run the project locally on your system.

### Prerequisites
- **Python**: Version 3.8 to 3.11 (Python 3.10 is recommended)
- **Node.js**: Version 18 or above
- **Package Managers**: `pip` (Python) and `npm` (Node)

---

### Backend Setup (FastAPI)

1. **Navigate to the Backend Directory**:
   ```bash
   cd backend
   ```

2. **Create a Virtual Environment**:
   ```bash
   python -m venv venv
   ```

3. **Activate the Virtual Environment**:
   * **Windows (PowerShell)**:
     ```powershell
     .\venv\Scripts\Activate.ps1
     ```
   * **Windows (Command Prompt)**:
     ```cmd
     .\venv\Scripts\activate.bat
     ```
   * **macOS / Linux**:
     ```bash
     source venv/bin/activate
     ```

4. **Install Python Dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

5. **Download the spaCy English NLP Model**:
   ```bash
   python -m spacy download en_core_web_sm
   ```

6. **Set up your Local Environment Variables**:
   * Copy the example environment file:
     ```bash
     cp .env.example .env
     ```
   * Open the new `.env` file and verify the settings.
   * *Note*: If you don't have a Marketaux API Key, leave the `MARKETAUX_API_KEY` empty. The system will automatically fall back to **100% unique, dynamically generated mock financial news** so you can develop and demonstrate the application seamlessly offline!

7. **Verify / Re-train ML Models (Optional)**:
   The pre-trained models are already saved in `backend/ml/`. However, if you want to rebuild or re-train them from scratch using your local datasets:
   ```bash
   python train_models.py
   ```

8. **Start the FastAPI Server**:
   ```bash
   uvicorn main:app --reload --port 8000
   ```
   The backend API will now be running at **`http://localhost:8000`**. You can view the interactive Swagger API documentation at **`http://localhost:8000/docs`**.

---

### Frontend Setup (React + Vite)

1. **Navigate to the Frontend Directory**:
   Open a new terminal session and run:
   ```bash
   cd frontend
   ```

2. **Install Node Packages**:
   ```bash
   npm install
   ```

3. **Start the Development Server**:
   ```bash
   npm run dev
   ```
   The React frontend will start up instantly using Vite and will be accessible at **`http://localhost:5173`**.

---

### How to Test the System

1. **Register or Login**:
   Open the website, go to `/register` or click register on the prompt. Enter a dummy name, email, password, and company.
2. **Dashboard**:
   Watch real-time generated or fetched financial news flow in. The dashboard tracks critical, high, medium, and low-risk events, charting their trend over time.
3. **Event Deep Analysis Modal**:
   Click on any card in the news feed. It triggers a deep analysis endpoint (`/api/events/analyze/{id}`) that runs the NLP engine, extracts the actors involved, shows the model confidence, and renders local **SHAP Waterfall explanations** alongside sector-specific pain points!
4. **Policy Maker Sandbox**:
   Navigate to the **Policy Sandbox** tab. Write or paste a custom financial policy or news headline (e.g. *"RBI slashes repo rate by 50 bps to boost industrial credit lending flows"*), click **Evaluate**, and watch the ML model classify the event, rate its severity, and display SHAP explainability live!

---

## 🎓 Viva Exam Study Guide & Project Overview

This section explains the core logic and technical pipelines of the project to help you study and succeed in your viva.

### 1. Core Project Architecture

The system is designed around a **Modular Decoupled Full-Stack Architecture**:
- **Ingestion/Cron Engine**: Runs on a background scheduler (`APScheduler`) in FastAPI to query the `Marketaux API` or generate mock inputs every 60 seconds, streaming them into the ML inference engine.
- **Inference Engine**: Employs a pre-loaded, memory-cached pipeline. Sentence-BERT and classification models are loaded once into GPU/RAM when the server starts up (via a global singleton `prediction_service` and `explainer_cache`) to guarantee sub-100ms API response times.
- **Database Layer**: Uses **SQLAlchemy ORM** mapped to a local, lightweight **SQLite database** (`finance.db`) representing relational structures for Users, NewsEvents, and UserPreferences.
- **Frontend Layer**: Crafted with **React 19**, **MUI v7 (Material UI)** for a premium dark mode dashboard, and **Chart.js** for interactive risk distributions and event timelines.

```mermaid
graph TD
    A[Financial News API / Mock Generator] -->|Raw Text| B[FastAPI Background Scheduler]
    B -->|Ingest & Clean| C[7-Layer ML/NLP Pipeline]
    C -->|Extract NER & Lemmas| D[spaCy English NLP Engine]
    C -->|Vectorize Text| E[Sentence-BERT Encoder]
    C -->|Classify & Evaluate| F[XGBoost / Random Forest / LogReg]
    F -->|Inference Output| G[SQLite Database]
    G -->|JSON API Endpoints| H[React Frontend - MUI v7]
    H -->|Policy Text Input| I[Policy Maker Sandbox]
    I -->|Post Policy Request| C
```

---

### 2. The 7-Layer ML & NLP Pipeline

The core machine learning workflow follows a rigid **7-Layer Pipeline**:

*   **Layer 1: Data Ingestion**
    Loads raw headlines and historical stock indexes. Ingests `IndianFinancialNews.csv` for base text, and 9 different historical `NIFTY 50` CSVs representing different time domains.
*   **Layer 2: Normalization (NLP Pre-processing)**
    Standardizes dates into `YYYY-MM-DD` format. Uses **spaCy**'s parser to extract **Actors** (Named Entities: `ORG`, `PERSON`, `GPE`) and **Actions** (Lemmatized Verbs: e.g., "slashing" $\rightarrow$ "slash").
*   **Layer 3: Proxy Labeling (NIFTY 50 Volatility)**
    Since financial news datasets lack labels for risk severity and impact duration, a **Rule-based Proxy Labeler** calculates the 5-day rolling volatility (standard deviation of daily percentage price changes) of the `NIFTY 50` index.
    $$\text{Volatility}_t = \text{std}(\text{Pct\_Change}_{t-4 \dots t})$$
    $$\text{Threshold} = 1.5 \times \text{Global\_Volatility\_Standard\_Deviation}$$
    If the volatility on the news date exceeds this threshold, the event is labeled as **High Risk** and **Long Term**. Otherwise, it is labeled as **Medium/Low Risk** and **Short/Medium Term**.
*   **Layer 4: Feature Engineering (389-D Vector)**
    Text is converted into a structured 389-dimensional numerical array combining:
    1.  **384-Dimensional Dense Vector**: Generated by **Sentence-BERT** (`all-MiniLM-L6-v2`) representing deep contextual semantic embeddings of the news text.
    2.  **5-Dimensional Engineered Features**:
        - *Severity Index*: Quantifies relative text sentiment weight (mocked/scaled $0.1 - 0.9$).
        - *Sector Sensitivity*: Calculated by taking the dot product (cosine similarity) between the sentence embedding and five target sectors (`Banking`, `IT`, `FMCG`, `Logistics`, `Energy`).
        - *Source Credibility*: Fixed weight based on publisher authority.
        - *Frequency Coefficient*: Multi-day event recurrence indicator.
        - *Temporal Proximity*: Evaluates how recent the event occurred.
*   **Layer 5: Model Training & Tuning**
    Runs offline in `train_models.py` to fit three distinct classifiers on the engineered dataset. Uses class-augmentation on rare classes (like *corporate fraud* and *market crash*) to balance model performance.
*   **Layer 6: Policy Maker Sandbox**
    Exposes an online HTTP POST route `/api/events/sandbox`. A user drafts a custom headline, and the engine routes it through Layer 2 (spaCy), Layer 4 (Sentence-BERT embedding + 5-D features), and Layer 5 (Trained classifiers) to return live risk parameters in milliseconds.
*   **Layer 7: SHAP Explainability & Sector Matrix**
    Applies **SHAP TreeExplainers** to extract the exact feature weights contributing to the severity classification. The predicted Event Type is then mapped to a deep `SECTOR_IMPACT_MATRIX` containing sector pain points, affected stocks (e.g. HDFC Bank, TCS, Reliance), and qualitative risk narratives.

---

### 3. The Three Machine Learning Models

Rather than using a single model for everything, we split the decision space into **three specialized classifiers** working in parallel:

| Model | Target Metric | Algorithm Used | Output Classes | Key Configuration |
| :--- | :--- | :--- | :--- | :--- |
| **Model 1** | **Event Type ($\tau$)** | **XGBoost Classifier** | 8 Classes (monetary_policy, fraud, merger, legal, earnings, regulatory, bankruptcy, market_crash) | `eval_metric='mlogloss'`, multi-class tree boosting |
| **Model 2** | **Risk Severity ($\rho$)** | **Random Forest Classifier** | 3 Classes (high, medium, low) | `n_estimators=200`, `random_state=42`, Gini impurity splitting |
| **Model 3** | **Impact Duration ($\delta$)**| **Logistic Regression** | 3 Classes (long_term, medium_term, short_term) | `max_iter=1000`, L2-regularized multinomial solver |

---

### 4. Explainable AI (SHAP) & Sector Knowledge Base

- **Why SHAP?** In clinical and fintech fields, black-box models are unacceptable. **SHAP (SHapley Additive exPlanations)** uses game theory to calculate the marginal contribution of each input feature to the final prediction.
- **In our App**: Since deep embeddings (384 dimensions) are difficult for humans to comprehend, SHAP is computed over the consolidated 389-dimensional array. We extract the top-performing engineered features (such as *Sector Sensitivity* or *Severity Index*) and present them as interactive horizontal bar charts.
- **Sector Knowledge Base**: Maps events to the actual stock market. It holds pre-mapped definitions for the five crucial sectors of the Indian Economy. For example, a **Regulatory** event is mapped to *Banking* (pain points: Capital adequacy requirements, lending norm tightening; stocks: SBI, HDFC, ICICI) and *Energy* (pain points: Emission standards, tariff structures).

---

### 5. Database Schema & Data Ingestion

The platform utilizes a structured relational database schema:
1.  **User (`users` table)**: Stores registered profiles, containing hashed passwords (SHA-256) for security, registration timestamps, and linked preferences.
2.  **UserPreference (`user_preferences` table)**: Remembers user-selected risk thresholds, dark mode switches, and JSON-encoded lists of tracked companies.
3.  **NewsEvent (`news_events` table)**: Caches processed articles. Crucially, it stores a `content_hash` derived from `title + url + date` to act as a **unique constraint** preventing any duplicate articles from cluttering the system.

---

## 🎯 High-Frequency Viva Questions & Answers

Be prepared to answer these exact questions in your oral viva:

### Q1: What is the main objective of this project?
> **Answer**: The objective is to build a full-stack automated financial risk intelligence platform. It ingests unstructured financial news and policy updates in real time, uses an NLP and ML pipeline to parse actors/actions and classify their risk profile (event type, severity, and duration), and uses SHAP (Explainable AI) to show human analysts why a specific risk rating was generated.

### Q2: Why did you use three separate models instead of a single deep neural network?
> **Answer**: Financial risk is multi-dimensional. A single model trying to predict all parameters simultaneously suffers from gradient conflicts and low accuracy due to joint optimization limits. By training three specialized, lightweight models (XGBoost for Event Type, Random Forest for Severity, and Logistic Regression for Duration), we achieve high classification accuracy, lower inference latencies, and can utilize SHAP TreeExplainers effectively.

### Q3: Explain what "Proxy Labeling" is and why it was necessary here.
> **Answer**: Public datasets like *Indian Financial News* are highly unstructured and completely **unlabeled** (lacking categories like risk severity or duration). Rather than paying expensive human annotators, we implemented **Proxy Labeling**. We correlated the date of each news event with the corresponding historical `NIFTY 50` stock market index. If the index's 5-day rolling volatility exceeded 1.5 times the global standard deviation, the market was in a state of high stress, so we proxy-labeled news headlines from that date as "High Risk" / "Long Term".

### Q4: What is spaCy used for in this pipeline?
> **Answer**: spaCy is our Natural Language Processing engine. We use it for two core tasks:
> 1. **Named Entity Recognition (NER)**: Extracting "Actors" by identifying nouns categorized as `ORG` (organizations), `PERSON` (individuals), and `GPE` (geopolitical entities/locations).
> 2. **Lemmatization**: Extracting "Actions" by converting active verbs in text into their root base form (e.g., "slashing", "slashed" $\rightarrow$ "slash"), which acts as standard inputs for compliance audits.

### Q5: What is Sentence-BERT and how does it differ from traditional TF-IDF?
> **Answer**: TF-IDF (Term Frequency-Inverse Document Frequency) is a bag-of-words model that only counts word frequencies, completely ignoring sentence structure, word order, and context. **Sentence-BERT (SBERT)** is a modified pre-trained transformer model (`all-MiniLM-L6-v2`) that generates a dense 384-dimensional vector embedding representing the *semantic context* of the entire sentence. It groups sentences with similar meanings (e.g., "slashes interest rates" and "cuts borrowing costs") close together in vector space, even if they share zero overlapping words.

### Q6: How does SHAP work in your project, and why is it important?
> **Answer**: SHAP is a game-theoretic approach that explains the outputs of machine learning models. It calculates Shapley values, which measure how much each input feature pushes the model's prediction away from the baseline average prediction. In our project, it determines which features (like *Sector Sensitivity* or *Severity Index*) were most influential in classifying an event as "High Risk". This is crucial for fintech/compliance systems where developers and analysts must audit and trust AI decisions.

### Q7: How does your backend handle duplicate news articles?
> **Answer**: Duplicate news is a major issue in streaming feeds. We solve this at three layers:
> 1. **URL check**: Querying the database to see if the URL already exists.
> 2. **Title + Date check**: Checking if an article with the exact same title exists on that calendar date.
> 3. **Content Hash**: Creating a SHA-256 hash representing `title + url + date + timestamp` as a unique primary key constraint in SQLite.
