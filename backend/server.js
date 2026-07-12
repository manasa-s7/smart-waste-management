const { authenticateAdmin, verifyAdminToken } = require('./auth');
require('dotenv').config();
const express = require('express');
const { GoogleGenerativeAI } = require("@google/generative-ai");
const cors = require('cors');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const { db } = require('./firebase');

const app = express();
app.use(cors());
app.use(express.json());

// ===== ADMIN AUTHENTICATION & DASHBOARD =====

// Admin Login
app.post('/api/admin/login', (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
        return res.status(400).json({ error: 'Email and password required' });
    }
    
    const result = authenticateAdmin(email, password);
    if (!result.success) {
        return res.status(401).json({ error: result.message });
    }
    
    res.json({ ...result, message: 'Login successful' });
});

// Protected Admin Dashboard
app.get('/api/admin/protected-dashboard', verifyAdminToken, async (req, res) => {
    try {
        let currentComplaints = await getComplaintList();
        
        // Get ML recommendations
        let recommendations = [];
        try {
            const mlRes = await fetch('http://127.0.0.1:8000/get-recommendations', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    complaints: currentComplaints.map(c => ({
                        id: c.id,
                        location: c.location,
                        description: c.description,
                        votes: c.votes
                    }))
                })
            });
            const mlData = await mlRes.json();
            recommendations = mlData.recommendations || [];
        } catch (e) {
            console.error("ML recommendations error:", e);
        }
        
        // Analytics
        const highRisk = currentComplaints.filter(c => c.riskLevel === 'High');
        const topComplaints = currentComplaints.sort((a, b) => (b.votes || 1) - (a.votes || 1)).slice(0, 10);
        
        res.json({
            admin: req.admin,
            summary: {
                total: currentComplaints.length,
                pending: currentComplaints.filter(c => c.status === 'Pending').length,
                in_progress: currentComplaints.filter(c => c.status === 'In Progress').length,
                resolved: currentComplaints.filter(c => c.status === 'Resolved').length,
                high_risk: highRisk.length
            },
            top_complaints: topComplaints,
            recommendations: recommendations.slice(0, 5),
            alerts: highRisk.map(c => ({
                id: c.id,
                description: c.description,
                priority: c.priorityScore,
                location: c.location,
                votes: c.votes || 1,
                timestamp: c.timestamp
            }))
        });
    } catch (error) {
        res.status(500).json({ error: 'Dashboard fetch failed' });
    }
});

// Update complaint status (admin only)
app.patch('/api/admin/complaints/:id/status', verifyAdminToken, async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    const validStatuses = ['Pending', 'In Progress', 'Resolved'];
    
    if (!validStatuses.includes(status)) {
        return res.status(400).json({ error: 'Invalid status' });
    }
    
    const complaint = complaints.find(c => c.id === id);
    if (!complaint) {
        return res.status(404).json({ error: 'Complaint not found' });
    }
    
    complaint.status = status;
    if (db) {
        await db.ref(`complaints/${id}`).update({ status });
    }
    
    res.json({ id, status, message: `Complaint updated to ${status}` });
});

// Send alert to municipality
app.post('/api/admin/send-alert', verifyAdminToken, async (req, res) => {
    const { clusterId, location, complaints_count } = req.body;
    
    try {
        const alertId = uuidv4();
        const alert = {
            id: alertId,
            clusterId,
            location,
            complaints_count,
            timestamp: new Date().toISOString(),
            status: 'Sent',
            sent_by: req.admin.adminId
        };
        
        if (db) {
            await db.ref(`alerts/${alertId}`).set(alert);
        }
        
        res.json({ success: true, alert_id: alertId, message: 'Alert sent to municipality' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to send alert' });
    }
});

// In-memory mock data with clustered coordinates around Delhi for better grouping
let complaints = [
    {
        id: '1',
        userId: 'admin',
        imageUrl: 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=500&q=80',
        timestamp: new Date(Date.now() - 86400000).toISOString(),
        location: { lat: 28.7041, lng: 77.1025 }, // Delhi
        status: 'Pending',
        riskLevel: 'High',
        priorityScore: 85,
        alertTrigger: 'Immediate Action Required',
        description: 'Large pile of garbage near the market area.',
        votes: 3
    },
    {
        id: '2',
        userId: 'admin',
        imageUrl: 'https://images.unsplash.com/photo-1530587191325-3db32d826c18?w=500&q=80',
        timestamp: new Date().toISOString(),
        location: { lat: 28.7050, lng: 77.1030 }, // Close to Delhi
        status: 'In Progress',
        riskLevel: 'High',
        priorityScore: 82,
        alertTrigger: 'Immediate Action Required',
        description: 'Construction debris blocking footpath.',
        votes: 1
    },
    {
        id: '3',
        userId: 'admin',
        imageUrl: 'https://images.unsplash.com/photo-1595278069441-2cf29f8005a4?w=500&q=80',
        timestamp: new Date().toISOString(),
        location: { lat: 28.5355, lng: 77.3910 }, // Noida
        status: 'Pending',
        riskLevel: 'Medium',
        priorityScore: 55,
        alertTrigger: 'Schedule Cleanup',
        description: 'Plastic waste scattered in park.',
        votes: 2
    },
    {
        id: '4',
        userId: 'system',
        imageUrl: '',
        timestamp: new Date().toISOString(),
        location: { lat: 28.5360, lng: 77.3920 }, // Close to Noida
        status: 'Resolved',
        riskLevel: 'Low',
        priorityScore: 25,
        alertTrigger: 'Routine Cleanup',
        description: 'Minor litter near street lamp.',
        votes: 1
    },
    {
        id: '5',
        userId: 'system',
        imageUrl: '',
        timestamp: new Date().toISOString(),
        location: { lat: 28.6139, lng: 77.2090 }, // Central Delhi
        status: 'Pending',
        riskLevel: 'High',
        priorityScore: 88,
        alertTrigger: 'Immediate Action Required',
        description: 'Overflowing dumpsters.',
        votes: 5
    }
];

const formatComplaints = (items) => items.map(c => ({ ...c, votes: c.votes || 1 }));

const getComplaintList = async () => {
    if (db) {
        try {
            const snapshot = await db.ref('complaints').once('value');
            const data = snapshot.val();
            const list = data ? Object.values(data) : [];
            if (list.length > 0) {
                return formatComplaints(list);
            }
        } catch (error) {
            console.error('Firebase fetch error', error);
        }
    }

    return formatComplaints(complaints);
};

const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

// Helper: Calculate distance between two coordinates in meters
const getDistance = (lat1, lng1, lat2, lng2) => {
    const R = 6371e3; // Earth's radius in meters
    const φ1 = (lat1 * Math.PI) / 180;
    const φ2 = (lat2 * Math.PI) / 180;
    const Δφ = ((lat2 - lat1) * Math.PI) / 180;
    const Δλ = ((lng2 - lng1) * Math.PI) / 180;
    const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
};

// Helper: Find nearby complaints within radius (meters)
const findNearbyComplaints = (lat, lng, radiusMeters = 150) => {
    const allComplaints = complaints.filter(c => c.status !== 'Resolved');
    return allComplaints.filter(complaint => {
        const distance = getDistance(lat, lng, complaint.location.lat, complaint.location.lng);
        return distance <= radiusMeters;
    });
};

app.get('/api/complaints', async (req, res) => {
    const list = await getComplaintList();
    res.json(list);
});

// Check for nearby complaints (prevent duplicates)
app.post('/api/complaints/check-nearby', express.json(), (req, res) => {
    const { lat, lng } = req.body;
    if (!lat || !lng) {
        return res.status(400).json({ error: 'Missing coordinates' });
    }
    
    const nearby = findNearbyComplaints(parseFloat(lat), parseFloat(lng), 150);
    const nearbyWithVotes = nearby.map(c => ({ ...c, votes: c.votes || 1 }));
    if (nearbyWithVotes.length > 0) {
        return res.json({ 
            hasDuplicate: true, 
            nearby: nearbyWithVotes,
            message: `Found ${nearbyWithVotes.length} report(s) nearby. Please vote instead of creating a duplicate!` 
        });
    }
    res.json({ hasDuplicate: false, nearby: [] });
});

// Vote/Upvote on a complaint
app.post('/api/complaints/:id/vote', express.json(), (req, res) => {
    const { id } = req.params;
    console.log(`Vote requested for complaint: ${id}`);
    
    const complaint = complaints.find(c => c.id === id);
    if (!complaint) {
        console.log(`Complaint not found: ${id}`);
        return res.status(404).json({ error: 'Complaint not found' });
    }
    
    complaint.votes = (complaint.votes || 0) + 1;
    console.log(`Vote updated for ${id}, new votes: ${complaint.votes}`);
    
    if (db) {
        try {
            db.ref(`complaints/${id}`).update({ votes: complaint.votes });
        } catch (e) {
            console.error("Firebase update error:", e);
        }
    }
    
    res.json({ id, votes: complaint.votes, message: 'Vote recorded! Thanks for confirming this spot.' });
});

app.post('/api/complaints', upload.single('image'), async (req, res) => {
    try {
        const { lat, lng, description, userId } = req.body;
        const hasImage = req.file ? true : false;
        
        const newComplaint = {
            id: uuidv4(),
            userId: userId || 'anonymous',
            imageUrl: req.file ? 'https://images.unsplash.com/photo-1595278069441-2cf29f8005a4?w=500&q=80' : '',
            timestamp: new Date().toISOString(),
            location: { lat: parseFloat(lat), lng: parseFloat(lng) },
            status: 'Pending',
            description,
            votes: 1
        };

        // Call ML Service synchronously for real-time risk
        try {
            const mlRes = await fetch('http://127.0.0.1:8000/predict-risk', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    id: newComplaint.id,
                    location: newComplaint.location,
                    description: description || '',
                    hasImage
                })
            });
            const mlData = await mlRes.json();
            
            newComplaint.riskLevel = mlData.risk_level || 'Low';
            newComplaint.priorityScore = mlData.priority_score || 30;
            newComplaint.alertTrigger = mlData.alert_trigger || 'Routine Cleanup';
            newComplaint.confidence = mlData.confidence || 0.6;
            
        } catch (mlErr) {
            console.error("ML Service error:", mlErr);
            newComplaint.riskLevel = 'Low';
            newComplaint.priorityScore = 30;
            newComplaint.alertTrigger = 'Routine Cleanup';
        }

        if (db) {
            await db.ref(`complaints/${newComplaint.id}`).set(newComplaint);
            return res.status(201).json(newComplaint);
        }

        complaints.push(newComplaint);
        res.status(201).json(newComplaint);
    } catch (error) {
        res.status(500).json({ error: 'Failed to create complaint' });
    }
});

app.patch('/api/complaints/:id/status', async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;

    const complaint = complaints.find(c => c.id === id);
    if (complaint) {
        complaint.status = status;
    }
    
    if (db) {
        try {
            await db.ref(`complaints/${id}`).update({ status });
            return res.json({ id, status });
        } catch(e) {
            return res.status(500).json({ error: 'Update failed' });
        }
    }

    if (complaint) {
        res.json(complaint);
    } else {
        res.status(404).json({ error: 'Not found' });
    }
});

// Admin Dashboard Endpoints Support
app.post('/api/admin/alert', async (req, res) => {
    try {
        const { clusterId, location, action, complaintsCount } = req.body;
        if (db) {
            const alertId = uuidv4();
            const alertData = {
                id: alertId,
                clusterId,
                location,
                action,
                complaintsCount,
                timestamp: new Date().toISOString(),
                status: 'Dispatched to Municipality'
            };
            await db.ref(`alerts/${alertId}`).set(alertData);
            return res.status(200).json({ success: true, message: 'Alert successfully sent to Municipality.' });
        }
        res.status(500).json({ error: 'Database not connected. Cannot send alert.' });
    } catch (e) {
        console.error('Alert error:', e);
        res.status(500).json({ error: 'Failed to send alert' });
    }
});

app.get('/api/admin/dashboard', async (req, res) => {
    let currentComplaints = complaints;
    if (db) {
        try {
            const snapshot = await db.ref('complaints').once('value');
            const data = snapshot.val();
            currentComplaints = data ? Object.values(data) : complaints;
        } catch (dbError) {
            console.error('Firebase admin dashboard fetch error:', dbError);
            currentComplaints = complaints;
        }
    }

    // Analytics
    const total = currentComplaints.length;
    const pending = currentComplaints.filter(c => c.status === 'Pending').length;
    const resolved = currentComplaints.filter(c => c.status === 'Resolved').length;
    
    // Clustering request to ML Service
    let clusters = [];
    try {
        const mlRes = await fetch('http://127.0.0.1:8000/detect-blackspots', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                complaints: currentComplaints.map(c => ({
                    id: c.id,
                    location: c.location,
                    description: c.description
                }))
            })
        });
        const mlData = await mlRes.json();
        clusters = mlData.clusters || [];
        
        if (db && clusters.length > 0) {
            await db.ref('blackspots').set(clusters);
        }
    } catch (mlErr) {
        console.error("ML clustering error:", mlErr);
        if (db) {
             const snap = await db.ref('blackspots').once('value');
             clusters = snap.val() || [];
        }
    }
    
    res.json({ stats: { total, pending, resolved }, topClusters: clusters });
});

// Mock Analytics
app.get('/api/analytics', (req, res) => {
    const total = complaints.length;
    const pending = complaints.filter(c => c.status === 'Pending').length;
    const resolved = complaints.filter(c => c.status === 'Resolved').length;
    res.json({ total, pending, resolved });
});

// Chatbot Endpoint
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "dummy");

const getFallbackReply = (messageText = '') => {
    const message = messageText.toLowerCase();

    if (message.includes('hello') || message.includes('hi') || message.includes('hey')) {
        return "Hi! I'm Binny 🤖 I can help you report waste hotspots, understand risk levels, vote on nearby complaints, or use the admin dashboard.";
    }

    if (message.includes('report') || message.includes('complaint') || message.includes('submit')) {
        return "To report a hotspot, open the Report page, capture your location, upload a photo if you have one, add a short description, and submit. A risk score is generated automatically.";
    }

    if (message.includes('vote') || message.includes('upvote') || message.includes('duplicate')) {
        return "If you see a nearby report for the same spot, vote on it instead of creating a duplicate. That helps Binny and the admin team prioritize cleanup faster.";
    }

    if (message.includes('admin') || message.includes('dashboard') || message.includes('analytics')) {
        return "The admin dashboard shows total complaints, high-risk hotspots, recommendations, alerts, and complaint status updates. Use the admin login to access it.";
    }

    if (message.includes('risk') || message.includes('priority') || message.includes('score')) {
        return "Risk level and priority score are assigned from location, description, and whether a photo is attached. High-risk reports get urgent cleanup attention.";
    }

    if (message.includes('map') || message.includes('heatmap') || message.includes('black spot')) {
        return "The map view shows complaint markers and hotspot circles. You can filter by All, Today, Week, or Month to focus on recent reports.";
    }

    if (message.includes('thank')) {
        return "You're welcome. If you want, I can also help with reporting, voting, or navigating the dashboard.";
    }

    return "I'm Binny 🤖 I can help with reporting waste hotspots, voting on duplicates, checking risk levels, and navigating the dashboard. Ask me anything about EcoTrack.";
};

app.post('/api/chat', async (req, res) => {
    try {
        const { messages } = req.body;
        const latestMessage = Array.isArray(messages) && messages.length > 0 ? messages[messages.length - 1].text : '';
        
        if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'paste_your_api_key_here') {
            return res.json({ reply: getFallbackReply(latestMessage) });
        }

        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
        
        // Format history for Gemini
        const history = messages.slice(0, -1).map(m => ({
            role: m.sender === 'user' ? 'user' : 'model',
            parts: [{ text: m.text }]
        }));
        
        const chat = model.startChat({
            history: history,
            systemInstruction: {
                role: "system",
                parts: [{ text: "You are Binny, the friendly and helpful chatbot assistant for EcoTrack (a Smart Waste Management system). Your job is to help users report garbage hotspots, understand risk levels, and guide them on how to use the dashboard. Keep your answers concise, friendly, and use emojis." }]
            }
        });

        const result = await chat.sendMessage(latestMessage);
        const response = await result.response;
        const text = response.text();

        res.json({ reply: text });
    } catch (error) {
        console.error("Chat API error:", error);
        const fallbackMessage = req.body?.messages?.at?.(-1)?.text || '';
        res.json({ reply: getFallbackReply(fallbackMessage) });
    }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Backend server running on port ${PORT}`);
});