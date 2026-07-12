import React, { useState } from 'react';
import { LogIn, AlertTriangle, Lock } from 'lucide-react';

const AdminLogin = ({ onLoginSuccess }) => {
    const [email, setEmail] = useState('admin@ecotrack.com');
    const [password, setPassword] = useState('admin@123');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const response = await fetch('http://localhost:5000/api/admin/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });

            const data = await response.json();

            if (!response.ok) {
                setError(data.error || 'Login failed');
                setLoading(false);
                return;
            }

            localStorage.setItem('adminToken', data.token);
            localStorage.setItem('adminEmail', email);
            onLoginSuccess(data);
        } catch (err) {
            setError('Server connection failed');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 flex items-center justify-center p-4">
            <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 max-w-md w-full">
                <div className="bg-gradient-to-r from-brand to-emerald-600 p-6 rounded-t-3xl">
                    <div className="flex items-center gap-3">
                        <Lock className="w-8 h-8 text-white" />
                        <h1 className="text-2xl font-bold text-white">Admin Portal</h1>
                    </div>
                    <p className="text-emerald-100 text-sm mt-2">EcoTrack Smart Waste Management</p>
                </div>

                <form onSubmit={handleSubmit} className="p-8 space-y-6">
                    {error && (
                        <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl flex gap-3">
                            <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0" />
                            <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
                        </div>
                    )}

                    <div>
                        <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">
                            Email Address
                        </label>
                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="w-full px-4 py-3 rounded-lg border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 focus:ring-2 focus:ring-brand focus:outline-none"
                            placeholder="admin@ecotrack.com"
                        />
                        <p className="text-xs text-slate-500 mt-1">Demo: admin@ecotrack.com</p>
                    </div>

                    <div>
                        <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">
                            Password
                        </label>
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full px-4 py-3 rounded-lg border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 focus:ring-2 focus:ring-brand focus:outline-none"
                            placeholder="••••••••"
                        />
                        <p className="text-xs text-slate-500 mt-1">Demo: admin@123</p>
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-gradient-to-r from-brand to-emerald-600 hover:from-brand/90 hover:to-emerald-600/90 text-white font-bold py-3 rounded-lg flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                    >
                        {loading ? 'Authenticating...' : (
                            <>
                                <LogIn size={20} />
                                Sign In
                            </>
                        )}
                    </button>

                    <div className="p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg text-xs text-blue-700 dark:text-blue-300">
                        <strong>Demo Credentials:</strong><br />
                        Email: admin@ecotrack.com<br />
                        Password: admin@123
                    </div>
                </form>
            </div>
        </div>
    );
};

export default AdminLogin;
