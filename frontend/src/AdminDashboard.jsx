import React, { useState, useEffect } from 'react';
import { BarChart3, AlertTriangle, TrendingUp, MapPin, Users, Send, LogOut, CheckCircle, Clock, Zap, MessageSquare } from 'lucide-react';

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
        <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 p-6 mb-6">
            <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                <MapPin size={24} className="text-emerald-600" />
                🏛️ Municipal Services Lookup
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">Search for any city's official municipal office details</p>
            
            <div className="flex gap-3 mb-4">
                <input
                    type="text"
                    value={searchCity}
                    onChange={(e) => setSearchCity(e.target.value)}
                    placeholder="Enter city name (e.g., Bengaluru, Delhi, Mumbai)"
                    className="flex-1 px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-slate-50 dark:bg-slate-900 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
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
                <div className="p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg text-amber-700 dark:text-amber-300">
                    {municipalInfo.error}
                </div>
            )}

            {municipalInfo && !municipalInfo.error && (
                <div className="p-4 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-lg">
                    <h4 className="font-bold text-emerald-900 dark:text-emerald-100 mb-2">Found: {municipalInfo.name}</h4>
                    {municipalInfo.raw && municipalInfo.raw.address && (
                        (() => {
                            const a = municipalInfo.raw.address;
                            const parts = [a.house_number, a.road || a.pedestrian || a.cycleway, a.suburb, a.city_district, a.city || a.town || a.village, a.state, a.postcode, a.country].filter(Boolean);
                            const addressLine = parts.join(', ');
                            return <p className="text-sm text-emerald-800 dark:text-emerald-200 mb-3"><strong>📍 Address:</strong> {addressLine}</p>;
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


const AdminDashboard = ({ adminData, onLogout }) => {
    const [dashboard, setDashboard] = useState(null);
    const [loading, setLoading] = useState(true);
    const [selectedTab, setSelectedTab] = useState('overview');
    const [activeAlert, setActiveAlert] = useState(null);

    useEffect(() => {
        fetchDashboard();
        const interval = setInterval(fetchDashboard, 30000); // Refresh every 30s
        return () => clearInterval(interval);
    }, []);

    const fetchDashboard = async () => {
        try {
            const token = localStorage.getItem('adminToken');
            const response = await fetch('http://localhost:5000/api/admin/protected-dashboard', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await response.json();
            setDashboard(data);
        } catch (error) {
            console.error('Dashboard fetch error:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSendAlert = async (clusterId, location) => {
        try {
            const token = localStorage.getItem('adminToken');
            const response = await fetch('http://localhost:5000/api/admin/send-alert', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    clusterId,
                    location,
                    complaints_count: dashboard.summary.high_risk
                })
            });
            const data = await response.json();
            if (data.success) {
                setActiveAlert(data.alert_id);
                setTimeout(() => setActiveAlert(null), 3000);
            }
        } catch (error) {
            console.error('Alert error:', error);
        }
    };

    const handleUpdateStatus = async (complaintId, newStatus) => {
        try {
            const token = localStorage.getItem('adminToken');
            await fetch(`http://localhost:5000/api/admin/complaints/${complaintId}/status`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ status: newStatus })
            });
            fetchDashboard();
        } catch (error) {
            console.error('Update status error:', error);
        }
    };

    if (loading) {
        return <div className="p-8 text-center">Loading admin dashboard...</div>;
    }

    if (!dashboard) {
        return <div className="p-8 text-red-600">Failed to load dashboard</div>;
    }

    const { summary, recommendations, alerts, top_complaints } = dashboard;

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
            {/* Header */}
            <div className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 sticky top-0 z-40">
                <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">EcoTrack Admin Dashboard</h1>
                        <p className="text-sm text-slate-500">Real-time waste management system</p>
                    </div>
                    <button
                        onClick={onLogout}
                        className="px-4 py-2 bg-red-100 hover:bg-red-200 text-red-700 rounded-lg font-bold flex items-center gap-2 transition-colors"
                    >
                        <LogOut size={18} />
                        Logout
                    </button>
                </div>
            </div>

            <div className="max-w-7xl mx-auto p-6 space-y-6">
                {/* Summary Cards */}
                <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                    <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-200 dark:border-slate-700">
                        <p className="text-slate-500 dark:text-slate-400 text-sm font-semibold">Total Reports</p>
                        <p className="text-4xl font-bold text-slate-900 dark:text-white mt-2">{summary.total}</p>
                    </div>
                    <div className="bg-yellow-50 dark:bg-yellow-900/20 rounded-2xl p-6 border border-yellow-200 dark:border-yellow-800">
                        <p className="text-yellow-700 dark:text-yellow-300 text-sm font-semibold">Pending</p>
                        <p className="text-4xl font-bold text-yellow-600 dark:text-yellow-300 mt-2">{summary.pending}</p>
                    </div>
                    <div className="bg-blue-50 dark:bg-blue-900/20 rounded-2xl p-6 border border-blue-200 dark:border-blue-800">
                        <p className="text-blue-700 dark:text-blue-300 text-sm font-semibold">In Progress</p>
                        <p className="text-4xl font-bold text-blue-600 dark:text-blue-300 mt-2">{summary.in_progress}</p>
                    </div>
                    <div className="bg-green-50 dark:bg-green-900/20 rounded-2xl p-6 border border-green-200 dark:border-green-800">
                        <p className="text-green-700 dark:text-green-300 text-sm font-semibold">Resolved</p>
                        <p className="text-4xl font-bold text-green-600 dark:text-green-300 mt-2">{summary.resolved}</p>
                    </div>
                    <div className="bg-red-50 dark:bg-red-900/20 rounded-2xl p-6 border border-red-200 dark:border-red-800">
                        <p className="text-red-700 dark:text-red-300 text-sm font-semibold">🚨 High Risk</p>
                        <p className="text-4xl font-bold text-red-600 dark:text-red-300 mt-2">{summary.high_risk}</p>
                    </div>
                </div>

                {/* Municipal Services Search */}
                <MunicipalServicesSearch />

                {/* Tabs */}
                <div className="flex gap-2 border-b border-slate-200 dark:border-slate-700">
                    {['overview', 'recommendations', 'alerts', 'complaints'].map(tab => (
                        <button
                            key={tab}
                            onClick={() => setSelectedTab(tab)}
                            className={`px-4 py-3 font-bold capitalize transition-colors border-b-2 ${
                                selectedTab === tab
                                    ? 'border-brand text-brand'
                                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-300'
                            }`}
                        >
                            {tab === 'overview' && <BarChart3 className="inline mr-2" size={18} />}
                            {tab === 'recommendations' && <TrendingUp className="inline mr-2" size={18} />}
                            {tab === 'alerts' && <AlertTriangle className="inline mr-2" size={18} />}
                            {tab === 'complaints' && <MessageSquare className="inline mr-2" size={18} />}
                            {tab}
                        </button>
                    ))}
                </div>

                {/* Content */}
                {selectedTab === 'overview' && (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-200 dark:border-slate-700">
                            <h2 className="text-xl font-bold mb-4">System Status</h2>
                            <div className="space-y-3">
                                <div className="flex justify-between items-center p-3 bg-emerald-50 dark:bg-emerald-900/20 rounded-lg">
                                    <span className="font-semibold">ML Service</span>
                                    <span className="bg-emerald-500 text-white px-3 py-1 rounded-full text-xs font-bold">✓ Online</span>
                                </div>
                                <div className="flex justify-between items-center p-3 bg-emerald-50 dark:bg-emerald-900/20 rounded-lg">
                                    <span className="font-semibold">Database</span>
                                    <span className="bg-emerald-500 text-white px-3 py-1 rounded-full text-xs font-bold">✓ Connected</span>
                                </div>
                                <div className="flex justify-between items-center p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                                    <span className="font-semibold">Models Active</span>
                                    <span className="bg-blue-500 text-white px-3 py-1 rounded-full text-xs font-bold">RF, LR, DT</span>
                                </div>
                            </div>
                        </div>

                        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-200 dark:border-slate-700">
                            <h2 className="text-xl font-bold mb-4">Key Metrics</h2>
                            <div className="space-y-3">
                                <div className="flex items-center gap-3">
                                    <Zap className="text-brand" size={20} />
                                    <div>
                                        <p className="text-sm text-slate-500">Avg Priority Score</p>
                                        <p className="font-bold text-lg">65/100</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                    <TrendingUp className="text-brand" size={20} />
                                    <div>
                                        <p className="text-sm text-slate-500">Resolution Rate</p>
                                        <p className="font-bold text-lg">{summary.total > 0 ? Math.round((summary.resolved / summary.total) * 100) : 0}%</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                    <Users className="text-brand" size={20} />
                                    <div>
                                        <p className="text-sm text-slate-500">Community Votes</p>
                                        <p className="font-bold text-lg">{top_complaints.reduce((sum, c) => sum + (c.votes || 1), 0)}</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {selectedTab === 'recommendations' && (
                    <div className="space-y-4">
                        {recommendations.length > 0 ? recommendations.map((rec, idx) => (
                            <div key={idx} className={`p-6 rounded-2xl border ${
                                rec.priority === 'Critical' ? 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800' :
                                rec.priority === 'High' ? 'bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-800' :
                                'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800'
                            }`}>
                                <div className="flex justify-between items-start mb-3">
                                    <div>
                                        <h3 className="font-bold text-lg">{rec.recommendation.split('.')[0]}</h3>
                                        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{rec.location}</p>
                                    </div>
                                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                                        rec.priority === 'Critical' ? 'bg-red-500 text-white' :
                                        rec.priority === 'High' ? 'bg-orange-500 text-white' :
                                        'bg-yellow-500 text-white'
                                    }`}>{rec.priority}</span>
                                </div>
                                <div className="grid grid-cols-3 gap-4 mb-4 text-sm">
                                    <div><span className="font-semibold">Spots:</span> {rec.spots_in_area}</div>
                                    <div><span className="font-semibold">High Risk:</span> {rec.high_risk_spots}</div>
                                    <div><span className="font-semibold">Severity:</span> {rec.estimated_severity.toFixed(0)}/100</div>
                                </div>
                                <button
                                    onClick={() => handleSendAlert(rec.cluster_id, rec.location)}
                                    className="w-full bg-brand hover:bg-brand/90 text-white font-bold py-2 rounded-lg flex items-center justify-center gap-2 transition-colors"
                                >
                                    <Send size={18} />
                                    Send Alert to Municipality
                                </button>
                                {activeAlert === rec.cluster_id && <p className="text-xs text-green-600 mt-2">✓ Alert sent successfully</p>}
                            </div>
                        )) : <p className="text-slate-500">No recommendations at this time</p>}
                    </div>
                )}

                {selectedTab === 'alerts' && (
                    <div className="space-y-4">
                        {alerts.length > 0 ? alerts.map((alert, idx) => (
                            <div key={idx} className="bg-white dark:bg-slate-800 p-6 rounded-2xl border-l-4 border-red-500">
                                <div className="flex justify-between items-start">
                                    <div className="flex-1">
                                        <h3 className="font-bold text-lg text-red-600">{alert.description}</h3>
                                        <p className="text-sm text-slate-500 mt-1">📍 Lat: {alert.location.lat.toFixed(4)}, Lng: {alert.location.lng.toFixed(4)}</p>
                                        <p className="text-sm text-slate-500">Priority: {alert.priority}/100 | Votes: {alert.votes}</p>
                                    </div>
                                    <span className="bg-red-100 text-red-700 px-3 py-1 rounded-full text-xs font-bold">URGENT</span>
                                </div>
                            </div>
                        )) : <p className="text-slate-500">No active alerts</p>}
                    </div>
                )}

                {selectedTab === 'complaints' && (
                    <div className="space-y-4">
                        {top_complaints.length > 0 ? top_complaints.map((complaint, idx) => (
                            <div key={idx} className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-200 dark:border-slate-700">
                                <div className="flex justify-between items-start">
                                    <div className="flex-1">
                                        <h3 className="font-bold">{complaint.description}</h3>
                                        <div className="flex gap-2 mt-2 text-sm">
                                            <span className="bg-slate-100 dark:bg-slate-700 px-2 py-1 rounded">👍 {complaint.votes || 1} votes</span>
                                            <span className={`px-2 py-1 rounded text-xs font-bold ${
                                                complaint.riskLevel === 'High' ? 'bg-red-100 text-red-700' :
                                                complaint.riskLevel === 'Medium' ? 'bg-yellow-100 text-yellow-700' :
                                                'bg-green-100 text-green-700'
                                            }`}>{complaint.riskLevel}</span>
                                        </div>
                                    </div>
                                    <select
                                        value={complaint.status}
                                        onChange={(e) => handleUpdateStatus(complaint.id, e.target.value)}
                                        className="px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-sm font-bold"
                                    >
                                        <option>Pending</option>
                                        <option>In Progress</option>
                                        <option>Resolved</option>
                                    </select>
                                </div>
                            </div>
                        )) : <p className="text-slate-500">No complaints</p>}
                    </div>
                )}
            </div>
        </div>
    );
};

export default AdminDashboard;
