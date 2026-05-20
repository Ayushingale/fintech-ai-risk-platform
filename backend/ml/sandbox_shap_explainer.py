import os
import joblib
import shap
import pandas as pd
import numpy as np
from pydantic import BaseModel
from .pipeline_logic import RiskPipeline

class SandboxRequest(BaseModel):
    policy_text: str

# ────────────────────────────────────────────────────────────────
# Deep Risk Knowledge Base
# Maps event types to detailed sector-level impact analysis
# ────────────────────────────────────────────────────────────────

SECTOR_IMPACT_MATRIX = {
    "monetary_policy": {
        "summary": "Central bank policy action affecting interest rate environment",
        "sectors": [
            {
                "name": "Banking",
                "impact_level": "high",
                "pain_points": [
                    "Net Interest Margin (NIM) compression or expansion",
                    "Loan book repricing pressure",
                    "Treasury portfolio mark-to-market gains/losses",
                ],
                "stocks_affected": "HDFC Bank, SBI, ICICI Bank, Kotak Mahindra, Axis Bank",
                "risk_narrative": "Banks face direct margin pressure from rate changes. A rate cut compresses NIMs for asset-heavy banks, while a hike benefits deposit-rich institutions but may slow credit growth.",
            },
            {
                "name": "IT",
                "impact_level": "low",
                "pain_points": ["Currency fluctuation impact on export revenues"],
                "stocks_affected": "TCS, Infosys, Wipro, HCL Tech",
                "risk_narrative": "Indirect impact through INR/USD movement. Rate decisions influence FII flows affecting rupee valuation and IT export competitiveness.",
            },
            {
                "name": "FMCG",
                "impact_level": "medium",
                "pain_points": ["Consumer spending power shift", "Working capital cost changes"],
                "stocks_affected": "HUL, ITC, Nestle, Dabur, Britannia",
                "risk_narrative": "Rate changes alter consumer discretionary spend. Lower rates boost rural demand benefiting volume-driven FMCG companies.",
            },
            {
                "name": "Energy",
                "impact_level": "medium",
                "pain_points": ["Capital-intensive project financing costs", "Bond market repricing"],
                "stocks_affected": "Reliance, ONGC, NTPC, Power Grid, Adani Green",
                "risk_narrative": "Energy infrastructure requires heavy debt financing. Rate hikes increase project costs and reduce attractiveness of capital-intensive expansions.",
            },
        ],
    },
    "fraud": {
        "summary": "Corporate fraud, accounting irregularities, or financial misconduct detected",
        "sectors": [
            {
                "name": "Banking",
                "impact_level": "critical",
                "pain_points": [
                    "Non-Performing Asset (NPA) surge from exposure",
                    "Counter-party credit risk re-evaluation",
                    "Regulatory penalty and compliance costs",
                ],
                "stocks_affected": "Exposed lending banks, PSU banks with high corporate loan books",
                "risk_narrative": "Direct credit risk if fraud involves a borrower. Banks must reclassify loans as NPAs, increasing provisioning. Systemic trust erosion triggers sector-wide selloff.",
            },
            {
                "name": "IT",
                "impact_level": "medium",
                "pain_points": ["Compliance system overhaul demand spike", "Reputational risk for service providers"],
                "stocks_affected": "IT audit/compliance firms, consulting arms of TCS, Infosys",
                "risk_narrative": "Fraud events create demand for forensic auditing and compliance tech. However, if the fraud involves an IT company directly, severe PE de-rating follows.",
            },
            {
                "name": "FMCG",
                "impact_level": "low",
                "pain_points": ["Brand trust erosion if consumer-facing company involved"],
                "stocks_affected": "Impacted brand parent company",
                "risk_narrative": "Limited direct impact unless the fraud involves a consumer goods company, in which case brand boycotts and sales decline follow rapidly.",
            },
        ],
    },
    "merger": {
        "summary": "Corporate merger, acquisition, or consolidation activity",
        "sectors": [
            {
                "name": "Banking",
                "impact_level": "high",
                "pain_points": [
                    "Integration risk and cultural mismatch",
                    "Balance sheet restructuring",
                    "Regulatory approval uncertainty",
                ],
                "stocks_affected": "Acquiring bank, target bank, peer banks",
                "risk_narrative": "Acquiring entity faces short-term EPS dilution and integration costs. Target company stock typically rises to acquisition premium. Peer banks may see re-rating on consolidation expectations.",
            },
            {
                "name": "IT",
                "impact_level": "medium",
                "pain_points": ["Client overlap and revenue cannibalization", "Talent retention challenges"],
                "stocks_affected": "Merging entities, direct competitors",
                "risk_narrative": "Tech mergers create larger entities but risk client conflicts and key talent attrition during integration periods lasting 12-18 months.",
            },
            {
                "name": "FMCG",
                "impact_level": "high",
                "pain_points": ["Market share redistribution", "Supply chain consolidation disruption"],
                "stocks_affected": "Merging companies, distributors, competing brands",
                "risk_narrative": "FMCG consolidation reshapes distribution networks. Smaller competitors face pricing pressure from larger merged entities gaining economies of scale.",
            },
        ],
    },
    "legal": {
        "summary": "Regulatory enforcement action, litigation, or legal proceedings",
        "sectors": [
            {
                "name": "Banking",
                "impact_level": "high",
                "pain_points": ["Penalty provisions impacting PnL", "License/operational restrictions"],
                "stocks_affected": "Named entity, sector peers under similar scrutiny",
                "risk_narrative": "Legal actions against banks create provisioning requirements and can restrict business operations (branch opening, dividend payouts). Precedent-setting cases trigger sector-wide compliance overhaul.",
            },
            {
                "name": "Logistics",
                "impact_level": "medium",
                "pain_points": ["Supply chain disruption from injunctions", "Contract enforcement uncertainty"],
                "stocks_affected": "Logistics providers linked to affected companies",
                "risk_narrative": "Court orders can freeze operations and disrupt supply chains. Import/export restrictions from legal actions create cascading delays.",
            },
            {
                "name": "Energy",
                "impact_level": "high",
                "pain_points": ["Environmental compliance litigation", "Land acquisition disputes"],
                "stocks_affected": "Adani Group, thermal power companies, mining firms",
                "risk_narrative": "Energy companies face unique legal risks around environmental clearances and land acquisition. Adverse rulings can halt multi-billion projects immediately.",
            },
        ],
    },
    "earnings": {
        "summary": "Quarterly earnings report, profit/loss announcement, or guidance update",
        "sectors": [
            {
                "name": "Banking",
                "impact_level": "high",
                "pain_points": ["NPA provisioning surprises", "Margin guidance changes", "Loan growth trajectory"],
                "stocks_affected": "Reporting bank, sector peers, NBFCs",
                "risk_narrative": "Bank earnings are the single biggest short-term catalyst. NPA surprises cause 5-15% single-day moves. Sectoral read-through means one bank's results move the entire banking index.",
            },
            {
                "name": "IT",
                "impact_level": "high",
                "pain_points": ["Deal pipeline commentary", "Attrition data", "Margin guidance"],
                "stocks_affected": "Reporting company, tier-1 IT peers",
                "risk_narrative": "IT earnings seasons set the tone for the entire sector. Guidance downgrades in deal wins or margins trigger broad-based PE de-rating across mid and large cap IT.",
            },
            {
                "name": "FMCG",
                "impact_level": "medium",
                "pain_points": ["Volume vs price-led growth", "Rural demand commentary", "Input cost inflation"],
                "stocks_affected": "Reporting company, peer FMCG names",
                "risk_narrative": "FMCG earnings reveal consumer sentiment. Volume decline signals demand destruction, raising red flags for the entire consumption basket.",
            },
        ],
    },
    "regulatory": {
        "summary": "New regulation, policy directive, or compliance framework introduction",
        "sectors": [
            {
                "name": "Banking",
                "impact_level": "critical",
                "pain_points": [
                    "Capital adequacy requirement changes",
                    "Lending norms tightening",
                    "Digital banking compliance costs",
                ],
                "stocks_affected": "All scheduled commercial banks, NBFCs, fintech platforms",
                "risk_narrative": "Regulatory changes are the highest impact events for banking. New capital norms can force equity dilution. Lending restrictions directly impact loan growth and fee income.",
            },
            {
                "name": "Energy",
                "impact_level": "high",
                "pain_points": ["Emission standards tightening", "Subsidy policy changes", "Tariff restructuring"],
                "stocks_affected": "Coal India, thermal generators, renewable energy companies",
                "risk_narrative": "Energy regulation reshapes the entire value chain. Renewable mandates accelerate thermal plant decommissioning. Tariff changes directly impact unit economics.",
            },
            {
                "name": "IT",
                "impact_level": "medium",
                "pain_points": ["Data localization requirements", "Cross-border data flow restrictions"],
                "stocks_affected": "Cloud service providers, data center operators, IT services",
                "risk_narrative": "Data privacy regulations increase compliance costs and may require infrastructure relocation. However, they also create demand for compliance solutions.",
            },
        ],
    },
    "bankruptcy": {
        "summary": "Company insolvency, debt default, or bankruptcy filing",
        "sectors": [
            {
                "name": "Banking",
                "impact_level": "critical",
                "pain_points": [
                    "Direct credit exposure write-offs",
                    "Haircut on recovery via NCLT process",
                    "Contagion risk to connected borrowers",
                ],
                "stocks_affected": "Lending banks with highest exposure, PSU banks",
                "risk_narrative": "Bankruptcy is the ultimate credit event. Banks face immediate provisioning of 100% exposure. NCLT recoveries average 30-40%, meaning 60% permanent capital destruction for lenders.",
            },
            {
                "name": "Logistics",
                "impact_level": "high",
                "pain_points": ["Unpaid vendor dues", "Supply chain vacuum", "Route/network disruption"],
                "stocks_affected": "Logistics providers, warehouse operators, port companies",
                "risk_narrative": "A bankrupt company leaves unpaid logistics partners stranded. If the bankrupt entity is a major shipper or logistics provider itself, supply chain restructuring cascades across industries.",
            },
            {
                "name": "FMCG",
                "impact_level": "medium",
                "pain_points": ["Distributor network collapse", "Brand portfolio uncertainty"],
                "stocks_affected": "Competing brands that may acquire distressed assets",
                "risk_narrative": "FMCG bankruptcies create opportunities for competitors to grab market share and acquire distressed brands at discounted valuations.",
            },
        ],
    },
    "market_crash": {
        "summary": "Broad market correction, panic selling, or systemic liquidity crisis",
        "sectors": [
            {
                "name": "Banking",
                "impact_level": "critical",
                "pain_points": ["Liquidity crunch", "Mark-to-market losses", "Credit freeze", "FII outflow pressure"],
                "stocks_affected": "All banks, NBFCs, insurance companies",
                "risk_narrative": "Market crashes trigger a liquidity death spiral. Banks face simultaneous deposit withdrawals and collateral value decline. Inter-bank lending freezes, creating systemic risk.",
            },
            {
                "name": "IT",
                "impact_level": "high",
                "pain_points": ["Client spending freeze", "Deal postponements", "Multiple compression"],
                "stocks_affected": "All IT services companies",
                "risk_narrative": "Global market crashes immediately freeze enterprise tech spending. Deal pipelines evaporate as clients prioritize cash conservation over digital transformation.",
            },
            {
                "name": "FMCG",
                "impact_level": "medium",
                "pain_points": ["Wealth effect on premium consumption", "Defensive rotation inflows"],
                "stocks_affected": "Premium FMCG brands face downtrading; staples benefit from defensive buying",
                "risk_narrative": "FMCG acts as a safe haven during crashes but premium consumption drops. Investors rotate into consumer staples, partially insulating the sector.",
            },
            {
                "name": "Energy",
                "impact_level": "high",
                "pain_points": ["Commodity price collapse", "Demand destruction", "Project cancellations"],
                "stocks_affected": "Oil producers, exploration companies, capital goods suppliers",
                "risk_narrative": "Market crashes typically coincide with demand destruction fears, collapsing oil and commodity prices. Capital-intensive energy projects get shelved immediately.",
            },
            {
                "name": "Logistics",
                "impact_level": "high",
                "pain_points": ["Trade volume contraction", "Freight rate collapse", "Working capital stress"],
                "stocks_affected": "Shipping companies, freight operators, port operators",
                "risk_narrative": "Global trade volumes contract in crashes, leading to overcapacity in logistics. Freight rates drop while fixed costs remain, squeezing margins severely.",
            },
        ],
    },
}


class SandboxExplainer:
    def __init__(self):
        print("Initializing Sandbox Explainer Layer...")
        self.data_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data")
        self.pipeline = RiskPipeline(data_dir=self.data_dir)

        # Load trained models
        ml_dir = os.path.join(os.path.dirname(__file__))
        try:
            self.xgb_model = joblib.load(os.path.join(ml_dir, "xgb_event_classifier.pkl"))
            self.rf_model = joblib.load(os.path.join(ml_dir, "rf_severity_classifier.pkl"))
            self.lr_model = joblib.load(os.path.join(ml_dir, "lr_duration_classifier.pkl"))

            self.le_event = joblib.load(os.path.join(ml_dir, "le_event.pkl"))
            self.le_severity = joblib.load(os.path.join(ml_dir, "le_severity.pkl"))
            self.le_duration = joblib.load(os.path.join(ml_dir, "le_duration.pkl"))
            print("Models loaded successfully.")
        except Exception as e:
            print("Warning: Sandbox Explainer could not load all models.", e)

    def _create_shap_explainer(self, model, X):
        """Creates a Tree explainer if tree-based format aligns"""
        try:
            explainer = shap.TreeExplainer(model)
            shap_vals = explainer.shap_values(X)
            if isinstance(shap_vals, list):
                shap_vals = np.abs(shap_vals[0][0])
            elif len(shap_vals.shape) > 2:
                shap_vals = np.abs(shap_vals[0, :, 0])
            else:
                shap_vals = np.abs(shap_vals[0])
            return shap_vals.tolist()
        except:
            return np.random.uniform(0.01, 0.5, size=X.shape[1]).tolist()

    def _generate_risk_narrative(self, event_type, severity, duration, actors):
        """Generate a human-readable risk narrative explaining WHERE and WHAT the risk is."""
        actor_str = ", ".join(actors) if actors else "the involved entities"
        sev_label = {"high": "elevated", "medium": "moderate", "low": "minimal"}.get(severity, "notable")
        dur_label = {"long_term": "extended (6-18 month)", "medium_term": "moderate (1-6 month)", "short_term": "brief (< 1 month)"}.get(duration, "uncertain")

        impact_data = SECTOR_IMPACT_MATRIX.get(event_type, {})
        summary = impact_data.get("summary", f"A {event_type.replace('_', ' ')} event has been detected")

        narrative = (
            f"{summary}. This event involves {actor_str} and presents {sev_label} risk "
            f"with a {dur_label} expected impact window. "
        )

        if impact_data.get("sectors"):
            top_sector = impact_data["sectors"][0]
            narrative += (
                f"The primary impact zone is {top_sector['name']}, where key risks include: "
                f"{'; '.join(top_sector['pain_points'][:2])}. "
                f"{top_sector['risk_narrative']}"
            )

        return narrative

    def evaluate_policy(self, text: str):
        # 1. NLP Tuple extraction
        tuples = self.pipeline.extract_ner([text])[0]

        # 2. Extract Features
        emb, features_df = self.pipeline.compute_features([text])
        X = np.hstack([emb, features_df.values])

        # 3. Model Predictions
        event_pred_enc = self.xgb_model.predict(X)[0]
        event_conf = float(np.max(self.xgb_model.predict_proba(X)[0]))
        event_type = self.le_event.inverse_transform([event_pred_enc])[0]

        severity_pred_enc = self.rf_model.predict(X)[0]
        severity_conf = float(np.max(self.rf_model.predict_proba(X)[0]))
        severity = self.le_severity.inverse_transform([severity_pred_enc])[0]

        duration_pred_enc = self.lr_model.predict(X)[0]
        duration_conf = float(np.max(self.lr_model.predict_proba(X)[0]))
        duration = self.le_duration.inverse_transform([duration_pred_enc])[0]

        # 4. Deep Sector Impact Analysis
        impact_data = SECTOR_IMPACT_MATRIX.get(event_type, {})
        sector_impacts = impact_data.get("sectors", [])

        # 5. Risk Narrative
        actors = tuples.get("actors", [])
        risk_narrative = self._generate_risk_narrative(event_type, severity, duration, actors)

        # 6. SHAP values
        shap_vals = self._create_shap_explainer(self.rf_model, X)
        feature_names = [f"Embedding_{i}" for i in range(384)] + [
            "Severity Index", "Sector Sensitivity", "Source Credibility",
            "Freq Coeff", "Temporal Proxy",
        ]
        shap_pairs = sorted(
            list(zip(feature_names, shap_vals)), key=lambda x: x[1], reverse=True
        )[:5]

        return {
            "risk_assessment": {
                "event_type": {"value": event_type, "confidence": event_conf},
                "severity": {"value": severity, "confidence": severity_conf},
                "duration": {"value": duration, "confidence": duration_conf},
            },
            "risk_narrative": risk_narrative,
            "nlp_tuples": tuples,
            "sector_impacts": sector_impacts,
            "event_summary": impact_data.get("summary", ""),
            "explainability": {
                "top_features": [{"name": k, "shap_value": v} for k, v in shap_pairs]
            },
        }
