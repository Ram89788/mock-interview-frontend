import { useState, useEffect } from 'react';
import { collegesAPI } from '../../services/api';
import { Building2, Plus, X, Pencil, Trash2, Users, MapPin, AlertTriangle, KeyRound, Eye, EyeOff, Check, LogIn } from 'lucide-react';
import '../Dashboard/Dashboard.css';

export default function Colleges() {
    const [colleges, setColleges] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState({ name: '', location: '' });
    const [deleteConfirm, setDeleteConfirm] = useState(null);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [saving, setSaving] = useState(false);

    // Login management state
    const [loginModal, setLoginModal] = useState(null); // college object or null
    const [loginInfo, setLoginInfo] = useState(null);
    const [loginLoading, setLoginLoading] = useState(false);
    const [loginForm, setLoginForm] = useState({ name: '', email: '', password: '' });
    const [showPassword, setShowPassword] = useState(false);
    const [loginSaving, setLoginSaving] = useState(false);

    useEffect(() => {
        loadColleges();
    }, []);

    // Auto-hide success message
    useEffect(() => {
        if (success) {
            const timer = setTimeout(() => setSuccess(''), 5000);
            return () => clearTimeout(timer);
        }
    }, [success]);

    const loadColleges = async () => {
        try {
            const data = await collegesAPI.getAll();
            setColleges(data);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!form.name || !form.location) return;
        setSaving(true);
        try {
            if (editingId) {
                const updated = await collegesAPI.update(editingId, form);
                setColleges(colleges.map(c => c.id === editingId ? { ...c, ...updated } : c));
            } else {
                const created = await collegesAPI.create(form);
                setColleges([...colleges, created]);
            }
            setForm({ name: '', location: '' });
            setShowForm(false);
            setEditingId(null);
        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    };

    const handleEdit = (college) => {
        setEditingId(college.id);
        setForm({ name: college.name, location: college.location });
        setShowForm(true);
    };

    const handleDelete = async (id) => {
        try {
            await collegesAPI.delete(id);
            setColleges(colleges.filter(c => c.id !== id));
            setDeleteConfirm(null);
        } catch (err) {
            setError(err.message);
        }
    };

    const handleCancel = () => {
        setShowForm(false);
        setEditingId(null);
        setForm({ name: '', location: '' });
    };

    // ==========================================
    // Login management handlers
    // ==========================================
    const openLoginModal = async (college) => {
        setLoginModal(college);
        setLoginLoading(true);
        setLoginInfo(null);
        setLoginForm({ name: `${college.name} Admin`, email: '', password: '' });
        setShowPassword(false);
        try {
            const info = await collegesAPI.getLoginInfo(college.id);
            setLoginInfo(info);
            if (info.hasLogin && info.user) {
                setLoginForm({ name: info.user.name, email: info.user.email, password: '' });
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setLoginLoading(false);
        }
    };

    const handleCreateLogin = async (e) => {
        e.preventDefault();
        if (!loginForm.email || !loginForm.password) {
            setError('Email and password are required.');
            return;
        }
        if (loginForm.password.length < 6) {
            setError('Password must be at least 6 characters.');
            return;
        }
        setLoginSaving(true);
        try {
            await collegesAPI.createLogin(loginModal.id, loginForm);
            setSuccess(`Login created for ${loginModal.name}! They can now login with: ${loginForm.email}`);
            // Refresh login info
            const info = await collegesAPI.getLoginInfo(loginModal.id);
            setLoginInfo(info);
            if (info.hasLogin && info.user) {
                setLoginForm({ name: info.user.name, email: info.user.email, password: '' });
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setLoginSaving(false);
        }
    };

    const handleUpdateLogin = async (e) => {
        e.preventDefault();
        setLoginSaving(true);
        try {
            await collegesAPI.updateLogin(loginModal.id, loginForm);
            setSuccess(`Login credentials updated for ${loginModal.name}.`);
            const info = await collegesAPI.getLoginInfo(loginModal.id);
            setLoginInfo(info);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoginSaving(false);
        }
    };

    const handleDeleteLogin = async () => {
        if (!window.confirm(`Remove login access for ${loginModal.name}?`)) return;
        setLoginSaving(true);
        try {
            await collegesAPI.deleteLogin(loginModal.id);
            setSuccess(`Login removed for ${loginModal.name}.`);
            setLoginInfo({ hasLogin: false });
            setLoginForm({ name: `${loginModal.name} Admin`, email: '', password: '' });
        } catch (err) {
            setError(err.message);
        } finally {
            setLoginSaving(false);
        }
    };

    if (loading) {
        return <div className="page"><p style={{ color: 'var(--color-gray-500)', textAlign: 'center', padding: 'var(--space-12)' }}>Loading colleges...</p></div>;
    }

    return (
        <div className="page" id="colleges-page">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Colleges</h1>
                    <p className="page-subtitle">Manage registered colleges and their login access</p>
                </div>
                <button className="btn btn-primary" onClick={() => setShowForm(true)} id="btn-add-college">
                    <Plus size={16} /> Add College
                </button>
            </div>

            {error && (
                <div style={{ padding: 'var(--space-3) var(--space-4)', background: 'var(--color-danger-light)', color: 'var(--color-danger)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-4)', fontSize: 'var(--font-size-sm)' }}>
                    {error}
                    <button onClick={() => setError('')} style={{ float: 'right', background: 'none', color: 'inherit', fontWeight: 600, border: 'none', cursor: 'pointer' }}>×</button>
                </div>
            )}

            {success && (
                <div style={{ padding: 'var(--space-3) var(--space-4)', background: '#ecfdf5', color: '#059669', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-4)', fontSize: 'var(--font-size-sm)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Check size={16} />
                    {success}
                    <button onClick={() => setSuccess('')} style={{ marginLeft: 'auto', background: 'none', color: 'inherit', fontWeight: 600, border: 'none', cursor: 'pointer' }}>×</button>
                </div>
            )}

            {showForm && (
                <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
                    <div className="card-header">
                        <h2 className="card-title">{editingId ? 'Edit College' : 'Add New College'}</h2>
                        <button className="btn-icon" onClick={handleCancel}><X size={18} /></button>
                    </div>
                    <form onSubmit={handleSubmit} style={{ padding: 'var(--space-6)' }}>
                        <div className="form-grid">
                            <div className="form-group">
                                <label className="form-label">College Name</label>
                                <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Enter college name" required />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Location</label>
                                <input className="form-input" value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} placeholder="City, State" required />
                            </div>
                        </div>
                        <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-5)' }}>
                            <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : editingId ? 'Update College' : 'Add College'}</button>
                            <button type="button" className="btn btn-secondary" onClick={handleCancel}>Cancel</button>
                        </div>
                    </form>
                </div>
            )}

            <div className="card" id="colleges-table">
                <div className="card-header">
                    <h2 className="card-title"><Building2 size={18} /> All Colleges</h2>
                    <span className="text-muted" style={{ fontSize: 'var(--font-size-sm)' }}>{colleges.length} colleges</span>
                </div>
                <div className="table-wrapper">
                    <table className="table">
                        <thead>
                            <tr>
                                <th>College Name</th>
                                <th>Location</th>
                                <th>Students</th>
                                <th>Login Access</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {colleges.map(college => (
                                <tr key={college.id}>
                                    <td className="text-medium">{college.name}</td>
                                    <td><span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><MapPin size={14} className="text-muted" />{college.location}</span></td>
                                    <td><span className="badge badge--primary"><Users size={12} /> {college.student_count || 0}</span></td>
                                    <td>
                                        <button
                                            className="btn btn-secondary"
                                            style={{ fontSize: '12px', padding: '4px 12px', display: 'flex', alignItems: 'center', gap: '4px' }}
                                            onClick={() => openLoginModal(college)}
                                            title="Manage login credentials"
                                        >
                                            <KeyRound size={13} /> Manage Login
                                        </button>
                                    </td>
                                    <td>
                                        <div className="table-actions">
                                            <button className="btn-icon" onClick={() => handleEdit(college)} title="Edit"><Pencil size={15} /></button>
                                            <button className="btn-icon btn-icon--danger" onClick={() => setDeleteConfirm(college.id)} title="Delete"><Trash2 size={15} /></button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {colleges.length === 0 && (
                                <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--color-gray-400)', padding: 'var(--space-8)' }}>No colleges yet. Add your first college.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Delete Confirmation Modal */}
            {deleteConfirm && (
                <div className="modal-overlay" onClick={() => setDeleteConfirm(null)}>
                    <div className="modal confirm-modal" onClick={e => e.stopPropagation()}>
                        <div className="modal-body" style={{ padding: 'var(--space-8)', textAlign: 'center' }}>
                            <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'var(--color-danger-light)', color: 'var(--color-danger)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto var(--space-4)' }}>
                                <AlertTriangle size={24} />
                            </div>
                            <h3 style={{ fontSize: 'var(--font-size-lg)', fontWeight: 600, marginBottom: 'var(--space-2)' }}>Delete College?</h3>
                            <p style={{ color: 'var(--color-gray-500)', fontSize: 'var(--font-size-sm)', marginBottom: 'var(--space-6)' }}>This will also delete all students associated with this college. This action cannot be undone.</p>
                            <div style={{ display: 'flex', gap: 'var(--space-3)', justifyContent: 'center' }}>
                                <button className="btn btn-secondary" onClick={() => setDeleteConfirm(null)}>Cancel</button>
                                <button className="btn btn-danger" onClick={() => handleDelete(deleteConfirm)}>Delete</button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* College Login Management Modal */}
            {loginModal && (
                <div className="modal-overlay" onClick={() => setLoginModal(null)}>
                    <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '480px', width: '90%' }}>
                        {/* Header */}
                        <div className="card-header" style={{ padding: 'var(--space-5) var(--space-6)', borderBottom: '1px solid var(--color-gray-200)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <div style={{
                                    width: 40, height: 40, borderRadius: '10px',
                                    background: 'linear-gradient(135deg, #6366f1, #4f46e5)',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff'
                                }}>
                                    <LogIn size={20} />
                                </div>
                                <div>
                                    <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 600, color: 'var(--color-gray-900)' }}>
                                        {loginModal.name}
                                    </h2>
                                    <p style={{ margin: 0, fontSize: '12px', color: 'var(--color-gray-500)' }}>
                                        College Login Management
                                    </p>
                                </div>
                            </div>
                            <button className="btn-icon" onClick={() => setLoginModal(null)}><X size={18} /></button>
                        </div>

                        <div style={{ padding: 'var(--space-6)' }}>
                            {loginLoading ? (
                                <p style={{ textAlign: 'center', color: 'var(--color-gray-500)', padding: 'var(--space-4)' }}>Loading...</p>
                            ) : loginInfo?.hasLogin ? (
                                /* Existing login - show update form */
                                <>
                                    <div style={{
                                        padding: 'var(--space-3) var(--space-4)', borderRadius: 'var(--radius-md)',
                                        background: '#ecfdf5', color: '#059669', fontSize: '13px', marginBottom: 'var(--space-5)',
                                        display: 'flex', alignItems: 'center', gap: '8px'
                                    }}>
                                        <Check size={16} />
                                        <span>This college has login access. Email: <strong>{loginInfo.user?.email}</strong></span>
                                    </div>
                                    <form onSubmit={handleUpdateLogin}>
                                        <div className="form-group" style={{ marginBottom: 'var(--space-4)' }}>
                                            <label className="form-label">Login Name</label>
                                            <input className="form-input" value={loginForm.name} onChange={e => setLoginForm({ ...loginForm, name: e.target.value })} placeholder="e.g. JNTU Admin" />
                                        </div>
                                        <div className="form-group" style={{ marginBottom: 'var(--space-4)' }}>
                                            <label className="form-label">Email</label>
                                            <input className="form-input" type="email" value={loginForm.email} onChange={e => setLoginForm({ ...loginForm, email: e.target.value })} placeholder="college@example.com" />
                                        </div>
                                        <div className="form-group" style={{ marginBottom: 'var(--space-5)' }}>
                                            <label className="form-label">New Password <span style={{ color: 'var(--color-gray-400)', fontWeight: 400 }}>(leave blank to keep current)</span></label>
                                            <div style={{ position: 'relative' }}>
                                                <input className="form-input" type={showPassword ? 'text' : 'password'} value={loginForm.password} onChange={e => setLoginForm({ ...loginForm, password: e.target.value })} placeholder="Enter new password" style={{ paddingRight: '40px' }} />
                                                <button type="button" onClick={() => setShowPassword(!showPassword)} style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-gray-400)' }}>
                                                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                                </button>
                                            </div>
                                        </div>
                                        <div style={{ display: 'flex', gap: 'var(--space-3)', justifyContent: 'space-between' }}>
                                            <button type="button" className="btn btn-danger" onClick={handleDeleteLogin} disabled={loginSaving} style={{ fontSize: '13px' }}>
                                                Remove Login
                                            </button>
                                            <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
                                                <button type="button" className="btn btn-secondary" onClick={() => setLoginModal(null)}>Cancel</button>
                                                <button type="submit" className="btn btn-primary" disabled={loginSaving}>
                                                    {loginSaving ? 'Saving...' : 'Update Login'}
                                                </button>
                                            </div>
                                        </div>
                                    </form>
                                </>
                            ) : (
                                /* No login - show create form */
                                <>
                                    <div style={{
                                        padding: 'var(--space-3) var(--space-4)', borderRadius: 'var(--radius-md)',
                                        background: '#fffbeb', color: '#92400e', fontSize: '13px', marginBottom: 'var(--space-5)',
                                        display: 'flex', alignItems: 'center', gap: '8px'
                                    }}>
                                        <AlertTriangle size={16} />
                                        <span>No login account exists for this college. Create one below.</span>
                                    </div>
                                    <form onSubmit={handleCreateLogin}>
                                        <div className="form-group" style={{ marginBottom: 'var(--space-4)' }}>
                                            <label className="form-label">Login Name</label>
                                            <input className="form-input" value={loginForm.name} onChange={e => setLoginForm({ ...loginForm, name: e.target.value })} placeholder="e.g. JNTU Admin" />
                                        </div>
                                        <div className="form-group" style={{ marginBottom: 'var(--space-4)' }}>
                                            <label className="form-label">Email *</label>
                                            <input className="form-input" type="email" value={loginForm.email} onChange={e => setLoginForm({ ...loginForm, email: e.target.value })} placeholder="college@example.com" required />
                                        </div>
                                        <div className="form-group" style={{ marginBottom: 'var(--space-5)' }}>
                                            <label className="form-label">Password *</label>
                                            <div style={{ position: 'relative' }}>
                                                <input className="form-input" type={showPassword ? 'text' : 'password'} value={loginForm.password} onChange={e => setLoginForm({ ...loginForm, password: e.target.value })} placeholder="Minimum 6 characters" required minLength={6} style={{ paddingRight: '40px' }} />
                                                <button type="button" onClick={() => setShowPassword(!showPassword)} style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-gray-400)' }}>
                                                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                                </button>
                                            </div>
                                        </div>
                                        <div style={{ display: 'flex', gap: 'var(--space-3)', justifyContent: 'flex-end' }}>
                                            <button type="button" className="btn btn-secondary" onClick={() => setLoginModal(null)}>Cancel</button>
                                            <button type="submit" className="btn btn-primary" disabled={loginSaving}>
                                                {loginSaving ? 'Creating...' : 'Create Login'}
                                            </button>
                                        </div>
                                    </form>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
