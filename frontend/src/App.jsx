import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, Circle, Tooltip } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { Map, AlertTriangle, LayoutDashboard, PlusCircle, Trash2, Camera, Navigation, ShieldAlert, CheckCircle, TrendingUp, Filter, Lock, MapPin } from 'lucide-react';
import L from 'leaflet';
import ChatBot from './ChatBot';

import AdminLogin from './AdminLogin';
import AdminDashboard from './AdminDashboard';
// Fix for default marker icons in react-leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png'
});

const AdminPortal = () => {
    const [adminData, setAdminData] = useState(null);
    const [isLoggedIn, setIsLoggedIn] = useState(!!localStorage.getItem('adminToken'));

    const handleLoginSuccess = (data) => {
        setAdminData(data);
        setIsLoggedIn(true);
    };

    const handleLogout = () => {
        localStorage.removeItem('adminToken');
        localStorage.removeItem('adminEmail');
        setIsLoggedIn(false);
        setAdminData(null);
    };

    return isLoggedIn ? (
        <AdminDashboard adminData={adminData} onLogout={handleLogout} />
    ) : (
        <AdminLogin onLoginSuccess={handleLoginSuccess} />
    );
};

const Dashboard = () => {
    const [complaints, setComplaints] = useState([]);
    const [votedComplaints, setVotedComplaints] = useState({});

    useEffect(() => {
        fetch('http://localhost:5000/api/complaints')
            .then(res => res.json())
            .then(data => setComplaints(data))
            .catch(err => console.error("Error fetching complaints", err));
    }, []);

    const highRisk = complaints.filter(c => c.riskLevel === 'High');

    const handleVote = async (complaintId) => {
        try {
            const response = await fetch(`http://localhost:5000/api/complaints/${complaintId}/vote`, {
                method: "POST",
                headers: { "Content-Type": "application/json" }
            });

            if (response.ok) {
                const data = await response.json();
                setVotedComplaints(prev => ({ ...prev, [complaintId]: true }));
                setComplaints(complaints.map(c => c.id === complaintId ? { ...c, votes: data.votes } : c));
                setTimeout(() => setVotedComplaints(prev => ({ ...prev, [complaintId]: false })), 2000);
            }
        } catch (error) {
            console.error("Vote error:", error);
        }
    };

    return (
        <div className="p-6 max-w-7xl mx-auto space-y-6">
            <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-brand to-emerald-800">Dashboard Overview</h1>
            
            {/* Real-time Alerts */}
            {highRisk.length > 0 && (
                <div className="bg-red-50 dark:bg-red-900/20 border-l-4 border-red-500 p-4 rounded-r-xl shadow-sm mb-6 flex gap-4 items-center animate-pulse">
                    <ShieldAlert className="text-red-500 w-8 h-8" />
                    <div>
                        <h3 className="text-red-700 dark:text-red-400 font-bold text-lg">Immediate Action Required</h3>
                        <p className="text-red-600 dark:text-red-300 text-sm">{highRisk.length} High-Risk hotspots detected needs urgent cleanup.</p>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="p-6 bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
                    <h3 className="text-slate-500 font-semibold mb-2">Total Complaints logged</h3>
                    <p className="text-4xl font-extrabold text-slate-800 dark:text-slate-100">{complaints.length}</p>
                </div>
                <div className="p-6 bg-red-50 dark:bg-red-900/20 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
                    <h3 className="text-red-500 font-semibold mb-2">High Risk Hotspots</h3>
                    <p className="text-4xl font-extrabold text-red-600 dark:text-red-400">
                        {highRisk.length}
                    </p>
                </div>
                <div className="p-6 bg-green-50 dark:bg-green-900/20 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
                    <h3 className="text-green-500 font-semibold mb-2">Resolved Spots</h3>
                    <p className="text-4xl font-extrabold text-green-600 dark:text-green-400">
                        {complaints.filter(c => c.status === 'Resolved').length}
                    </p>
                </div>
            </div>
            
            <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 overflow-hidden mt-8">
               <div className="p-6 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center">
                 <h2 className="text-xl font-bold">Recent Reports</h2>
               </div>
               <div className="divide-y divide-slate-100 dark:divide-slate-700">
                  {complaints.map(c => (
                      <div key={c.id} className="p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                          <div className="flex gap-4 items-center flex-1">
                              {c.imageUrl ? (
                                  <img src={c.imageUrl} alt="Garbage" className="w-16 h-16 rounded-xl object-cover bg-slate-100" />
                              ) : (
                                  <div className="w-16 h-16 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 text-xs font-bold text-center p-1">No Img</div>
                              )}
                              
                              <div className="flex-1">
                                  <p className="font-bold text-lg">{c.description}</p>
                                  <p className="text-sm text-slate-500 flex items-center gap-2 mt-1 flex-wrap">
                                      {new Date(c.timestamp).toLocaleDateString()} 
                                      <span className="w-1 h-1 bg-slate-300 rounded-full"></span>
                                      Risk: <span className={c.riskLevel === 'High' ? 'text-red-500 font-bold' : c.riskLevel === 'Medium' ? 'text-yellow-600 font-bold' : 'text-green-500 font-bold'}>{c.riskLevel}</span>
                                      {c.priorityScore && (
                                          <>
                                              <span className="w-1 h-1 bg-slate-300 rounded-full"></span>
                                              Priority: <strong>{c.priorityScore}/100</strong>
                                          </>
                                      )}
                                      {c.votes && (
                                          <>
                                              <span className="w-1 h-1 bg-slate-300 rounded-full"></span>
                                              <span className="bg-emerald-100 text-emerald-700 px-2 py-1 rounded-full text-xs font-bold flex items-center gap-1">
                                                  👍 {c.votes} {c.votes === 1 ? 'vote' : 'votes'}
                                              </span>
                                          </>
                                      )}
                                  </p>
                                  {c.alertTrigger && c.riskLevel === 'High' && (
                                      <span className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded mt-1 inline-block font-semibold">{c.alertTrigger}</span>
                                  )}
                              </div>
                          </div>
                          
                          <div className="flex gap-3 items-center">
                              <button 
                                  onClick={() => handleVote(c.id)}
                                  disabled={votedComplaints[c.id]}
                                  className={`px-4 py-2 rounded-lg font-bold transition-all flex items-center gap-2 whitespace-nowrap ${
                                      votedComplaints[c.id]
                                          ? 'bg-emerald-200 text-emerald-800 cursor-default'
                                          : 'bg-emerald-100 hover:bg-emerald-200 text-emerald-800 hover:scale-105'
                                  }`}
                              >
                                  👍 Vote {c.votes && <span className="bg-emerald-300/50 px-2 py-0.5 rounded-full text-xs font-bold">({c.votes})</span>}
                              </button>
                              
                              <span className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider ${
                                  c.status === 'Pending' ? 'bg-yellow-100 text-yellow-800' : 
                                  c.status === 'Resolved' ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'
                              }`}>
                                  {c.status}
                              </span>
                          </div>
                      </div>
                  ))}
               </div>
            </div>
        </div>
    );
};

const MapView = () => {
    const [complaints, setComplaints] = useState([]);
    const [filter, setFilter] = useState('All');
    
    useEffect(() => {
        fetch('http://localhost:5000/api/complaints')
            .then(res => res.json())
            .then(data => setComplaints(data))
            .catch(err => console.error(err));
    }, []);

    const center = [28.6139, 77.2090]; // Default New Delhi

    const getColor = (riskLevel) => {
        if (riskLevel === 'High') return '#ef4444'; // Red
        if (riskLevel === 'Medium') return '#eab308'; // Yellow
        return '#22c55e'; // Green
    }

    const filteredComplaints = complaints.filter(c => {
        if (filter === 'All') return true;
        const diffDays = (new Date() - new Date(c.timestamp)) / (1000 * 60 * 60 * 24);
        if (filter === 'Today') return diffDays <= 1;
        if (filter === 'Week') return diffDays <= 7;
        if (filter === 'Month') return diffDays <= 30;
        return true;
    });

    return (
        <div className="h-full flex flex-col relative w-full">
            <div className="p-4 absolute top-0 left-0 right-0 z-[1000] pointer-events-none">
                <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center bg-white/80 backdrop-blur-md px-6 py-4 rounded-2xl shadow-lg border border-white/20 pointer-events-auto gap-4">
                    <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-slate-800 to-slate-500">Live Heatmap & Black Spots</h1>
                    
                    <div className="flex gap-2 bg-slate-100 p-1 rounded-lg">
                        {['All', 'Today', 'Week', 'Month'].map(f => (
                            <button 
                                key={f}
                                onClick={() => setFilter(f)}
                                className={`px-4 py-1.5 text-sm font-semibold rounded-md transition-all ${filter === f ? 'bg-white shadow-sm text-brand' : 'text-slate-500 hover:text-slate-700'}`}
                            >
                                {f}
                            </button>
                        ))}
                    </div>

                    <div className="flex gap-4">
                        <span className="flex items-center gap-2 text-sm font-semibold"><div className="w-3 h-3 rounded-full bg-red-500 blur-[1px]"></div> High Risk</span>
                        <span className="flex items-center gap-2 text-sm font-semibold"><div className="w-3 h-3 rounded-full bg-yellow-500 blur-[1px]"></div> Medium</span>
                    </div>
                </div>
            </div>
            
            <div className="flex-1 w-full relative z-0">
                <MapContainer center={center} zoom={11} style={{ height: '100%', width: '100%', zIndex: 0 }}>
                    <TileLayer
                        url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
                        attribution='&copy; <a href="https://carto.com/">CARTO</a>'
                    />
                    {filteredComplaints.map(c => (
                        <React.Fragment key={c.id}>
                            <Circle 
                                center={[c.location.lat, c.location.lng]} 
                                radius={c.riskLevel === 'High' ? 800 : 400} 
                                pathOptions={{ 
                                    color: getColor(c.riskLevel), 
                                    fillColor: getColor(c.riskLevel), 
                                    fillOpacity: c.riskLevel === 'High' ? 0.6 : 0.4,
                                    weight: 0,
                                }} 
                            />
                            <Marker position={[c.location.lat, c.location.lng]}>
                                <Tooltip permanent direction="top" offset={[0, -20]} className="font-bold text-xs bg-white/90 px-2 py-1 rounded shadow-sm border border-slate-200 z-50">
                                    {c.description.length > 25 ? c.description.substring(0, 25) + '...' : c.description}
                                </Tooltip>
                                <Popup>
                                    <div className="w-48">
                                        {c.imageUrl && <img src={c.imageUrl} className="w-full h-24 object-cover rounded-lg mb-2" alt="spot" />}
                                        <p className="font-bold text-sm mb-1">{c.description}</p>
                                        <p className="text-xs flex flex-col gap-1 text-slate-500 mb-2">
                                            <span>Risk: <strong className="text-red-500">{c.riskLevel}</strong></span>
                                            <span>Priority: <strong>{c.priorityScore || 'N/A'}/100</strong></span>
                                            <span>Status: <strong>{c.status}</strong></span>
                                        </p>
                                    </div>
                                </Popup>
                            </Marker>
                        </React.Fragment>
                    ))}
                </MapContainer>
            </div>
        </div>
    );
};

const AddComplaint = () => {
    const [loading, setLoading] = useState(false);
    const [gps, setGps] = useState({ lat: 28.6139, lng: 77.2090 }); // Default to Delhi to make mock easy
    const [imagePreview, setImagePreview] = useState(null);
    const [imageFile, setImageFile] = useState(null);
    const [description, setDescription] = useState("");
    const [resultData, setResultData] = useState(null);
    const [nearbyPlaces, setNearbyPlaces] = useState([]);
    const [selectedPlace, setSelectedPlace] = useState("");
    const [nearbyComplaints, setNearbyComplaints] = useState([]);
    const [votingData, setVotingData] = useState(null);

    const fetchPlaces = async (lat, lng) => {
        try {
            const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`);
            const data = await res.json();
            if (data && data.address) {
                const places = [
                    data.address.amenity,
                    data.address.road,
                    data.address.suburb,
                    data.address.neighbourhood,
                    data.address.city_district,
                    data.address.city || data.address.town || data.address.village
                ].filter(Boolean);
                const uniquePlaces = [...new Set(places)];
                setNearbyPlaces(uniquePlaces);
                if(uniquePlaces.length > 0) setSelectedPlace(uniquePlaces[0]);
            }
        } catch (e) {
            console.error("Geocoding failed", e);
        }
    };

    const checkNearbyComplaints = async (lat, lng) => {
        try {
            const response = await fetch("http://localhost:5000/api/complaints/check-nearby", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ lat, lng })
            });
            const data = await response.json();
            setNearbyComplaints(data.nearby || []);
            return data;
        } catch (error) {
            console.error("Error checking nearby complaints:", error);
            return { hasDuplicate: false, nearby: [] };
        }
    };

    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setImageFile(file);
            setImagePreview(URL.createObjectURL(file));
        }
    };

    const handleCaptureGps = () => {
        if ("geolocation" in navigator) {
            navigator.geolocation.getCurrentPosition(position => {
                const newLat = position.coords.latitude;
                const newLng = position.coords.longitude;
                setGps({ lat: newLat, lng: newLng });
                fetchPlaces(newLat, newLng);
                checkNearbyComplaints(newLat, newLng);
            }, () => {
                fetchPlaces(gps.lat, gps.lng);
                checkNearbyComplaints(gps.lat, gps.lng);
            });
        }
    }

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!gps) {
            alert("Please capture your GPS location first.");
            return;
        }

        setLoading(true);

        const formData = new FormData();
        if (imageFile) formData.append("image", imageFile);
        formData.append("lat", gps.lat);
        formData.append("lng", gps.lng);
        const finalDesc = selectedPlace ? `[Location: ${selectedPlace}] ${description}` : description;
        formData.append("description", finalDesc);
        formData.append("userId", "admin");

        try {
            const response = await fetch("http://localhost:5000/api/complaints", {
                method: "POST",
                body: formData,
            });

            if (response.ok) {
                const data = await response.json();
                setResultData(data);
                setImagePreview(null);
                setImageFile(null);
                setDescription("");
            } else {
                alert("Failed to submit complaint.");
            }
        } catch (error) {
            console.error(error);
            alert("Server connection failed.");
        } finally {
            setLoading(false);
        }
    }

    const handleVote = async (complaintId) => {
        try {
            const response = await fetch(`http://localhost:5000/api/complaints/${complaintId}/vote`, {
                method: "POST",
                headers: { "Content-Type": "application/json" }
            });

            if (response.ok) {
                const data = await response.json();
                setVotingData(data);
                setNearbyComplaints(nearbyComplaints.map(c => c.id === complaintId ? { ...c, votes: data.votes } : c));
                setTimeout(() => setVotingData(null), 3000);
            } else {
                alert("Failed to record vote.");
            }
        } catch (error) {
            console.error(error);
            alert("Server connection failed.");
        }
    }

    return (
        <div className="p-6 max-w-2xl mx-auto py-12">
            <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-brand to-emerald-800 mb-8 text-center">Report Garbage Hotspot</h1>
            
            {votingData && (
                <div className="mb-6 p-6 rounded-2xl shadow-lg border bg-emerald-50 border-emerald-300 flex gap-4 items-center">
                    <CheckCircle size={32} className="text-emerald-600" />
                    <div>
                        <h2 className="font-bold text-emerald-800">{votingData.message}</h2>
                        <p className="text-sm text-emerald-700">Total votes: <strong>{votingData.votes}</strong></p>
                    </div>
                </div>
            )}

            {nearbyComplaints.length > 0 && !votingData && !resultData && (
                <div className="mb-6 p-6 rounded-2xl shadow-lg border border-blue-200 bg-blue-50">
                    <h2 className="text-xl font-bold text-blue-900 mb-4 flex items-center gap-2">
                        <AlertTriangle size={24} className="text-blue-600" />
                        Found Existing Reports Nearby!
                    </h2>
                    <p className="text-blue-800 mb-4 text-sm">Instead of creating a duplicate, please vote for the existing report(s) to confirm you've observed the same spot:</p>
                    
                    <div className="space-y-3">
                        {nearbyComplaints.map(complaint => (
                            <div key={complaint.id} className="bg-white p-4 rounded-xl border border-blue-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                                <div className="flex gap-3 flex-1">
                                    {complaint.imageUrl && (
                                        <img src={complaint.imageUrl} alt="Spot" className="w-16 h-16 rounded-lg object-cover" />
                                    )}
                                    <div>
                                        <p className="font-bold text-blue-900">{complaint.description}</p>
                                        <p className="text-sm text-blue-700 mt-1">
                                            Risk: <span className={`font-bold ${complaint.riskLevel === 'High' ? 'text-red-600' : 'text-yellow-600'}`}>{complaint.riskLevel}</span>
                                            {complaint.votes && <span> • Votes: <strong>{complaint.votes}</strong></span>}
                                        </p>
                                    </div>
                                </div>
                                <button 
                                    onClick={() => handleVote(complaint.id)}
                                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition-colors whitespace-nowrap"
                                >
                                    👍 Vote ({complaint.votes || 0})
                                </button>
                            </div>
                        ))}
                    </div>
                    
                    <div className="mt-4 p-3 bg-blue-100 rounded-lg text-sm text-blue-800">
                        <strong>💡 Tip:</strong> Multiple votes on the same spot help authorities prioritize cleanup efforts faster!
                    </div>
                </div>
            )}
            
            {resultData && (
                <div className={`mb-6 p-6 rounded-2xl shadow-lg border text-white ${resultData.riskLevel === 'High' ? 'bg-red-600 border-red-700' : 'bg-emerald-600 border-emerald-700'}`}>
                    <div className="flex items-center gap-4 mb-4">
                        <CheckCircle size={32} />
                        <h2 className="text-2xl font-bold">Report Submitted Successfully</h2>
                    </div>
                    <div className="bg-white/20 p-4 rounded-xl flex justify-between items-center mb-4">
                        <div>
                            <p className="text-sm font-semibold opacity-90">AI Priority Score</p>
                            <p className="text-4xl font-black">{resultData.priorityScore}<span className="text-lg">/100</span></p>
                        </div>
                        <div className="text-right">
                            <p className="text-sm font-semibold opacity-90">Risk Level</p>
                            <p className="text-2xl font-bold">{resultData.riskLevel}</p>
                        </div>
                    </div>
                    {resultData.confidence && (
                        <p className="text-sm text-white/80 font-semibold mb-4 bg-black/20 p-2 rounded-lg inline-block">ML Confidence: {(resultData.confidence * 100).toFixed(0)}% (Boosted by Image)</p>
                    )}
                    <p className="mt-2 font-semibold text-lg bg-white/10 p-3 rounded-lg text-center">
                        Status: {resultData.alertTrigger}
                    </p>
                    <button onClick={() => { setResultData(null); setNearbyComplaints([]); }} className="mt-6 w-full bg-slate-900/40 hover:bg-slate-900/60 text-white font-bold py-3 rounded-lg transition-colors">
                        Report Another
                    </button>
                </div>
            )}

            {!resultData && (
                <form onSubmit={handleSubmit} className="bg-white dark:bg-slate-800 p-8 rounded-3xl shadow-lg border border-slate-100 flex flex-col gap-6">
                    <div>
                       <label className="block text-sm font-semibold mb-2">Upload Image (Boosts ML Confidence)</label>
                       <label className="border-2 border-dashed border-slate-300 rounded-2xl p-8 flex flex-col items-center justify-center text-slate-500 hover:bg-slate-50 transition-colors cursor-pointer overflow-hidden relative">
                           {imagePreview ? (
                               <img src={imagePreview} alt="Preview" className="absolute inset-0 w-full h-full object-cover" />
                           ) : (
                               <>
                                   <Camera size={32} className="mb-2" />
                                   <p className="font-medium text-sm">Click to capture or upload photo</p>
                               </>
                           )}
                           <input type="file" accept="image/*" capture="environment" className="hidden" onChange={handleImageChange} />
                       </label>
                    </div>

                    <div>
                       <label className="block text-sm font-semibold mb-2">Nearby Location</label>
                       <div className="flex gap-4">
                           {nearbyPlaces.length > 0 ? (
                               <select 
                                   value={selectedPlace} 
                                   onChange={(e) => setSelectedPlace(e.target.value)}
                                   className="flex-1 px-4 py-3 bg-slate-100 rounded-xl text-sm font-semibold focus:ring-2 focus:ring-brand focus:outline-none"
                               >
                                   {nearbyPlaces.map(place => (
                                       <option key={place} value={place}>{place}</option>
                                   ))}
                               </select>
                           ) : (
                               <input 
                                 type="text" 
                                 disabled 
                                 value={gps ? `Lat: ${gps.lat.toFixed(4)}, Lng: ${gps.lng.toFixed(4)}` : "No GPS acquired yet"}
                                 className="flex-1 px-4 py-3 bg-slate-100 rounded-xl text-sm font-mono border-transparent"
                               />
                           )}
                           <button 
                             type="button" 
                             onClick={handleCaptureGps}
                             className="px-6 py-3 bg-emerald-100 text-emerald-700 font-bold rounded-xl flex items-center gap-2 hover:bg-emerald-200"
                           >
                               <Navigation size={18} />
                               Get Location
                           </button>
                       </div>
                    </div>

                    <div>
                        <label className="block text-sm font-semibold mb-2">Description</label>
                        <textarea 
                            required 
                            rows="4" 
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Provide details about the garbage spot..."
                            className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand focus:outline-none"
                        ></textarea>
                    </div>

                    <hr className="border-slate-100 my-2" />

                    <button 
                        disabled={loading}
                        type="submit" 
                        className="w-full bg-slate-900 text-white font-bold py-4 rounded-xl flex justify-center items-center gap-2 hover:bg-slate-800 transition-colors shadow-md hover:shadow-xl hover:-translate-y-0.5 transform duration-200"
                    >
                        {loading ? "Processing AI Analysis..." : "Submit Complaint"}
                    </button>
                </form>
            )}
        </div>
    );
};

const ClusterItem = ({ cluster, index }) => {
    const [locationName, setLocationName] = useState('Fetching location...');
    const [alertStatus, setAlertStatus] = useState('');
    const [municipalInfo, setMunicipalInfo] = useState(null);
    const [loadingMunicipal, setLoadingMunicipal] = useState(false);

    useEffect(() => {
        fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${cluster.center.lat}&lon=${cluster.center.lng}&zoom=18&addressdetails=1`)
            .then(res => res.json())
            .then(data => {
                if (data && data.address) {
                    const place = data.address.suburb || data.address.neighbourhood || data.address.city_district || data.address.city || "Unknown Location";
                    setLocationName(place);
                } else {
                    setLocationName(`Lat: ${cluster.center.lat.toFixed(4)}, Lng: ${cluster.center.lng.toFixed(4)}`);
                }
            })
            .catch(() => setLocationName(`Lat: ${cluster.center.lat.toFixed(4)}, Lng: ${cluster.center.lng.toFixed(4)}`));
    }, [cluster.center.lat, cluster.center.lng]);

    const fetchMunicipalOffice = async (city) => {
        setMunicipalInfo(null);
        setLoadingMunicipal(true);
        try {
            // Try common local authority name first
            const queries = [
                `Bruhat Bengaluru Mahanagara Palike ${city}`,
                `${city} municipal corporation`,
                `${city} municipal office`
            ];

            let found = null;
            for (const q of queries) {
                const url = `https://nominatim.openstreetmap.org/search.php?q=${encodeURIComponent(q)}&format=jsonv2&addressdetails=1&extratags=1&limit=1`;
                const res = await fetch(url, { headers: { 'Accept-Language': 'en' } });
                const arr = await res.json();
                if (arr && arr.length > 0) {
                    found = arr[0];
                    break;
                }
            }

            if (!found) {
                setMunicipalInfo({ error: 'No official municipal office found via OpenStreetMap for this city.' });
            } else {
                setMunicipalInfo({
                    name: found.display_name,
                    lat: found.lat,
                    lon: found.lon,
                    phone: (found.extratags && (found.extratags.phone || found.extratags['contact:phone'])) ? (found.extratags.phone || found.extratags['contact:phone']) : null,
                    website: (found.extratags && (found.extratags.website || found.extratags.url)) ? (found.extratags.website || found.extratags.url) : null,
                    raw: found
                });
            }
        } catch (e) {
            setMunicipalInfo({ error: 'Lookup failed' });
        } finally {
            setLoadingMunicipal(false);
        }
    };

    const triggerCall = () => {
        window.location.href = `tel:+919876543210`;
        setAlertStatus('Dispatched! ✅');
    };

    const triggerMessage = () => {
        const text = encodeURIComponent(
            `URGENT: High Risk Garbage Cluster at ${locationName}\n` +
            `Coordinates: Lat ${cluster.center.lat.toFixed(4)}, Lng ${cluster.center.lng.toFixed(4)}\n` +
            `AI Suggested Action: ${cluster.suggested_action}`
        );
        window.open(`https://wa.me/919876543210?text=${text}`, '_blank');
        setAlertStatus('Dispatched! ✅');
    };

    const executePlan = async () => {
        setAlertStatus('Sending...');
        try {
            const response = await fetch('http://localhost:5000/api/admin/alert', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    clusterId: cluster.cluster_id,
                    location: locationName,
                    action: cluster.suggested_action,
                    complaintsCount: cluster.count
                })
            });
            if (response.ok) {
                setAlertStatus('options');
            } else {
                setAlertStatus('Failed');
            }
        } catch(e) {
            setAlertStatus('Failed');
        }
    };

    return (
        <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:shadow-md transition-shadow">
            <div className="flex items-center gap-6">
                <div className="w-16 h-16 rounded-full bg-red-100 text-red-600 flex items-center justify-center font-black text-2xl">
                    #{index+1}
                </div>
                <div>
                    <h3 className="font-bold text-xl mb-1">Cluster {cluster.cluster_id}</h3>
                    <p className="text-slate-500 font-medium text-sm flex items-center gap-2">
                        <Map size={14} /> {locationName}
                    </p>
                    <div className="mt-2 flex gap-3">
                        <span className="bg-slate-100 px-3 py-1 rounded-full text-xs font-bold text-slate-600">
                            {cluster.count} Complaints
                        </span>
                        <span className="bg-indigo-50 px-3 py-1 rounded-full text-xs font-bold text-indigo-700">
                            High Risk Area
                        </span>
                    </div>
                </div>
            </div>
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 min-w-[250px]">
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">AI Suggested Action</h4>
                <p className="font-bold text-indigo-700 text-lg">{cluster.suggested_action}</p>
                
                {alertStatus === 'options' ? (
                    <div className="mt-3 flex gap-2">
                        <button onClick={triggerCall} className="flex-1 bg-green-500 text-white font-bold py-2 rounded-lg text-sm hover:bg-green-600 transition flex items-center justify-center gap-1 shadow-sm">
                            📞 Call
                        </button>
                        <button onClick={triggerMessage} className="flex-1 bg-blue-500 text-white font-bold py-2 rounded-lg text-sm hover:bg-blue-600 transition flex items-center justify-center gap-1 shadow-sm">
                            💬 Message
                        </button>
                    </div>
                ) : (
                    <button 
                        onClick={executePlan}
                        disabled={alertStatus === 'Sending...' || alertStatus === 'Dispatched! ✅'}
                        className={`mt-3 w-full font-bold py-2 rounded-lg text-sm transition shadow-sm ${
                            alertStatus === 'Dispatched! ✅' ? 'bg-emerald-500 text-white' : 
                            'bg-indigo-600 text-white hover:bg-indigo-700'
                        }`}
                    >
                        {alertStatus || 'Execute Plan'}
                    </button>
                )}
                {/* Municipal office quick actions for recognized cities (e.g., Bengaluru) */}
                <div className="mt-4">
                    {loadingMunicipal ? (
                        <div className="text-sm text-slate-500">Looking up municipal office...</div>
                    ) : municipalInfo && municipalInfo.error ? (
                        <div className="text-sm text-amber-600">{municipalInfo.error}</div>
                    ) : municipalInfo ? (
                        <div className="mt-3 p-3 bg-white rounded-lg border border-slate-100">
                            <h4 className="font-bold">Official Office</h4>
                            <p className="text-sm text-slate-600 mb-2">{municipalInfo.name}</p>
                            {municipalInfo.raw && municipalInfo.raw.address && (
                                (() => {
                                    const a = municipalInfo.raw.address;
                                    const parts = [a.house_number, a.road || a.pedestrian || a.cycleway, a.suburb, a.city_district, a.city || a.town || a.village, a.state, a.postcode, a.country].filter(Boolean);
                                    const addressLine = parts.join(', ');
                                    return <p className="text-sm text-slate-700 mb-3">{addressLine}</p>;
                                })()
                            )}
                            <div className="flex gap-2">
                                {municipalInfo.phone && (
                                    <a href={`tel:${municipalInfo.phone}`} className="flex-1 bg-emerald-500 text-white py-2 rounded-lg text-center">Call: {municipalInfo.phone}</a>
                                )}
                                <a href={`https://www.google.com/maps/search/?api=1&query=${municipalInfo.lat},${municipalInfo.lon}`} target="_blank" rel="noreferrer" className="flex-1 bg-slate-800 text-white py-2 rounded-lg text-center">Open Map</a>
                                {municipalInfo.website && (
                                    <a href={municipalInfo.website} target="_blank" rel="noreferrer" className="flex-1 bg-blue-600 text-white py-2 rounded-lg text-center">Website</a>
                                )}
                            </div>
                        </div>
                    ) : (
                        <div className="mt-3 flex gap-2">
                            <button onClick={() => fetchMunicipalOffice(locationName)} className="flex-1 bg-indigo-600 text-white py-2 rounded-lg">Find Municipal Office</button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

const MunicipalServicesSearch = () => {
    const [searchCity, setSearchCity] = useState('Bengaluru');
    const [municipalInfo, setMunicipalInfo] = useState(null);
    const [loadingMunicipal, setLoadingMunicipal] = useState(false);

    const fetchMunicipalOffice = async (city) => {
        setMunicipalInfo(null);
        setLoadingMunicipal(true);
        try {
            const queries = [
                `Bruhat Bengaluru Mahanagara Palike ${city}`,
                `${city} municipal corporation`,
                `${city} municipal office`
            ];

            let found = null;
            for (const q of queries) {
                const url = `https://nominatim.openstreetmap.org/search.php?q=${encodeURIComponent(q)}&format=jsonv2&addressdetails=1&extratags=1&limit=1`;
                const res = await fetch(url, { headers: { 'Accept-Language': 'en' } });
                const arr = await res.json();
                if (arr && arr.length > 0) {
                    found = arr[0];
                    break;
                }
            }

            if (!found) {
                setMunicipalInfo({ error: `No official municipal office found for "${city}". Try another city name.` });
            } else {
                setMunicipalInfo({
                    name: found.display_name,
                    lat: found.lat,
                    lon: found.lon,
                    phone: (found.extratags && (found.extratags.phone || found.extratags['contact:phone'])) ? (found.extratags.phone || found.extratags['contact:phone']) : null,
                    website: (found.extratags && (found.extratags.website || found.extratags.url)) ? (found.extratags.website || found.extratags.url) : null,
                    raw: found
                });
            }
        } catch (e) {
            setMunicipalInfo({ error: 'Lookup failed. Please try again.' });
        } finally {
            setLoadingMunicipal(false);
        }
    };

    return (
        <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 p-6 mb-8">
            <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                <MapPin size={24} className="text-emerald-600" />
                🏛️ Municipal Services Lookup
            </h3>
            <p className="text-sm text-slate-600 mb-4">Search for any city's official municipal office details</p>
            
            <div className="flex gap-3 mb-4">
                <input
                    type="text"
                    value={searchCity}
                    onChange={(e) => setSearchCity(e.target.value)}
                    placeholder="Enter city name (e.g., Bengaluru, Delhi, Mumbai)"
                    className="flex-1 px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
                <button
                    onClick={() => fetchMunicipalOffice(searchCity)}
                    disabled={loadingMunicipal}
                    className="px-6 py-2 bg-emerald-600 text-white font-bold rounded-lg hover:bg-emerald-700 transition disabled:opacity-50"
                >
                    {loadingMunicipal ? 'Searching...' : 'Search'}
                </button>
            </div>

            {municipalInfo && municipalInfo.error && (
                <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg text-amber-700">
                    {municipalInfo.error}
                </div>
            )}

            {municipalInfo && !municipalInfo.error && (
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg">
                    <h4 className="font-bold text-emerald-900 mb-2">Found: {municipalInfo.name}</h4>
                    {municipalInfo.raw && municipalInfo.raw.address && (
                        (() => {
                            const a = municipalInfo.raw.address;
                            const parts = [a.house_number, a.road || a.pedestrian || a.cycleway, a.suburb, a.city_district, a.city || a.town || a.village, a.state, a.postcode, a.country].filter(Boolean);
                            const addressLine = parts.join(', ');
                            return <p className="text-sm text-emerald-800 mb-3"><strong>📍 Address:</strong> {addressLine}</p>;
                        })()
                    )}
                    <div className="flex gap-2 flex-wrap">
                        {municipalInfo.phone && (
                            <a href={`tel:${municipalInfo.phone}`} className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm font-bold">
                                📞 Call: {municipalInfo.phone}
                            </a>
                        )}
                        <a href={`https://www.google.com/maps/search/?api=1&query=${municipalInfo.lat},${municipalInfo.lon}`} target="_blank" rel="noreferrer" className="px-4 py-2 bg-slate-600 text-white rounded-lg hover:bg-slate-700 text-sm font-bold">
                            🗺️ Open Map
                        </a>
                        {municipalInfo.website && (
                            <a href={municipalInfo.website} target="_blank" rel="noreferrer" className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-bold">
                                🌐 Website
                            </a>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

const AdminPanel = () => {
    const [data, setData] = useState(null);

    useEffect(() => {
        fetch('http://localhost:5000/api/admin/dashboard')
            .then(res => res.json())
            .then(d => setData(d))
            .catch(err => console.error(err));
    }, []);

    return (
        <div className="p-6 max-w-7xl mx-auto space-y-8 pb-20">
            <div className="flex justify-between items-center bg-indigo-900 text-white p-8 rounded-3xl shadow-lg relative overflow-hidden">
                <div className="z-10 relative">
                    <h1 className="text-3xl font-bold mb-2">Decision Support System</h1>
                    <p className="text-indigo-200">AI-driven insights for automated waste management planning.</p>
                </div>
                <TrendingUp size={120} className="absolute -right-10 -bottom-10 opacity-20" />
            </div>

            <MunicipalServicesSearch />

            {data && (
                <>
                    <h2 className="text-2xl font-bold flex items-center gap-2 mt-8"><Map className="text-indigo-600" /> Automated Black Spot Clusters (K-Means)</h2>
                    <div className="grid grid-cols-1 gap-6">
                        {data.topClusters && data.topClusters.length > 0 ? data.topClusters.map((cluster, i) => (
                            <ClusterItem key={i} cluster={cluster} index={i} />
                        )) : (
                            <div className="text-center p-10 bg-white rounded-2xl border border-dashed border-slate-300">
                                <p className="text-slate-500 font-semibold mb-2">Not enough data points yet for clustering.</p>
                                <p className="text-sm text-slate-400">Need at least 3 reported complaints to compute KMeans centers.</p>
                            </div>
                        )}
                    </div>
                </>
            )}
        </div>
    );
};

const NavLinkItem = ({ to, icon, label }) => {
    const location = useLocation();
    const isActive = location.pathname === to;
    
    return (
        <Link to={to} className={`flex items-center gap-4 px-4 py-4 rounded-2xl font-bold transition-all ${isActive ? 'bg-brand text-white shadow-md' : 'text-slate-600 hover:bg-slate-50 hover:text-brand'}`}>
            {icon}
            {label}
        </Link>
    );
};


function App() {
  return (
    <Router>
        <div className="flex h-screen bg-slate-50/50 dark:bg-slate-900 text-slate-900 dark:text-white font-sans">
            <aside className="w-72 bg-white dark:bg-slate-800 border-r border-slate-200 shadow-sm flex flex-col z-10 relative">
                <div className="p-8 border-b border-slate-100 dark:border-slate-700 flex justify-center items-center flex-col gap-2">
                    <div className="w-16 h-16 bg-brand/10 text-brand rounded-2xl flex items-center justify-center">
                        <Trash2 size={32} />
                    </div>
                    <h1 className="text-2xl font-extrabold text-slate-800 tracking-tight text-center">
                        Eco<span className="text-brand">Track</span>
                    </h1>
                    <p className="text-xs font-bold text-slate-400 tracking-widest uppercase mb-1">Smart City Waste Mgmt</p>
                    <span className="bg-indigo-100 text-indigo-700 text-[10px] font-black uppercase px-2 py-0.5 rounded-full">AI Powered</span>
                </div>
                <nav className="flex-1 p-6 space-y-3">
                    <NavLinkItem to="/" icon={<LayoutDashboard size={22} />} label="Overview" />
                    <NavLinkItem to="/map" icon={<Map size={22} />} label="Live Heatmap" />
                    <NavLinkItem to="/admin" icon={<TrendingUp size={22} />} label="DSS Admin Panel" />
                    
                    <div className="pt-6 mt-6 border-t border-slate-100">
                        <Link to="/report" className="flex items-center gap-4 px-4 py-4 rounded-2xl text-blue-600 bg-blue-50 hover:bg-blue-100 font-bold transition-all shadow-sm">
                            <PlusCircle size={22} />
                            New Report
                        </Link>
                    </div>
                </nav>
            </aside>

            <main className="flex-1 overflow-y-auto relative">
                <Routes>
                    <Route path="/" element={<Dashboard />} />
                    <Route path="/map" element={<MapView />} />
                    <Route path="/admin" element={<AdminPortal />} />
                    <Route path="/report" element={<AddComplaint />} />
                </Routes>
                <ChatBot />
            </main>
        </div>
    </Router>
  );
}

export default App;
