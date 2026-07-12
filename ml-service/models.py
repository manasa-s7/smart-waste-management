import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.tree import DecisionTreeClassifier
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans
import pickle
import os

class MLModels:
    def __init__(self):
        self.rf_model = None
        self.lr_model = None
        self.dt_model = None
        self.kmeans = None
        self.scaler = StandardScaler()
        self.load_models()
    
    def load_models(self):
        """Load pre-trained models or create new ones"""
        try:
            if os.path.exists('models/rf_model.pkl'):
                with open('models/rf_model.pkl', 'rb') as f:
                    self.rf_model = pickle.load(f)
            if os.path.exists('models/lr_model.pkl'):
                with open('models/lr_model.pkl', 'rb') as f:
                    self.lr_model = pickle.load(f)
            if os.path.exists('models/dt_model.pkl'):
                with open('models/dt_model.pkl', 'rb') as f:
                    self.dt_model = pickle.load(f)
            if os.path.exists('models/kmeans_model.pkl'):
                with open('models/kmeans_model.pkl', 'rb') as f:
                    self.kmeans = pickle.load(f)
        except Exception as e:
            print(f"Error loading models: {e}")
            self.initialize_default_models()
    
    def initialize_default_models(self):
        """Initialize with default trained models"""
        # Training data for demo purposes
        X_train = np.array([
            [28.6139, 77.2090, 1, 1],  # lat, lng, hasImage, description_length
            [28.7041, 77.1025, 1, 1],
            [28.5355, 77.3910, 0, 0],
            [28.5360, 77.3920, 0, 0],
        ])
        y_high_risk = np.array([1, 1, 0, 0])  # 1 = High Risk, 0 = Low Risk
        
        # Train Random Forest
        self.rf_model = RandomForestClassifier(n_estimators=100, max_depth=5, random_state=42)
        self.rf_model.fit(X_train, y_high_risk)
        
        # Train Logistic Regression
        self.lr_model = LogisticRegression(random_state=42, max_iter=200)
        self.lr_model.fit(X_train, y_high_risk)
        
        # Train Decision Tree
        self.dt_model = DecisionTreeClassifier(max_depth=5, random_state=42)
        self.dt_model.fit(X_train, y_high_risk)
        
        # Train KMeans for clustering
        self.kmeans = KMeans(n_clusters=3, random_state=42)
        self.kmeans.fit(X_train[:, :2])  # Use only lat/lng for clustering
    
    def predict_risk(self, features):
        """
        Predict risk level using ensemble of models
        features: [lat, lng, hasImage, description_length, votes]
        """
        try:
            X = np.array(features).reshape(1, -1)
            
            # Get predictions from all models
            rf_pred = self.rf_model.predict_proba(X[:, :4])[0][1]
            lr_pred = self.lr_model.predict_proba(X[:, :4])[0][1]
            dt_pred = self.dt_model.predict_proba(X[:, :4])[0][1]
            
            # Ensemble voting (average)
            ensemble_risk = (rf_pred + lr_pred + dt_pred) / 3
            
            # Boost by votes
            votes = X[0][-1] if len(X[0]) > 4 else 1
            vote_boost = min(0.3, votes * 0.05)  # Max 30% boost from votes
            final_risk = min(1.0, ensemble_risk + vote_boost)
            
            # Determine risk level
            if final_risk > 0.7:
                risk_level = 'High'
                priority_score = int(80 + final_risk * 20)
                alert_trigger = 'Immediate Action Required'
            elif final_risk > 0.4:
                risk_level = 'Medium'
                priority_score = int(50 + final_risk * 25)
                alert_trigger = 'Schedule Cleanup'
            else:
                risk_level = 'Low'
                priority_score = int(20 + final_risk * 20)
                alert_trigger = 'Routine Cleanup'
            
            return {
                'risk_level': risk_level,
                'priority_score': priority_score,
                'alert_trigger': alert_trigger,
                'confidence': float(final_risk)
            }
        except Exception as e:
            print(f"Prediction error: {e}")
            return {
                'risk_level': 'Low',
                'priority_score': 30,
                'alert_trigger': 'Routine Cleanup',
                'confidence': 0.5
            }
    
    def get_hotspot_clusters(self, complaints_data):
        """
        Cluster complaints into hotspots
        Returns clusters with centroids and severity
        """
        try:
            if len(complaints_data) < 3:
                return []
            
            # Extract coordinates
            coords = np.array([[c['lat'], c['lng']] for c in complaints_data])
            
            # Cluster
            cluster_labels = self.kmeans.fit_predict(coords)
            
            # Group complaints by cluster
            clusters = []
            for cluster_id in range(self.kmeans.n_clusters):
                mask = cluster_labels == cluster_id
                cluster_complaints = [complaints_data[i] for i in range(len(complaints_data)) if mask[i]]
                
                if len(cluster_complaints) > 0:
                    centroid = self.kmeans.cluster_centers_[cluster_id]
                    avg_priority = np.mean([c.get('priority_score', 30) for c in cluster_complaints])
                    high_risk_count = len([c for c in cluster_complaints if c.get('risk_level') == 'High'])
                    
                    clusters.append({
                        'id': f'cluster_{cluster_id}',
                        'lat': float(centroid[0]),
                        'lng': float(centroid[1]),
                        'complaint_count': len(cluster_complaints),
                        'high_risk_count': high_risk_count,
                        'avg_priority': float(avg_priority),
                        'complaints': [c.get('id') for c in cluster_complaints]
                    })
            
            return sorted(clusters, key=lambda x: x['high_risk_count'], reverse=True)
        except Exception as e:
            print(f"Clustering error: {e}")
            return []
    
    def get_recommendations(self, complaints_data, clusters):
        """
        Generate cleanup recommendations based on clustering and risk
        """
        recommendations = []
        
        for cluster in clusters:
            if cluster['complaint_count'] == 0:
                continue
            
            priority = 'Critical' if cluster['high_risk_count'] >= 2 else ('High' if cluster['avg_priority'] > 70 else 'Medium')
            
            recommendation = {
                'cluster_id': cluster['id'],
                'location': f"Lat: {cluster['lat']:.4f}, Lng: {cluster['lng']:.4f}",
                'priority': priority,
                'spots_in_area': cluster['complaint_count'],
                'high_risk_spots': cluster['high_risk_count'],
                'recommendation': f"Deploy cleanup crew to area around ({cluster['lat']:.4f}, {cluster['lng']:.4f}). "
                                f"Found {cluster['complaint_count']} complaints ({cluster['high_risk_count']} high-risk) in this hotspot.",
                'estimated_severity': float(cluster['avg_priority']),
                'action_items': [
                    'Send patrol to assess ground situation',
                    'Dispatch cleanup vehicles',
                    'Estimate cleanup time: 2-4 hours' if cluster['complaint_count'] > 2 else 'Estimate cleanup time: 1-2 hours',
                    'Coordinate with local authorities'
                ]
            }
            recommendations.append(recommendation)
        
        return sorted(recommendations, key=lambda x: x['estimated_severity'], reverse=True)

# Initialize models globally
models = MLModels()
