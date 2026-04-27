import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { analyticsAPI, collegesAPI } from '../../services/api';
import {
    PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend,
    BarChart, Bar, XAxis, YAxis, CartesianGrid
} from 'recharts';
import {
    PieChart as PieChartIcon, Building2, Users, ClipboardCheck,
    TrendingUp, Award, Target, Layers
} from 'lucide-react';
import '../Dashboard/Dashboard.css';
import './Analytics.css';

const COLORS = ['#059669', '#2563eb', '#dc2626', '#d97706', '#7c3aed', '#0891b2'];
const REC_COLORS = { 'Highly Recommended': '#059669', 'Recommended': '#2563eb', 'Not Recommended': '#dc2626' };

export default function Analytics() {
    const { user } = useAuth();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [selectedCollege, setSelectedCollege] = useState('');
    const [colleges, setColleges] = useState([]);
    const [collegeData, setCollegeData] = useState(null);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            if (user?.role === 'admin') {
                const [analyticsData, collegesData] = await Promise.all([
                    analyticsAPI.getAdmin(),
                    collegesAPI.getAll().catch(() => []),
                ]);
                setData(analyticsData);
                setColleges(collegesData);
            } else if (user?.role === 'college') {
                const analyticsData = await analyticsAPI.getCollege(user.collegeId);
                setCollegeData(analyticsData);
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const loadCollegeAnalytics = async (collegeId) => {
        if (!collegeId) {
            setCollegeData(null);
            return;
        }
        try {
            const result = await analyticsAPI.getCollege(collegeId);
            setCollegeData(result);
        } catch (err) {
            setError(err.message);
        }
    };

    const handleCollegeChange = (e) => {
        const cId = e.target.value;
        setSelectedCollege(cId);
        loadCollegeAnalytics(cId);
    };

    if (loading) {
        return <div className="page"><p style={{ color: 'var(--color-gray-500)', textAlign: 'center', padding: 'var(--space-12)' }}>Loading analytics...</p></div>;
    }

    if (error) {
        return <div className="page"><p style={{ color: 'var(--color-danger)', textAlign: 'center', padding: 'var(--space-12)' }}>{error}</p></div>;
    }

    const isAdmin = user?.role === 'admin';

    return (
        <div className="page" id="analytics-page">
            <div className="page-header">
                <div>
                    <h1 className="page-title">
                        <PieChartIcon size={24} style={{ verticalAlign: 'middle', marginRight: 8 }} />
                        {isAdmin ? 'Admin Analytics' : 'College Analytics'}
                    </h1>
                    <p className="page-subtitle">Performance insights and recommendation distribution</p>
                </div>
                {isAdmin && colleges.length > 0 && (
                    <select className="form-select" style={{ width: 'auto', minWidth: 220 }} value={selectedCollege} onChange={handleCollegeChange}>
                        <option value="">— Select College for Drill-down —</option>
                        {colleges.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                )}
            </div>

            {/* ======== ADMIN OVERVIEW ======== */}
            {isAdmin && data && (
                <>
                    <div className="stats-grid" id="analytics-admin-stats">
                        <div className="stat-card">
                            <div className="stat-icon stat-icon--blue"><Building2 size={20} /></div>
                            <div className="stat-info">
                                <span className="stat-value">{data.totalColleges}</span>
                                <span className="stat-label">Total Colleges</span>
                            </div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-icon stat-icon--green"><Users size={20} /></div>
                            <div className="stat-info">
                                <span className="stat-value">{data.totalStudents}</span>
                                <span className="stat-label">Total Students</span>
                            </div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-icon stat-icon--amber"><ClipboardCheck size={20} /></div>
                            <div className="stat-info">
                                <span className="stat-value">{data.totalEvaluations}</span>
                                <span className="stat-label">Total Evaluations</span>
                            </div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-icon stat-icon--purple"><Target size={20} /></div>
                            <div className="stat-info">
                                <span className="stat-value">{data.avgScore}</span>
                                <span className="stat-label">Average Score</span>
                            </div>
                        </div>
                    </div>

                    <div className="analytics-charts-row">
                        {/* Recommendation Pie Chart */}
                        {data.recommendationDistribution?.length > 0 && (
                            <div className="card analytics-chart-card">
                                <div className="card-header">
                                    <h2 className="card-title"><PieChartIcon size={18} /> Recommendation Distribution</h2>
                                </div>
                                <div className="card-body" style={{ height: 300 }}>
                                    <ResponsiveContainer width="100%" height="100%">
                                        <PieChart>
                                            <Pie
                                                data={data.recommendationDistribution}
                                                cx="50%"
                                                cy="50%"
                                                labelLine={false}
                                                label={({ name, value, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                                                outerRadius={100}
                                                dataKey="value"
                                            >
                                                {data.recommendationDistribution.map((entry) => (
                                                    <Cell key={entry.name} fill={REC_COLORS[entry.name] || '#94a3b8'} />
                                                ))}
                                            </Pie>
                                            <Tooltip />
                                            <Legend />
                                        </PieChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>
                        )}

                        {/* Performance per College Bar Chart */}
                        {data.collegePerformance?.length > 0 && (
                            <div className="card analytics-chart-card">
                                <div className="card-header">
                                    <h2 className="card-title"><TrendingUp size={18} /> Performance per College</h2>
                                </div>
                                <div className="card-body" style={{ height: 300 }}>
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={data.collegePerformance}>
                                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                            <XAxis dataKey="name" tick={{ fontSize: 11 }} angle={-15} textAnchor="end" height={60} />
                                            <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                                            <Tooltip
                                                contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', boxShadow: '0 4px 6px rgba(0,0,0,0.07)' }}
                                                formatter={(value, name) => [typeof value === 'number' ? value.toFixed(1) : value, name]}
                                            />
                                            <Bar dataKey="avgScore" name="Avg Score" fill="#2563eb" radius={[4, 4, 0, 0]} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Top Students Table */}
                    {data.topStudents?.length > 0 && (
                        <div className="card">
                            <div className="card-header">
                                <h2 className="card-title"><Award size={18} /> Top Performing Students</h2>
                            </div>
                            <div className="table-wrapper">
                                <table className="table">
                                    <thead>
                                        <tr>
                                            <th>#</th>
                                            <th>Student</th>
                                            <th>College</th>
                                            <th>Score</th>
                                            <th>Status</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {data.topStudents.map((s, i) => (
                                            <tr key={i}>
                                                <td className="text-medium">{i + 1}</td>
                                                <td className="text-medium">{s.student_name}</td>
                                                <td>{s.college_name}</td>
                                                <td>
                                                    <span className="text-medium">{s.total_score}</span>
                                                    <span className="text-muted">/100</span>
                                                </td>
                                                <td>
                                                    <span className={`rec-badge rec-badge--${s.recommendation_type === 'Highly Recommended' ? 'highly' : s.recommendation_type === 'Recommended' ? 'recommended' : 'not'}`}>
                                                        {s.recommendation_type}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </>
            )}

            {/* ======== COLLEGE DRILL-DOWN / COLLEGE ROLE VIEW ======== */}
            {collegeData && (
                <div className="college-analytics-section">
                    {isAdmin && (
                        <div className="college-analytics-divider">
                            <h2><Building2 size={20} /> {collegeData.college?.name} — Detailed Analytics</h2>
                        </div>
                    )}

                    <div className="stats-grid" id="college-analytics-stats">
                        <div className="stat-card">
                            <div className="stat-icon stat-icon--green"><Users size={20} /></div>
                            <div className="stat-info">
                                <span className="stat-value">{collegeData.totalStudents}</span>
                                <span className="stat-label">Students</span>
                            </div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-icon stat-icon--blue"><Layers size={20} /></div>
                            <div className="stat-info">
                                <span className="stat-value">{collegeData.totalBatches}</span>
                                <span className="stat-label">Batches</span>
                            </div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-icon stat-icon--amber"><ClipboardCheck size={20} /></div>
                            <div className="stat-info">
                                <span className="stat-value">{collegeData.totalEvaluations}</span>
                                <span className="stat-label">Evaluations</span>
                            </div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-icon stat-icon--purple"><Target size={20} /></div>
                            <div className="stat-info">
                                <span className="stat-value">{collegeData.avgScore || 0}</span>
                                <span className="stat-label">Avg Score</span>
                            </div>
                        </div>
                    </div>

                    <div className="analytics-charts-row">
                        {/* College Recommendation Pie Chart */}
                        {collegeData.recommendationDistribution?.length > 0 && (
                            <div className="card analytics-chart-card">
                                <div className="card-header">
                                    <h2 className="card-title"><PieChartIcon size={18} /> Recommendation Distribution</h2>
                                </div>
                                <div className="card-body" style={{ height: 300 }}>
                                    <ResponsiveContainer width="100%" height="100%">
                                        <PieChart>
                                            <Pie
                                                data={collegeData.recommendationDistribution}
                                                cx="50%"
                                                cy="50%"
                                                innerRadius={50}
                                                outerRadius={100}
                                                labelLine={false}
                                                label={({ name, value, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                                                dataKey="value"
                                            >
                                                {collegeData.recommendationDistribution.map((entry) => (
                                                    <Cell key={entry.name} fill={REC_COLORS[entry.name] || '#94a3b8'} />
                                                ))}
                                            </Pie>
                                            <Tooltip />
                                            <Legend />
                                        </PieChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>
                        )}

                        {/* Batch-wise Performance */}
                        {collegeData.batchPerformance?.length > 0 && (
                            <div className="card analytics-chart-card">
                                <div className="card-header">
                                    <h2 className="card-title"><TrendingUp size={18} /> Batch-wise Performance</h2>
                                </div>
                                <div className="card-body" style={{ height: 300 }}>
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={collegeData.batchPerformance}>
                                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                            <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                                            <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                                            <Tooltip
                                                contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', boxShadow: '0 4px 6px rgba(0,0,0,0.07)' }}
                                            />
                                            <Legend />
                                            <Bar dataKey="avgScore" name="Avg Score" fill="#2563eb" radius={[4, 4, 0, 0]} />
                                            <Bar dataKey="highlyRecommended" name="Highly Rec." fill="#059669" radius={[4, 4, 0, 0]} />
                                            <Bar dataKey="recommended" name="Recommended" fill="#0891b2" radius={[4, 4, 0, 0]} />
                                            <Bar dataKey="notRecommended" name="Not Rec." fill="#dc2626" radius={[4, 4, 0, 0]} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Score Distribution */}
                    {collegeData.scoreDistribution?.length > 0 && (
                        <div className="card">
                            <div className="card-header">
                                <h2 className="card-title"><TrendingUp size={18} /> Score Distribution</h2>
                            </div>
                            <div className="card-body" style={{ height: 260 }}>
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={collegeData.scoreDistribution}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                        <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                                        <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
                                        <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0' }} />
                                        <Bar dataKey="value" name="Students" fill="#7c3aed" radius={[4, 4, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    )}

                    {/* Student Performance Table */}
                    {collegeData.students?.length > 0 && (
                        <div className="card">
                            <div className="card-header">
                                <h2 className="card-title"><Users size={18} /> Student Performance</h2>
                                <span className="text-muted" style={{ fontSize: 'var(--font-size-sm)' }}>{collegeData.students.filter(s => s.total_score !== null).length} evaluated</span>
                            </div>
                            <div className="table-wrapper">
                                <table className="table">
                                    <thead>
                                        <tr>
                                            <th>Student</th>
                                            <th>Batch</th>
                                            <th>Branch</th>
                                            <th>Score</th>
                                            <th>Status</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {collegeData.students.map((s) => (
                                            <tr key={s.id}>
                                                <td className="text-medium">{s.student_name}</td>
                                                <td>{s.batch_name || '—'}</td>
                                                <td>{s.branch || '—'}</td>
                                                <td>
                                                    {s.total_score !== null ? (
                                                        <>
                                                            <span className="text-medium">{s.total_score}</span>
                                                            <span className="text-muted">/100</span>
                                                        </>
                                                    ) : (
                                                        <span className="text-muted">Pending</span>
                                                    )}
                                                </td>
                                                <td>
                                                    {s.recommendation_type ? (
                                                        <span className={`rec-badge rec-badge--${s.recommendation_type === 'Highly Recommended' ? 'highly' : s.recommendation_type === 'Recommended' ? 'recommended' : 'not'}`}>
                                                            {s.recommendation_type}
                                                        </span>
                                                    ) : (
                                                        <span className="text-muted">—</span>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* No data state for college role */}
            {user?.role === 'college' && !collegeData && (
                <div style={{ textAlign: 'center', padding: 'var(--space-12)', color: 'var(--color-gray-400)' }}>
                    <PieChartIcon size={48} />
                    <p style={{ marginTop: 'var(--space-3)' }}>No analytics data available yet.</p>
                </div>
            )}
        </div>
    );
}
