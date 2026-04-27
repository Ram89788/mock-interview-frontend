import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { dashboardAPI, batchesAPI } from '../../services/api';
import { Building2, Users, ClipboardCheck, UserCheck, CheckCircle, Clock, Filter } from 'lucide-react';
import './Dashboard.css';

export default function InterviewerDashboard() {
    const { user } = useAuth();
    const [stats, setStats] = useState(null);
    const [batches, setBatches] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [filterCollege, setFilterCollege] = useState('all');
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

    const assignedColleges = stats?.assignedColleges || [];
    const filteredStudents = (stats?.students || []).filter(s => {
        const matchesCollege = filterCollege === 'all' || s.college_name === filterCollege;
        const matchesBatch = !batchFilter || String(s.batch_id) === batchFilter;
        return matchesCollege && matchesBatch;
    });

    return (
        <div className="page" id="interviewer-dashboard">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Interviewer Dashboard</h1>
                    <p className="page-subtitle">Welcome back, {user?.name}</p>
                </div>
            </div>

            <div className="stats-grid stats-grid--3" id="interviewer-stats">
                <div className="stat-card">
                    <div className="stat-icon stat-icon--blue"><Building2 size={20} /></div>
                    <div className="stat-info">
                        <span className="stat-value">{assignedColleges.length}</span>
                        <span className="stat-label">Assigned Colleges</span>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon stat-icon--green"><Users size={20} /></div>
                    <div className="stat-info">
                        <span className="stat-value">{stats?.totalStudents || 0}</span>
                        <span className="stat-label">Total Students</span>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon stat-icon--amber"><ClipboardCheck size={20} /></div>
                    <div className="stat-info">
                        <span className="stat-value">{stats?.completedInterviews || 0}</span>
                        <span className="stat-label">Completed Interviews</span>
                    </div>
                </div>
            </div>

            {/* Assigned Colleges List */}
            {assignedColleges.length > 0 && (
                <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
                    <div className="card-header">
                        <h2 className="card-title"><Building2 size={18} /> Your Assigned Colleges</h2>
                    </div>
                    <div style={{ padding: 'var(--space-4) var(--space-6)', display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
                        {assignedColleges.map(c => (
                            <span key={c.id} style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '6px',
                                padding: '6px 16px',
                                background: 'var(--color-primary-light, #eff6ff)',
                                color: 'var(--color-primary)',
                                borderRadius: '20px',
                                fontSize: 'var(--font-size-sm)',
                                fontWeight: 500,
                            }}>
                                <Building2 size={14} /> {c.name}
                            </span>
                        ))}
                    </div>
                </div>
            )}

            <div className="card" id="assigned-students">
                <div className="card-header">
                    <h2 className="card-title"><UserCheck size={18} /> Assigned Students</h2>
                    <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center', flexWrap: 'wrap' }}>
                        {assignedColleges.length > 1 && (
                            <select
                                className="form-select"
                                value={filterCollege}
                                onChange={e => setFilterCollege(e.target.value)}
                                style={{ width: 'auto', minWidth: 150, fontSize: 'var(--font-size-sm)' }}
                            >
                                <option value="all">All Colleges</option>
                                {assignedColleges.map(c => (
                                    <option key={c.id} value={c.name}>{c.name}</option>
                                ))}
                            </select>
                        )}
                        {batches.length > 0 && (
                            <select
                                className="form-select"
                                value={batchFilter}
                                onChange={e => setBatchFilter(e.target.value)}
                                style={{ width: 'auto', minWidth: 150, fontSize: 'var(--font-size-sm)' }}
                                id="interviewer-batch-filter"
                            >
                                <option value="">All Batches</option>
                                {batches.map(b => <option key={b.id} value={b.id}>{b.batch_name}</option>)}
                            </select>
                        )}
                    </div>
                </div>
                <div className="table-wrapper">
                    <table className="table">
                        <thead>
                            <tr>
                                <th>Name</th>
                                <th>Email</th>
                                <th>College</th>
                                <th>Branch</th>
                                <th>Year</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredStudents.length > 0 ? (
                                filteredStudents.map((student) => (
                                    <tr key={student.id}>
                                        <td className="text-medium">{student.name}</td>
                                        <td className="text-muted">{student.email}</td>
                                        <td>
                                            <span style={{
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                gap: '4px',
                                                padding: '2px 8px',
                                                background: 'var(--color-primary-light, #eff6ff)',
                                                color: 'var(--color-primary)',
                                                borderRadius: '10px',
                                                fontSize: 'var(--font-size-xs)',
                                                fontWeight: 500,
                                            }}>
                                                {student.college_name}
                                            </span>
                                        </td>
                                        <td>{student.branch}</td>
                                        <td>{student.year}</td>
                                        <td>
                                            {student.status === 'Completed' ? (
                                                <span className="badge badge--success">
                                                    <CheckCircle size={12} /> Completed
                                                </span>
                                            ) : (
                                                <span className="badge badge--warning">
                                                    <Clock size={12} /> Pending
                                                </span>
                                            )}
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={6} style={{ textAlign: 'center', color: 'var(--color-gray-400)', padding: 'var(--space-8)' }}>
                                        {(filterCollege !== 'all' || batchFilter) ? 'No students match the selected filters' : 'No students assigned'}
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

