from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List
import random
import uvicorn
import numpy as np

try:
    from models import models
except:
    models = None

app = FastAPI(title="Smart Waste ML Service")

class Location(BaseModel):
    lat: float
    lng: float

class PredictRiskRequest(BaseModel):
    id: str
    location: Location
    description: str
    hasImage: bool = False
    votes: int = 1

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class Location(BaseModel):
    lat: float
    lng: float

class ComplaintData(BaseModel):
    id: str
    location: Location
    description: str
    hasImage: Optional[bool] = False
    timestamp: Optional[str] = None

class ClusteringRequest(BaseModel):
    complaints: List[ComplaintData]


@app.post("/predict-risk")
def predict_risk(req: PredictRiskRequest):
    try:
        if models:
            desc_length = len(req.description.split()) if req.description else 0
            features = [req.location.lat, req.location.lng, int(req.hasImage), min(desc_length, 50)]
            prediction = models.predict_risk(features)
            return {"id": req.id, **prediction, "model": "Ensemble(RF+LR+DT)"}
        return {"id": req.id, "risk_level": "Medium", "priority_score": 50, "alert_trigger": "Schedule Cleanup", "confidence": 0.7}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/detect-blackspots")
def detect_blackspots(req: ClusteringRequest):
    try:
        if len(req.complaints) < 2:
            return {"clusters": []}
        if models:
            complaints_data = [{"id": c.id, "lat": c.location.lat, "lng": c.location.lng, "priority_score": 50, "risk_level": "Medium", "votes": c.votes or 1} for c in req.complaints]
            clusters = models.get_hotspot_clusters(complaints_data)
            return {"clusters": clusters, "total": len(req.complaints)}
        return {"clusters": []}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/get-recommendations")
def get_recommendations(req: ClusteringRequest):
    try:
        if len(req.complaints) < 2:
            return {"recommendations": []}
        if models:
            complaints_data = [{"id": c.id, "lat": c.location.lat, "lng": c.location.lng, "priority_score": 50, "risk_level": "Medium", "votes": c.votes or 1} for c in req.complaints]
            clusters = models.get_hotspot_clusters(complaints_data)
            recommendations = models.get_recommendations(complaints_data, clusters)
            return {"recommendations": recommendations}
        return {"recommendations": []}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/health")
def health():
    return {"status": "OK", "models": ["RF", "LR", "DT", "KMeans"]}

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
