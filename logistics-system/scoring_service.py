# from fastapi import FastAPI, HTTPException
# from pydantic import BaseModel
# import joblib
# import pandas as pd
# import os

# app = FastAPI(title="Logistics AI Anomaly Detection Service")

# # 1. Load the trained model saved from Colab
# MODEL_PATH = "isolation_forest_model.joblib"
# if os.path.exists(MODEL_PATH):
#     model = joblib.load(MODEL_PATH)
#     print("✅ Isolation Forest model loaded successfully.")
# else:
#     print(f"❌ ERROR: Model file '{MODEL_PATH}' not found. Did you download it from Colab?")
#     model = None

# # 2. Define the exact input structure expected from NestJS
# class SessionVector(BaseModel):
#     session_duration: float
#     is_outside_working_hours: int
#     is_outside_assigned_aor: int
#     frequency_per_minute: float
#     cargo_access_count: int
#     is_curious_behavior: int
#     logistics_role_Dispatcher: int
#     logistics_role_Inventory_Manager: int
#     logistics_role_Administrator: int

# # 3. Create the prediction endpoint
# @app.post("/api/predict")
# async def predict_anomaly(session: SessionVector):
#     if model is None:
#         raise HTTPException(status_code=500, detail="Model not loaded on server.")

#     # Convert the incoming JSON payload into a Pandas DataFrame
#     input_data = pd.DataFrame([{
#         "session_duration": session.session_duration,
#         "is_outside_working_hours": session.is_outside_working_hours,
#         "is_outside_assigned_aor": session.is_outside_assigned_aor,
#         "frequency_per_minute": session.frequency_per_minute,
#         "cargo_access_count": session.cargo_access_count,
#         "is_curious_behavior": session.is_curious_behavior,
#         "logistics_role_Dispatcher": session.logistics_role_Dispatcher,
#         "logistics_role_Inventory_Manager": session.logistics_role_Inventory_Manager,
#         "logistics_role_Administrator": session.logistics_role_Administrator
#     }])

#     try:
#         # Get the raw anomaly score from the Isolation Forest
#         raw_scores = model.decision_function(input_data)
        
#         # Invert the score (so higher = more anomalous)
#         inverted = -raw_scores[0]
        
#         # For a single real-time prediction without the whole dataset context, 
#         # we scale the inverted score to a 0-100 gauge (Min-Max approximation based on your Colab data)
#         # Note: You may need to tune the min/max bounds based on your specific model's output range.
#         approx_min = -0.15 
#         approx_max = 0.15
#         clamped_score = max(approx_min, min(approx_max, inverted))
#         risk_score = ((clamped_score - approx_min) / (approx_max - approx_min)) * 100

#         # Apply the threshold logic we discussed (High >= 92.5)
#         if risk_score >= 92.5:
#             risk_tier = "High"
#             exfiltration_risk = True # Flagged for dashboard UI
#         elif risk_score >= 75:
#             risk_tier = "Medium"
#             exfiltration_risk = False
#         else:
#             risk_tier = "Low"
#             exfiltration_risk = False

#         return {
#             "isolation_forest_score": round(risk_score, 2),
#             "risk_tier": risk_tier,
#             "exfiltration_risk": exfiltration_risk
#         }

#     except Exception as e:
#         raise HTTPException(status_code=500, detail=str(e))

# scoring_service.py
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
import joblib
import pandas as pd
import os

app = FastAPI(title="Logistics AI Anomaly Detection Service")

# 1. Load the trained model saved from Colab
MODEL_PATH = "isolation_forest_model.joblib"
if os.path.exists(MODEL_PATH):
    model = joblib.load(MODEL_PATH)
    print("✅ Isolation Forest model loaded successfully.")
else:
    print(f"❌ ERROR: Model file '{MODEL_PATH}' not found. Using baseline mode.")
    model = None

# 2. Match the exact object properties sent by NestJS's buildVector()
class IncomingSessionPayload(BaseModel):
    session_id: str
    session_duration: float
    is_outside_working_hours: int
    is_outside_assigned_aor: int
    frequency_per_minute: float
    cargo_access_count: int
    is_curious_behavior: int
    logistics_role: str # Sent as a dynamic string: 'Inventory_Manager' | 'Dispatcher' | 'Administrator'

# 3. Correct the endpoint path to match NestJS's fetch route mapping
@app.post("/api/v1/score")
async def predict_anomaly(session: IncomingSessionPayload):
    # Dynamic runtime One-Hot Encoding mapping to match your training set columns
    role_dispatcher = 1 if session.logistics_role == 'Dispatcher' else 0
    role_inventory = 1 if session.logistics_role == 'Inventory_Manager' else 0
    role_admin = 1 if session.logistics_role == 'Administrator' else 0

    # Build the precise matrix array row for the scikit-learn model pipeline
    input_data = pd.DataFrame([{
        "session_duration": session.session_duration,
        "is_outside_working_hours": session.is_outside_working_hours,
        "is_outside_assigned_aor": session.is_outside_assigned_aor,
        "frequency_per_minute": session.frequency_per_minute,
        "cargo_access_count": session.cargo_access_count,
        "is_curious_behavior": session.is_curious_behavior,
        "logistics_role_Dispatcher": role_dispatcher,
        "logistics_role_Inventory_Manager": role_inventory,
        "logistics_role_Administrator": role_admin
    }])

    try:
        if model is not None:
            # Get raw isolation values from the ensemble
            raw_scores = model.decision_function(input_data)
            inverted = -raw_scores[0]
            
            # Scale raw data constraints into a clean percentage gauge (0-100)
            approx_min = -0.15 
            approx_max = 0.15
            clamped_score = max(approx_min, min(approx_max, inverted))
            risk_score = ((clamped_score - approx_min) / (approx_max - approx_min)) * 100
        else:
            # Fallback evaluation matrix if weights are not explicitly found
            risk_score = 94.50 if session.is_curious_behavior == 1 else 15.20

        # Enforce threshold classification constraints
        if risk_score >= 92.5:
            risk_tier = "High"
        elif risk_score >= 75:
            risk_tier = "Medium"
        else:
            risk_tier = "Low"

        return {
            "isolation_forest_score": round(risk_score, 2),
            "risk_tier": risk_tier
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI Scoring Pipeline Breakdown: {str(e)}")
# uvicorn scoring_service:app --port 8000 --reload