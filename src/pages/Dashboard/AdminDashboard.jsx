import { useState, useEffect } from 'react';
import { dashboardAPI, batchesAPI } from '../../services/api';
import { Building2, GraduationCap, Users, ClipboardCheck, Clock, TrendingUp, Filter } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import '../Analytics/Analytics.css';
import './Dashboard.css';

const COLORS = ['#059669', '#2563eb', '#dc2626'];

export default function AdminDashboard() {
    const [stats, setStats] = useState(null);
    const [batches, setBatches] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [batchFilter, setBatchFilter] = useState('');
    const [recommendationFilter, setRecommendationFilter] = useState('');

    useEffect(() => {
        loadStats();
    }, []);

    const loadStats = async () => {
        try {
            const [data, batchesData] = await Promise.all([
                dashboardAPI.getStats(),
                batchesAPI.getAll().catch(() => []),
            ]);
            setStats(data);
            setBatches(batchesData);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return <div className="page"><p style={{ color: 'var(--color-gray-500)', textAlign: 'center', padding: 'var(--space-12)' }}>Loading dashboard...</p></div>;
    }

    if (error) {
        return <div className="page"><p style={{ color: 'var(--color-danger)', textAlign: 'center', padding: 'var(--space-12)' }}>{error}</p></div>;
    }

    const hasRecommData = stats?.recommendationDistribution?.length > 0;
    const totalEvals = stats?.recommendationDistribution?.reduce((sum, r) => sum + r.value, 0) || 0;

    // Filter recent activity by batch and recommendation
    const filteredActivity = (stats?.recentActivity || []).filter(item => {
        const matchesBatch = !batchFilter || String(item.batch_id) === batchFilter;
        const matchesRecommendation = !recommendationFilter || item.recommendation === recommendationFilter;
        return matchesBatch && matchesRecommendation;
    });

    return (
        <div className="page" id="admin-dashboard">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Admin Dashboard</h1>
                    <p className="page-subtitle">Overview of your mock interview evaluation system</p>
                </div>
            </div>

            <div className="stats-grid" id="admin-stats">
                <div className="stat-card">
                    <div className="stat-icon stat-icon--blue"><Building2 size={20} /></div>
                    <div className="stat-info">
                        <span className="stat-value">{stats?.totalColleges || 0}</span>
                        <span className="stat-label">Total Colleges</span>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon stat-icon--green"><GraduationCap size={20} /></div>
                    <div className="stat-info">
                        <span className="stat-value">{stats?.totalStudents || 0}</span>
                        <span className="stat-label">Total Students</span>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon stat-icon--purple"><Users size={20} /></div>
                    <div className="stat-info">
                        <span className="stat-value">{stats?.totalInterviewers || 0}</span>
                        <span className="stat-label">Interviewers</span>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon stat-icon--amber"><ClipboardCheck size={20} /></div>
                    <div className="stat-info">
                        <span className="stat-value">{stats?.totalEvaluations || 0}</span>
                        <span className="stat-label">Evaluations</span>
                    </div>
                </div>
            </div>

            {/* Recommendation Distribution Chart */}
            {hasRecommData && (
                <div className="dashboard-charts-row">
                    <div className="card chart-card">
                        <div className="card-header">
                            <h2 className="card-title"><TrendingUp size={18} /> Recommendation Distribution</h2>
                        </div>
                        <div className="card-body" style={{ height: 280 }}>
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={stats.recommendationDistribution}
                                        cx="50%"
                                        cy="50%"
                                        labelLine={false}
                                        label={({ name, value }) => `${name}: ${value} (${totalEvals > 0 ? Math.round((value / totalEvals) * 100) : 0}%)`}
                                        outerRadius={90}
                                        fill="#8884d8"
                                        dataKey="value"
                                    >
                                        {stats.recommendationDistribution.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip />
                                    <Legend />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    {/* Summary Cards */}
                    <div className="recommendation-summary-cards">
                        {stats.recommendationDistribution.map((item, index) => (
                            <div className="rec-summary-card" key={item.name} style={{ borderLeftColor: COLORS[index % COLORS.length] }}>
                                <span className="rec-summary-count" style={{ color: COLORS[index % COLORS.length] }}>{item.value}</span>
                                <span className="rec-summary-label">{item.name}</span>
                                <span className="rec-summary-pct">{totalEvals > 0 ? Math.round((item.value / totalEvals) * 100) : 0}%</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Recent Activity */}
            <div className="card" id="admin-recent-activity">
                <div className="card-header">
                    <h2 className="card-title"><Clock size={18} /> Recent Evaluations</h2>
                    <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center', flexWrap: 'wrap' }}>
                        {batches.length > 0 && (
                            <select
                                className="form-select"
                                value={batchFilter}
                                onChange={e => setBatchFilter(e.target.value)}
                                style={{ width: 'auto', minWidth: 150, fontSize: 'var(--font-size-sm)' }}
                                id="admin-batch-filter"
                            >
                                <option value="">All Batches</option>
                                {batches.map(b => <option key={b.id} value={b.id}>{b.batch_name}</option>)}
                            </select>
                        )}
                        <select
                            className="form-select"
                            value={recommendationFilter}
                            onChange={e => setRecommendationFilter(e.target.value)}
                            style={{ width: 'auto', minWidth: 170, fontSize: 'var(--font-size-sm)' }}
                            id="admin-recommendation-filter"
                        >
                            <option value="">All Recommendations</option>
                            <option value="Highly Recommended">Highly Recommended</option>
                            <option value="Recommended">Recommended</option>
                            <option value="Not Recommended">Not Recommended</option>
                        </select>
                    </div>
                </div>
                <div className="table-wrapper">
                    <table className="table">
                        <thead>
                            <tr>
                                <th>Student</th>
                                <th>College</th>
                                <th>Interviewer</th>
                                <th>Score</th>
                                <th>Recommendation</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredActivity.length > 0 ? (
                                filteredActivity.map((item) => (
                                    <tr key={item.id}>
                                        <td className="text-medium">{item.student_name}</td>
                                        <td>{item.college_name}</td>
                                        <td>{item.interviewer_name || 'N/A'}</td>
                                        <td>
                                            <span className="text-medium">{item.total_score}</span>
                                            <span className="text-muted">/100</span>
                                        </td>
                                        <td>
                                            <span className={`badge badge--${item.recommendation === 'Highly Recommended' ? 'success' : item.recommendation === 'Recommended' ? 'primary' : 'warning'}`}>
                                                {item.recommendation}
                                            </span>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={5} style={{ textAlign: 'center', color: 'var(--color-gray-400)', padding: 'var(--space-8)' }}>
                                        {(batchFilter || recommendationFilter) ? 'No evaluations match the selected filters' : 'No recent activity'}
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
