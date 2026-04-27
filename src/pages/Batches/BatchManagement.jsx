import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { batchesAPI, collegesAPI } from '../../services/api';
import { Layers, Plus, Pencil, Trash2, X, Users, Search } from 'lucide-react';
import '../Dashboard/Dashboard.css';
import './BatchManagement.css';

export default function BatchManagement() {
    const { user } = useAuth();
    const [batches, setBatches] = useState([]);
    const [colleges, setColleges] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [showModal, setShowModal] = useState(false);
    const [editingBatch, setEditingBatch] = useState(null);
    const [searchFilter, setSearchFilter] = useState('');
    const [collegeFilter, setCollegeFilter] = useState('');

    const [form, setForm] = useState({
        batch_name: '',
        college_id: '',
        year: '',
        description: '',
    });

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const [batchesData, collegesData] = await Promise.all([
                batchesAPI.getAll(user?.role === 'college' ? user.collegeId : null),
                user?.role === 'admin' ? collegesAPI.getAll().catch(() => []) : Promise.resolve([]),
            ]);
            setBatches(batchesData);
            setColleges(collegesData);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        try {
            const data = {
                batch_name: form.batch_name,
                college_id: user?.role === 'college' ? user.collegeId : form.college_id,
                year: form.year || null,
                description: form.description || null,
            };

            if (editingBatch) {
                await batchesAPI.update(editingBatch.id, data);
            } else {
                await batchesAPI.create(data);
            }
            resetForm();
            loadData();
        } catch (err) {
            setError(err.message);
        }
    };

    const handleDelete = async (id) => {
        if (!confirm('Are you sure you want to delete this batch?')) return;
        try {
            await batchesAPI.delete(id);
            loadData();
        } catch (err) {
            setError(err.message);
        }
    };

    const handleEdit = (batch) => {
        setEditingBatch(batch);
        setForm({
            batch_name: batch.batch_name,
            college_id: batch.college_id,
            year: batch.year || '',
            description: batch.description || '',
        });
        setShowModal(true);
    };

    const resetForm = () => {
        setForm({ batch_name: '', college_id: '', year: '', description: '' });
        setEditingBatch(null);
        setShowModal(false);
    };

    const filtered = batches.filter(b => {
        const matchesSearch = !searchFilter ||
            b.batch_name.toLowerCase().includes(searchFilter.toLowerCase()) ||
            (b.college_name || '').toLowerCase().includes(searchFilter.toLowerCase());
        const matchesCollege = !collegeFilter || String(b.college_id) === collegeFilter;
        return matchesSearch && matchesCollege;
    });

    if (loading) {
        return <div className="page"><p style={{ color: 'var(--color-gray-500)', textAlign: 'center', padding: 'var(--space-12)' }}>Loading batches...</p></div>;
    }

    return (
        <div className="page" id="batch-management-page">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Batch Management</h1>
                    <p className="page-subtitle">Manage batches for your colleges</p>
                </div>
                <button className="btn btn-primary" onClick={() => setShowModal(true)} id="btn-add-batch">
                    <Plus size={16} /> Add Batch
                </button>
            </div>

            {error && (
                <div style={{ padding: 'var(--space-3) var(--space-4)', background: 'var(--color-danger-light)', color: 'var(--color-danger)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-4)', fontSize: 'var(--font-size-sm)' }}>
                    {error}
                    <button onClick={() => setError('')} style={{ float: 'right', background: 'none', color: 'inherit', fontWeight: 600, border: 'none', cursor: 'pointer' }}>×</button>
                </div>
            )}

            {/* Filters */}
            <div style={{ display: 'flex', gap: 'var(--space-3)', marginBottom: 'var(--space-5)', flexWrap: 'wrap', alignItems: 'center' }}>
                <div className="form-input-wrapper" style={{ flex: 1, minWidth: 200 }}>
                    <Search size={16} className="form-input-icon" />
                    <input
                        className="form-input form-input--icon"
                        placeholder="Search batches..."
                        value={searchFilter}
                        onChange={e => setSearchFilter(e.target.value)}
                    />
                </div>
                {user?.role === 'admin' && colleges.length > 0 && (
                    <select className="form-select" style={{ width: 'auto', minWidth: 180 }} value={collegeFilter} onChange={e => setCollegeFilter(e.target.value)}>
                        <option value="">All Colleges</option>
                        {colleges.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                )}
            </div>

            {/* Batches Grid */}
            <div className="batches-grid">
                {filtered.map(batch => (
                    <div className="batch-card" key={batch.id}>
                        <div className="batch-card-header">
                            <div className="batch-card-icon">
                                <Layers size={18} />
                            </div>
                            <div className="batch-card-actions">
                                <button className="btn-icon" onClick={() => handleEdit(batch)} title="Edit">
                                    <Pencil size={14} />
                                </button>
                                <button className="btn-icon btn-icon--danger" onClick={() => handleDelete(batch.id)} title="Delete">
                                    <Trash2 size={14} />
                                </button>
                            </div>
                        </div>
                        <h3 className="batch-card-name">{batch.batch_name}</h3>
                        <p className="batch-card-college">{batch.college_name}</p>
                        {batch.year && <span className="batch-card-year">{batch.year}</span>}
                        {batch.description && <p className="batch-card-desc">{batch.description}</p>}
                        <div className="batch-card-footer">
                            <div className="batch-card-stat">
                                <Users size={14} />
                                <span>{batch.student_count || 0} Students</span>
                            </div>
                        </div>
                    </div>
                ))}
                {filtered.length === 0 && (
                    <div className="batch-empty">
                        <Layers size={40} />
                        <p>No batches found</p>
                    </div>
                )}
            </div>

            {/* Add/Edit Modal */}
            {showModal && (
                <div className="modal-overlay" onClick={resetForm}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2 className="modal-title">
                                <Layers size={18} /> {editingBatch ? 'Edit Batch' : 'Add New Batch'}
                            </h2>
                            <button className="modal-close" onClick={resetForm}>
                                <X size={18} />
                            </button>
                        </div>
                        <form onSubmit={handleSubmit}>
                            <div className="modal-body">
                                <div className="form-group">
                                    <label className="form-label">Batch Name *</label>
                                    <input
                                        className="form-input"
                                        placeholder="e.g., CSE 2024 Batch A"
                                        value={form.batch_name}
                                        onChange={e => setForm({ ...form, batch_name: e.target.value })}
                                        required
                                    />
                                </div>
                                {user?.role === 'admin' && (
                                    <div className="form-group">
                                        <label className="form-label">College *</label>
                                        <select
                                            className="form-select"
                                            value={form.college_id}
                                            onChange={e => setForm({ ...form, college_id: e.target.value })}
                                            required
                                        >
                                            <option value="">Select College</option>
                                            {colleges.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                        </select>
                                    </div>
                                )}
                                <div className="form-group">
                                    <label className="form-label">Year</label>
                                    <input
                                        className="form-input"
                                        placeholder="e.g., 2024"
                                        value={form.year}
                                        onChange={e => setForm({ ...form, year: e.target.value })}
                                    />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Description</label>
                                    <textarea
                                        className="form-textarea"
                                        placeholder="Optional description..."
                                        value={form.description}
                                        onChange={e => setForm({ ...form, description: e.target.value })}
                                        rows={3}
                                    />
                                </div>
                            </div>
                            <div className="modal-footer">
                                <button type="button" className="btn btn-secondary" onClick={resetForm}>Cancel</button>
                                <button type="submit" className="btn btn-primary">
                                    {editingBatch ? 'Save Changes' : 'Create Batch'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
