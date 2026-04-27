import { useState, useEffect } from 'react';
import { interviewersAPI, collegesAPI, batchesAPI } from '../../services/api';
import { UserCheck, Plus, X, Pencil, Trash2, AlertTriangle, Building2, Check, Layers } from 'lucide-react';
import '../Dashboard/Dashboard.css';

export default function Interviewers() {
    const [interviewers, setInterviewers] = useState([]);
    const [colleges, setColleges] = useState([]);
    const [allBatches, setAllBatches] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState({ name: '', email: '', password: '', assigned_college_ids: [], assigned_batch_ids: [] });
    const [deleteConfirm, setDeleteConfirm] = useState(null);
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const [interviewersData, collegesData, batchesData] = await Promise.all([
                interviewersAPI.getAll(),
                collegesAPI.getAll(),
                batchesAPI.getAll(),
            ]);
            setInterviewers(interviewersData);
            setColleges(collegesData);
            setAllBatches(batchesData);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!form.name || !form.email || form.assigned_college_ids.length === 0) return;
        if (!editingId && !form.password) return;
        setSaving(true);
        try {
            const payload = {
                name: form.name,
                email: form.email,
                assigned_college_ids: form.assigned_college_ids.map(id => parseInt(id)),
                assigned_batch_ids: form.assigned_batch_ids.map(id => parseInt(id)),
            };
            if (form.password) payload.password = form.password;

            if (editingId) {
                const updated = await interviewersAPI.update(editingId, payload);
                setInterviewers(interviewers.map(i => i.id === editingId ? updated : i));
            } else {
                const created = await interviewersAPI.create(payload);
                setInterviewers([...interviewers, created]);
            }
            handleCancel();
        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    };

    const handleEdit = (interviewer) => {
        setEditingId(interviewer.id);
        setForm({
            name: interviewer.name,
            email: interviewer.email,
            password: '',
            assigned_college_ids: interviewer.assigned_college_ids || [],
            assigned_batch_ids: interviewer.assigned_batch_ids || [],
        });
        setShowForm(true);
    };

    const handleDelete = async (id) => {
        try {
            await interviewersAPI.delete(id);
            setInterviewers(interviewers.filter(i => i.id !== id));
            setDeleteConfirm(null);
        } catch (err) {
            setError(err.message);
        }
    };

    const handleCancel = () => {
        setShowForm(false);
        setEditingId(null);
        setForm({ name: '', email: '', password: '', assigned_college_ids: [], assigned_batch_ids: [] });
    };

    const toggleCollege = (collegeId) => {
        const id = parseInt(collegeId);
        setForm(prev => {
            const isRemoving = prev.assigned_college_ids.includes(id);
            const newCollegeIds = isRemoving
                ? prev.assigned_college_ids.filter(cid => cid !== id)
                : [...prev.assigned_college_ids, id];

            // When removing a college, also remove batches belonging to that college
            const newBatchIds = isRemoving
                ? prev.assigned_batch_ids.filter(bid => {
                    const batch = allBatches.find(b => b.id === bid);
                    return batch && batch.college_id !== id;
                })
                : prev.assigned_batch_ids;

            return {
                ...prev,
                assigned_college_ids: newCollegeIds,
                assigned_batch_ids: newBatchIds,
            };
        });
    };

    const toggleBatch = (batchId) => {
        const id = parseInt(batchId);
        setForm(prev => ({
            ...prev,
            assigned_batch_ids: prev.assigned_batch_ids.includes(id)
                ? prev.assigned_batch_ids.filter(bid => bid !== id)
                : [...prev.assigned_batch_ids, id],
        }));
    };

    // Get batches available for the selected colleges
    const availableBatches = allBatches.filter(b => form.assigned_college_ids.includes(b.college_id));

    // Group available batches by college
    const batchesByCollege = {};
    availableBatches.forEach(batch => {
        if (!batchesByCollege[batch.college_id]) {
            const college = colleges.find(c => c.id === batch.college_id);
            batchesByCollege[batch.college_id] = {
                collegeName: college?.name || 'Unknown',
                batches: [],
            };
        }
        batchesByCollege[batch.college_id].batches.push(batch);
    });

    if (loading) {
        return <div className="page"><p style={{ color: 'var(--color-gray-500)', textAlign: 'center', padding: 'var(--space-12)' }}>Loading interviewers...</p></div>;
    }

    return (
        <div className="page" id="interviewers-page">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Interviewers</h1>
                    <p className="page-subtitle">Manage interviewer accounts, college & batch assignments</p>
                </div>
                <button className="btn btn-primary" onClick={() => setShowForm(true)} id="btn-add-interviewer">
                    <Plus size={16} /> Add Interviewer
                </button>
            </div>

            {error && (
                <div style={{ padding: 'var(--space-3) var(--space-4)', background: 'var(--color-danger-light)', color: 'var(--color-danger)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-4)', fontSize: 'var(--font-size-sm)' }}>
                    {error}
                    <button onClick={() => setError('')} style={{ float: 'right', background: 'none', color: 'inherit', fontWeight: 600 }}>×</button>
                </div>
            )}

            {showForm && (
                <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
                    <div className="card-header">
                        <h2 className="card-title">{editingId ? 'Edit Interviewer' : 'Add New Interviewer'}</h2>
                        <button className="btn-icon" onClick={handleCancel}><X size={18} /></button>
                    </div>
                    <form onSubmit={handleSubmit} style={{ padding: 'var(--space-6)' }}>
                        <div className="form-grid">
                            <div className="form-group">
                                <label className="form-label">Full Name *</label>
                                <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Interviewer name" required />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Email Address *</label>
                                <input className="form-input" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="interviewer@email.com" required />
                            </div>
                            <div className="form-group">
                                <label className="form-label">{editingId ? 'Password (leave blank to keep)' : 'Password *'}</label>
                                <input className="form-input" type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} placeholder={editingId ? 'Leave blank to keep current' : 'Set password'} required={!editingId} />
                            </div>
                        </div>

                        {/* Multi-College Selector */}
                        <div className="form-group" style={{ marginTop: 'var(--space-4)' }}>
                            <label className="form-label">
                                Assign Colleges * <span style={{ color: 'var(--color-gray-400)', fontWeight: 400, fontSize: 'var(--font-size-xs)' }}>
                                    (Select one or more)
                                </span>
                            </label>
                            <div style={{
                                display: 'grid',
                                gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
                                gap: 'var(--space-2)',
                                marginTop: 'var(--space-2)',
                            }}>
                                {colleges.map(c => {
                                    const isSelected = form.assigned_college_ids.includes(c.id);
                                    return (
                                        <div key={c.id}
                                            onClick={() => toggleCollege(c.id)}
                                            style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: 'var(--space-2)',
                                                padding: 'var(--space-3) var(--space-4)',
                                                border: `2px solid ${isSelected ? 'var(--color-primary)' : 'var(--color-gray-200)'}`,
                                                borderRadius: 'var(--radius-md)',
                                                cursor: 'pointer',
                                                background: isSelected ? 'var(--color-primary-light, #eff6ff)' : 'white',
                                                transition: 'all 0.15s ease',
                                                userSelect: 'none',
                                            }}>
                                            <div style={{
                                                width: 20,
                                                height: 20,
                                                borderRadius: 4,
                                                border: `2px solid ${isSelected ? 'var(--color-primary)' : 'var(--color-gray-300)'}`,
                                                background: isSelected ? 'var(--color-primary)' : 'white',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                flexShrink: 0,
                                                transition: 'all 0.15s ease',
                                            }}>
                                                {isSelected && <Check size={14} color="white" />}
                                            </div>
                                            <div>
                                                <div style={{ fontWeight: 500, fontSize: 'var(--font-size-sm)', color: 'var(--color-gray-700)' }}>{c.name}</div>
                                                {c.location && <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-400)' }}>{c.location}</div>}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                            {form.assigned_college_ids.length === 0 && (
                                <p style={{ color: 'var(--color-danger)', fontSize: 'var(--font-size-xs)', marginTop: 'var(--space-1)' }}>
                                    Please select at least one college
                                </p>
                            )}
                        </div>

                        {/* Batch Selector — only show if colleges selected and batches available */}
                        {availableBatches.length > 0 && (
                            <div className="form-group" style={{ marginTop: 'var(--space-5)' }}>
                                <label className="form-label">
                                    <Layers size={14} style={{ marginRight: 4, verticalAlign: 'middle' }} />
                                    Assign Batches <span style={{ color: 'var(--color-gray-400)', fontWeight: 400, fontSize: 'var(--font-size-xs)' }}>
                                        (Select specific batches for student allocation. If none selected, interviewer sees all students in assigned colleges.)
                                    </span>
                                </label>
                                {Object.entries(batchesByCollege).map(([collegeId, { collegeName, batches }]) => (
                                    <div key={collegeId} style={{ marginTop: 'var(--space-3)' }}>
                                        <div style={{
                                            fontSize: 'var(--font-size-xs)',
                                            fontWeight: 600,
                                            color: 'var(--color-gray-500)',
                                            textTransform: 'uppercase',
                                            letterSpacing: '0.05em',
                                            marginBottom: 'var(--space-2)',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '6px',
                                        }}>
                                            <Building2 size={12} /> {collegeName}
                                        </div>
                                        <div style={{
                                            display: 'grid',
                                            gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
                                            gap: 'var(--space-2)',
                                        }}>
                                            {batches.map(batch => {
                                                const isSelected = form.assigned_batch_ids.includes(batch.id);
                                                return (
                                                    <div key={batch.id}
                                                        onClick={() => toggleBatch(batch.id)}
                                                        style={{
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            gap: 'var(--space-2)',
                                                            padding: 'var(--space-2) var(--space-3)',
                                                            border: `2px solid ${isSelected ? '#7c3aed' : 'var(--color-gray-200)'}`,
                                                            borderRadius: 'var(--radius-md)',
                                                            cursor: 'pointer',
                                                            background: isSelected ? '#f5f3ff' : 'white',
                                                            transition: 'all 0.15s ease',
                                                            userSelect: 'none',
                                                        }}>
                                                        <div style={{
                                                            width: 18,
                                                            height: 18,
                                                            borderRadius: 4,
                                                            border: `2px solid ${isSelected ? '#7c3aed' : 'var(--color-gray-300)'}`,
                                                            background: isSelected ? '#7c3aed' : 'white',
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'center',
                                                            flexShrink: 0,
                                                            transition: 'all 0.15s ease',
                                                        }}>
                                                            {isSelected && <Check size={12} color="white" />}
                                                        </div>
                                                        <div>
                                                            <div style={{ fontWeight: 500, fontSize: 'var(--font-size-sm)', color: 'var(--color-gray-700)' }}>
                                                                {batch.batch_name}
                                                            </div>
                                                            {batch.year && (
                                                                <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-400)' }}>
                                                                    {batch.year} • {batch.student_count || 0} students
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                ))}
                                {form.assigned_batch_ids.length === 0 && (
                                    <p style={{ color: 'var(--color-gray-400)', fontSize: 'var(--font-size-xs)', marginTop: 'var(--space-2)', fontStyle: 'italic' }}>
                                        💡 No batches selected — interviewer will see all students from assigned colleges
                                    </p>
                                )}
                            </div>
                        )}

                        <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-5)' }}>
                            <button type="submit" className="btn btn-primary" disabled={saving || form.assigned_college_ids.length === 0}>
                                {saving ? 'Saving...' : editingId ? 'Update Interviewer' : 'Add Interviewer'}
                            </button>
                            <button type="button" className="btn btn-secondary" onClick={handleCancel}>Cancel</button>
                        </div>
                    </form>
                </div>
            )}

            <div className="card" id="interviewers-table">
                <div className="card-header">
                    <h2 className="card-title"><UserCheck size={18} /> All Interviewers</h2>
                    <span className="text-muted" style={{ fontSize: 'var(--font-size-sm)' }}>{interviewers.length} interviewers</span>
                </div>
                <div className="table-wrapper">
                    <table className="table">
                        <thead>
                            <tr>
                                <th>Name</th>
                                <th>Email</th>
                                <th>Assigned Colleges</th>
                                <th>Assigned Batches</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {interviewers.map(interviewer => (
                                <tr key={interviewer.id}>
                                    <td className="text-medium">{interviewer.name}</td>
                                    <td className="text-muted">{interviewer.email}</td>
                                    <td>
                                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                                            {(interviewer.assigned_colleges || []).length > 0 ? (
                                                interviewer.assigned_colleges.map(c => (
                                                    <span key={c.id} style={{
                                                        display: 'inline-flex',
                                                        alignItems: 'center',
                                                        gap: '4px',
                                                        padding: '2px 10px',
                                                        background: 'var(--color-primary-light, #eff6ff)',
                                                        color: 'var(--color-primary)',
                                                        borderRadius: '12px',
                                                        fontSize: 'var(--font-size-xs)',
                                                        fontWeight: 500,
                                                    }}>
                                                        <Building2 size={11} /> {c.name}
                                                    </span>
                                                ))
                                            ) : (
                                                <span className="text-muted" style={{ fontSize: 'var(--font-size-sm)' }}>Not Assigned</span>
                                            )}
                                        </div>
                                    </td>
                                    <td>
                                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                                            {(interviewer.assigned_batches || []).length > 0 ? (
                                                interviewer.assigned_batches.map(b => (
                                                    <span key={b.id} style={{
                                                        display: 'inline-flex',
                                                        alignItems: 'center',
                                                        gap: '4px',
                                                        padding: '2px 10px',
                                                        background: '#f5f3ff',
                                                        color: '#7c3aed',
                                                        borderRadius: '12px',
                                                        fontSize: 'var(--font-size-xs)',
                                                        fontWeight: 500,
                                                    }}>
                                                        <Layers size={11} /> {b.batch_name}
                                                    </span>
                                                ))
                                            ) : (
                                                <span className="text-muted" style={{ fontSize: 'var(--font-size-sm)' }}>All Batches</span>
                                            )}
                                        </div>
                                    </td>
                                    <td>
                                        <div className="table-actions">
                                            <button className="btn-icon" onClick={() => handleEdit(interviewer)} title="Edit"><Pencil size={15} /></button>
                                            <button className="btn-icon btn-icon--danger" onClick={() => setDeleteConfirm(interviewer.id)} title="Delete"><Trash2 size={15} /></button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {interviewers.length === 0 && (
                                <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--color-gray-400)', padding: 'var(--space-8)' }}>No interviewers yet</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {deleteConfirm && (
                <div className="modal-overlay" onClick={() => setDeleteConfirm(null)}>
                    <div className="modal confirm-modal" onClick={e => e.stopPropagation()}>
                        <div className="modal-body" style={{ padding: 'var(--space-8)', textAlign: 'center' }}>
                            <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'var(--color-danger-light)', color: 'var(--color-danger)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto var(--space-4)' }}>
                                <AlertTriangle size={24} />
                            </div>
                            <h3 style={{ fontSize: 'var(--font-size-lg)', fontWeight: 600, marginBottom: 'var(--space-2)' }}>Delete Interviewer?</h3>
                            <p style={{ color: 'var(--color-gray-500)', fontSize: 'var(--font-size-sm)', marginBottom: 'var(--space-6)' }}>This action cannot be undone.</p>
                            <div style={{ display: 'flex', gap: 'var(--space-3)', justifyContent: 'center' }}>
                                <button className="btn btn-secondary" onClick={() => setDeleteConfirm(null)}>Cancel</button>
                                <button className="btn btn-danger" onClick={() => handleDelete(deleteConfirm)}>Delete</button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
