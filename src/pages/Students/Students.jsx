import { useState, useEffect, useRef } from 'react';
import { studentsAPI, collegesAPI, batchesAPI } from '../../services/api';
import { useFilters } from '../../context/FilterContext';
import { Users, Plus, X, Trash2, Search, Upload, Download, FileSpreadsheet, CheckCircle, AlertTriangle, FileX, Pencil } from 'lucide-react';
import '../Dashboard/Dashboard.css';

export default function Students() {
    const { filters, setPageFilter } = useFilters();
    const filter = filters.students.search;
    const collegeFilter = filters.students.collegeFilter;
    const batchFilter = filters.students.batchFilter;
    const setFilter = (v) => setPageFilter('students', 'search', v);
    const setCollegeFilter = (v) => { setPageFilter('students', 'collegeFilter', v); setPageFilter('students', 'batchFilter', ''); };
    const setBatchFilter = (v) => setPageFilter('students', 'batchFilter', v);

    const [students, setStudents] = useState([]);
    const [colleges, setColleges] = useState([]);
    const [allBatches, setAllBatches] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [showBulkUpload, setShowBulkUpload] = useState(false);
    const [form, setForm] = useState({ name: '', email: '', phone: '', college_id: '', branch: '', year: '', batch_id: '' });
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);
    const [batchDeleting, setBatchDeleting] = useState(false);

    // Edit state
    const [editingStudent, setEditingStudent] = useState(null);
    const [editForm, setEditForm] = useState({ name: '', email: '', phone: '', college_id: '', branch: '', year: '', batch_id: '' });
    const [editSaving, setEditSaving] = useState(false);

    // Bulk upload state
    const [selectedFile, setSelectedFile] = useState(null);
    const [bulkCollegeId, setBulkCollegeId] = useState('');
    const [bulkBatchId, setBulkBatchId] = useState('');
    const [uploading, setUploading] = useState(false);
    const [uploadResult, setUploadResult] = useState(null);
    const [dragActive, setDragActive] = useState(false);
    const fileInputRef = useRef(null);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const [studentsData, collegesData, batchesData] = await Promise.all([
                studentsAPI.getAll(),
                collegesAPI.getAll(),
                batchesAPI.getAll(),
            ]);
            setStudents(studentsData);
            setColleges(collegesData);
            setAllBatches(batchesData);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleFormCollegeChange = (e) => {
        const college_id = e.target.value;
        setForm({ ...form, college_id, batch_id: '' });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!form.name || !form.email || !form.college_id) return;
        setSaving(true);
        try {
            const created = await studentsAPI.create({
                ...form,
                college_id: parseInt(form.college_id),
                batch_id: form.batch_id ? parseInt(form.batch_id) : null,
            });
            setStudents([...students, created]);
            setForm({ name: '', email: '', phone: '', college_id: '', branch: '', year: '', batch_id: '' });
            setShowForm(false);
        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id) => {
        if (!confirm('Are you sure you want to delete this student?')) return;
        try {
            await studentsAPI.delete(id);
            setStudents(students.filter(s => s.id !== id));
        } catch (err) {
            setError(err.message);
        }
    };

    const handleBatchDelete = async () => {
        if (!batchFilter) return;
        const batchObj = allBatches.find(b => String(b.id) === batchFilter);
        const batchStudents = students.filter(s => String(s.batch_id) === batchFilter);
        if (batchStudents.length === 0) {
            setError('No students found in this batch.');
            return;
        }
        const batchLabel = batchObj ? batchObj.batch_name : `Batch #${batchFilter}`;
        if (!confirm(`Are you sure you want to delete ALL ${batchStudents.length} student(s) in "${batchLabel}"? This action cannot be undone.`)) return;
        setBatchDeleting(true);
        setError('');
        try {
            await studentsAPI.deleteByBatch(batchFilter);
            setStudents(prev => prev.filter(s => String(s.batch_id) !== batchFilter));
        } catch (err) {
            setError(err.message);
        } finally {
            setBatchDeleting(false);
        }
    };

    // ---- Edit Handlers ----
    const handleEditClick = (student) => {
        setEditingStudent(student);
        setEditForm({
            name: student.name || '',
            email: student.email || '',
            phone: student.phone || '',
            college_id: String(student.college_id || ''),
            branch: student.branch || '',
            year: student.year || '',
            batch_id: String(student.batch_id || ''),
        });
        setShowForm(false);
        setShowBulkUpload(false);
    };

    const handleEditCollegeChange = (e) => {
        const college_id = e.target.value;
        setEditForm({ ...editForm, college_id, batch_id: '' });
    };

    const handleEditCancel = () => {
        setEditingStudent(null);
        setEditForm({ name: '', email: '', phone: '', college_id: '', branch: '', year: '', batch_id: '' });
    };

    const handleEditSubmit = async (e) => {
        e.preventDefault();
        if (!editForm.name || !editForm.email || !editForm.college_id) return;
        setEditSaving(true);
        try {
            const updated = await studentsAPI.update(editingStudent.id, {
                ...editForm,
                college_id: parseInt(editForm.college_id),
                batch_id: editForm.batch_id ? parseInt(editForm.batch_id) : null,
            });
            setStudents(students.map(s => s.id === editingStudent.id ? updated : s));
            setEditingStudent(null);
            setEditForm({ name: '', email: '', phone: '', college_id: '', branch: '', year: '', batch_id: '' });
        } catch (err) {
            setError(err.message);
        } finally {
            setEditSaving(false);
        }
    };

    // ---- Bulk Upload Handlers ----
    const handleDrag = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === 'dragenter' || e.type === 'dragover') {
            setDragActive(true);
        } else if (e.type === 'dragleave') {
            setDragActive(false);
        }
    };

    const handleDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            handleFileSelect(e.dataTransfer.files[0]);
        }
    };

    const handleFileSelect = (file) => {
        const allowedExts = ['.csv', '.xls', '.xlsx'];
        const ext = file.name.toLowerCase().slice(file.name.lastIndexOf('.'));
        if (!allowedExts.includes(ext)) {
            setError('Only .csv, .xls, and .xlsx files are allowed.');
            return;
        }
        if (file.size > 5 * 1024 * 1024) {
            setError('File size must be less than 5 MB.');
            return;
        }
        setSelectedFile(file);
        setUploadResult(null);
    };

    const handleBulkUpload = async () => {
        if (!selectedFile) return;
        setUploading(true);
        setUploadResult(null);
        setError('');
        try {
            const result = await studentsAPI.bulkUploadFile(selectedFile, {
                college_id: bulkCollegeId,
                batch_id: bulkBatchId,
            });
            setUploadResult(result);
            if (result.successful > 0) {
                await loadData();
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setUploading(false);
        }
    };

    const handleDownloadTemplate = async (format) => {
        try {
            await studentsAPI.downloadTemplate(format);
        } catch (err) {
            setError(err.message);
        }
    };

    const closeBulkUpload = () => {
        setShowBulkUpload(false);
        setSelectedFile(null);
        setUploadResult(null);
        setDragActive(false);
    };

    const formatFileSize = (bytes) => {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    };

    const filtered = students.filter(s => {
        const matchesSearch = !filter || s.name.toLowerCase().includes(filter.toLowerCase()) || s.email.toLowerCase().includes(filter.toLowerCase());
        const matchesCollege = !collegeFilter || String(s.college_id) === collegeFilter;
        const matchesBatch = !batchFilter || String(s.batch_id) === batchFilter;
        return matchesSearch && matchesCollege && matchesBatch;
    });

    if (loading) {
        return <div className="page"><p style={{ color: 'var(--color-gray-500)', textAlign: 'center', padding: 'var(--space-12)' }}>Loading students...</p></div>;
    }

    return (
        <div className="page" id="students-page">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Students</h1>
                    <p className="page-subtitle">Manage student records across colleges</p>
                </div>
                <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
                    <button className="btn btn-secondary" onClick={() => { setShowBulkUpload(true); setShowForm(false); setEditingStudent(null); }} id="btn-bulk-upload" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Upload size={16} /> Bulk Upload
                    </button>
                    <button className="btn btn-primary" onClick={() => { setShowForm(true); setShowBulkUpload(false); setEditingStudent(null); }} id="btn-add-student">
                        <Plus size={16} /> Add Student
                    </button>
                </div>
            </div>

            {error && (
                <div style={{ padding: 'var(--space-3) var(--space-4)', background: 'var(--color-danger-light)', color: 'var(--color-danger)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-4)', fontSize: 'var(--font-size-sm)' }}>
                    {error}
                    <button onClick={() => setError('')} style={{ float: 'right', background: 'none', color: 'inherit', fontWeight: 600, border: 'none', cursor: 'pointer' }}>×</button>
                </div>
            )}

            {/* ======== EDIT STUDENT FORM ======== */}
            {editingStudent && (
                <div className="card" style={{ marginBottom: 'var(--space-6)', borderColor: '#6366f1', borderWidth: '2px' }}>
                    <div className="card-header" style={{ background: 'linear-gradient(135deg, #eef2ff 0%, #e0e7ff 100%)' }}>
                        <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <Pencil size={18} /> Edit Student — {editingStudent.name}
                        </h2>
                        <button className="btn-icon" onClick={handleEditCancel}><X size={18} /></button>
                    </div>
                    <form onSubmit={handleEditSubmit} style={{ padding: 'var(--space-6)' }}>
                        <div className="form-grid">
                            <div className="form-group">
                                <label className="form-label">Full Name *</label>
                                <input className="form-input" value={editForm.name} onChange={e => setEditForm({ ...editForm, name: e.target.value })} placeholder="Student name" required />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Email Address *</label>
                                <input className="form-input" type="email" value={editForm.email} onChange={e => setEditForm({ ...editForm, email: e.target.value })} placeholder="student@email.com" required />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Phone</label>
                                <input className="form-input" value={editForm.phone} onChange={e => setEditForm({ ...editForm, phone: e.target.value })} placeholder="Phone number" />
                            </div>
                            <div className="form-group">
                                <label className="form-label">College *</label>
                                <select className="form-select" value={editForm.college_id} onChange={handleEditCollegeChange} required>
                                    <option value="">Select College</option>
                                    {colleges.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                </select>
                            </div>
                            {editForm.college_id && (
                                <div className="form-group">
                                    <label className="form-label">Batch</label>
                                    <select className="form-select" value={editForm.batch_id} onChange={e => setEditForm({ ...editForm, batch_id: e.target.value })}>
                                        <option value="">No Batch (General)</option>
                                        {allBatches.filter(b => b.college_id === parseInt(editForm.college_id)).map(b => (
                                            <option key={b.id} value={b.id}>{b.batch_name}</option>
                                        ))}
                                    </select>
                                </div>
                            )}
                            <div className="form-group">
                                <label className="form-label">Branch</label>
                                <input className="form-input" value={editForm.branch} onChange={e => setEditForm({ ...editForm, branch: e.target.value })} placeholder="Computer Science" />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Year</label>
                                <select className="form-select" value={editForm.year} onChange={e => setEditForm({ ...editForm, year: e.target.value })}>
                                    <option value="">Select Year</option>
                                    <option value="1st Year">1st Year</option>
                                    <option value="2nd Year">2nd Year</option>
                                    <option value="3rd Year">3rd Year</option>
                                    <option value="4th Year">4th Year</option>
                                </select>
                            </div>
                        </div>
                        <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-5)' }}>
                            <button type="submit" className="btn btn-primary" disabled={editSaving} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                {editSaving ? 'Saving...' : (<><Pencil size={15} /> Update Student</>)}
                            </button>
                            <button type="button" className="btn btn-secondary" onClick={handleEditCancel}>Cancel</button>
                        </div>
                    </form>
                </div>
            )}

            {/* ======== BULK UPLOAD MODAL ======== */}
            {showBulkUpload && (
                <div className="card" style={{ marginBottom: 'var(--space-6)', overflow: 'visible' }}>
                    <div className="card-header">
                        <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <FileSpreadsheet size={20} /> Bulk Upload Students
                        </h2>
                        <button className="btn-icon" onClick={closeBulkUpload}><X size={18} /></button>
                    </div>
                    <div style={{ padding: 'var(--space-6)' }}>
                        {/* College/Batch Selection for Bulk */}
                        <div className="form-grid" style={{ marginBottom: 'var(--space-4)' }}>
                            <div className="form-group">
                                <label className="form-label">College (Optional)</label>
                                <select className="form-select" value={bulkCollegeId} onChange={e => { setBulkCollegeId(e.target.value); setBulkBatchId(''); }}>
                                    <option value="">Auto-resolve from file</option>
                                    {colleges.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                </select>
                                <p style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-400)', marginTop: 4 }}>
                                    If selected, all students will be added to this college.
                                </p>
                            </div>
                            <div className="form-group">
                                <label className="form-label">Batch (Optional)</label>
                                <select className="form-select" value={bulkBatchId} onChange={e => setBulkBatchId(e.target.value)}>
                                    <option value="">{bulkCollegeId ? 'No specific batch' : 'Auto-resolve from file'}</option>
                                    {(bulkCollegeId
                                        ? allBatches.filter(b => b.college_id === parseInt(bulkCollegeId))
                                        : allBatches
                                    ).map(b => (
                                        <option key={b.id} value={b.id}>
                                            {bulkCollegeId ? b.batch_name : `${b.batch_name} (${colleges.find(c => c.id === b.college_id)?.name || 'Unknown'})`}
                                        </option>
                                    ))}
                                </select>
                                <p style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-400)', marginTop: 4 }}>
                                    {bulkCollegeId
                                        ? 'All students will be assigned to this batch.'
                                        : 'Select a batch to assign all students, or leave as auto-resolve to read from file.'}
                                </p>
                            </div>
                        </div>

                        {/* Download Template */}
                        <div style={{
                            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                            padding: 'var(--space-4)', marginBottom: 'var(--space-5)',
                            background: 'linear-gradient(135deg, #eef2ff 0%, #e0e7ff 100%)',
                            borderRadius: 'var(--radius-lg)', border: '1px solid #c7d2fe'
                        }}>
                            <div>
                                <p style={{ fontWeight: 600, fontSize: 'var(--font-size-sm)', color: '#3730a3', margin: 0 }}>
                                    📋 Download Template
                                </p>
                                <p style={{ fontSize: 'var(--font-size-xs)', color: '#4338ca', margin: '4px 0 0 0' }}>
                                    Use the template to format your data correctly. Columns: Name, Email, Phone, College, Branch, Year, Batch
                                </p>
                            </div>
                            <div style={{ display: 'flex', gap: 'var(--space-2)', flexShrink: 0 }}>
                                <button className="btn btn-secondary" onClick={() => handleDownloadTemplate('xlsx')}
                                    style={{ fontSize: 'var(--font-size-xs)', padding: '6px 12px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                    <Download size={14} /> .xlsx
                                </button>
                                <button className="btn btn-secondary" onClick={() => handleDownloadTemplate('csv')}
                                    style={{ fontSize: 'var(--font-size-xs)', padding: '6px 12px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                    <Download size={14} /> .csv
                                </button>
                            </div>
                        </div>

                        {/* Drag & Drop Zone */}
                        <div
                            onDragEnter={handleDrag}
                            onDragLeave={handleDrag}
                            onDragOver={handleDrag}
                            onDrop={handleDrop}
                            onClick={() => fileInputRef.current?.click()}
                            style={{
                                border: `2px dashed ${dragActive ? '#6366f1' : selectedFile ? '#22c55e' : '#cbd5e1'}`,
                                borderRadius: 'var(--radius-lg)',
                                padding: 'var(--space-8)',
                                textAlign: 'center',
                                cursor: 'pointer',
                                transition: 'all 0.2s ease',
                                background: dragActive ? '#f0f0ff' : selectedFile ? '#f0fdf4' : 'var(--color-gray-50)',
                                marginBottom: 'var(--space-5)',
                            }}
                        >
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept=".csv,.xls,.xlsx"
                                onChange={(e) => { if (e.target.files[0]) handleFileSelect(e.target.files[0]); }}
                                style={{ display: 'none' }}
                            />
                            {selectedFile ? (
                                <div>
                                    <div style={{
                                        width: 56, height: 56, borderRadius: '50%',
                                        background: 'linear-gradient(135deg, #dcfce7 0%, #bbf7d0 100%)',
                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                        margin: '0 auto var(--space-3)'
                                    }}>
                                        <FileSpreadsheet size={24} color="#16a34a" />
                                    </div>
                                    <p style={{ fontWeight: 600, color: '#15803d', margin: '0 0 4px 0', fontSize: 'var(--font-size-sm)' }}>
                                        {selectedFile.name}
                                    </p>
                                    <p style={{ color: '#4ade80', margin: 0, fontSize: 'var(--font-size-xs)' }}>
                                        {formatFileSize(selectedFile.size)} • Click or drag to replace
                                    </p>
                                </div>
                            ) : (
                                <div>
                                    <div style={{
                                        width: 56, height: 56, borderRadius: '50%',
                                        background: dragActive
                                            ? 'linear-gradient(135deg, #e0e7ff 0%, #c7d2fe 100%)'
                                            : 'linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%)',
                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                        margin: '0 auto var(--space-3)',
                                        transition: 'all 0.2s ease',
                                    }}>
                                        <Upload size={24} color={dragActive ? '#6366f1' : '#94a3b8'} />
                                    </div>
                                    <p style={{ fontWeight: 600, color: 'var(--color-gray-700)', margin: '0 0 4px 0', fontSize: 'var(--font-size-sm)' }}>
                                        {dragActive ? 'Drop your file here' : 'Drag & drop your file here'}
                                    </p>
                                    <p style={{ color: 'var(--color-gray-400)', margin: 0, fontSize: 'var(--font-size-xs)' }}>
                                        or click to browse • Supports .xlsx, .xls, .csv (max 5MB)
                                    </p>
                                </div>
                            )}
                        </div>

                        {/* Upload Button */}
                        <div style={{ display: 'flex', gap: 'var(--space-3)', justifyContent: 'flex-end' }}>
                            <button className="btn btn-secondary" onClick={closeBulkUpload}>Cancel</button>
                            <button
                                className="btn btn-primary"
                                onClick={handleBulkUpload}
                                disabled={!selectedFile || uploading}
                                style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                            >
                                {uploading ? (
                                    <>
                                        <span className="spinner" style={{
                                            width: 16, height: 16, border: '2px solid rgba(255,255,255,0.3)',
                                            borderTopColor: '#fff', borderRadius: '50%',
                                            animation: 'spin 0.6s linear infinite', display: 'inline-block'
                                        }}></span>
                                        Uploading...
                                    </>
                                ) : (
                                    <>
                                        <Upload size={16} /> Upload Students
                                    </>
                                )}
                            </button>
                        </div>

                        {/* Upload Results */}
                        {uploadResult && (
                            <div style={{ marginTop: 'var(--space-5)' }}>
                                {/* Summary */}
                                <div style={{
                                    display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 'var(--space-3)',
                                    marginBottom: 'var(--space-4)',
                                }}>
                                    <div style={{
                                        padding: 'var(--space-4)', borderRadius: 'var(--radius-md)',
                                        background: '#f8fafc', border: '1px solid #e2e8f0', textAlign: 'center',
                                    }}>
                                        <p style={{ fontSize: '1.5rem', fontWeight: 700, color: '#334155', margin: 0 }}>{uploadResult.total_in_file}</p>
                                        <p style={{ fontSize: 'var(--font-size-xs)', color: '#64748b', margin: '2px 0 0' }}>Total Rows</p>
                                    </div>
                                    <div style={{
                                        padding: 'var(--space-4)', borderRadius: 'var(--radius-md)',
                                        background: '#f0fdf4', border: '1px solid #bbf7d0', textAlign: 'center',
                                    }}>
                                        <p style={{ fontSize: '1.5rem', fontWeight: 700, color: '#16a34a', margin: 0 }}>{uploadResult.successful}</p>
                                        <p style={{ fontSize: 'var(--font-size-xs)', color: '#22c55e', margin: '2px 0 0' }}>Successful</p>
                                    </div>
                                    <div style={{
                                        padding: 'var(--space-4)', borderRadius: 'var(--radius-md)',
                                        background: uploadResult.failed > 0 ? '#fef2f2' : '#f8fafc',
                                        border: `1px solid ${uploadResult.failed > 0 ? '#fecaca' : '#e2e8f0'}`, textAlign: 'center',
                                    }}>
                                        <p style={{ fontSize: '1.5rem', fontWeight: 700, color: uploadResult.failed > 0 ? '#dc2626' : '#64748b', margin: 0 }}>{uploadResult.failed}</p>
                                        <p style={{ fontSize: 'var(--font-size-xs)', color: uploadResult.failed > 0 ? '#ef4444' : '#64748b', margin: '2px 0 0' }}>Failed</p>
                                    </div>
                                </div>

                                {/* Success banner */}
                                {uploadResult.successful > 0 && (
                                    <div style={{
                                        display: 'flex', alignItems: 'center', gap: '8px', padding: 'var(--space-3) var(--space-4)',
                                        background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 'var(--radius-md)',
                                        color: '#15803d', fontSize: 'var(--font-size-sm)', marginBottom: 'var(--space-3)',
                                    }}>
                                        <CheckCircle size={18} />
                                        <span><strong>{uploadResult.successful}</strong> student(s) were added successfully!</span>
                                    </div>
                                )}

                                {/* Error details */}
                                {uploadResult.errors && uploadResult.errors.length > 0 && (
                                    <div style={{
                                        border: '1px solid #fecaca', borderRadius: 'var(--radius-md)', overflow: 'hidden',
                                    }}>
                                        <div style={{
                                            display: 'flex', alignItems: 'center', gap: '8px',
                                            padding: 'var(--space-3) var(--space-4)',
                                            background: '#fef2f2', color: '#991b1b',
                                            fontSize: 'var(--font-size-sm)', fontWeight: 600,
                                        }}>
                                            <AlertTriangle size={16} />
                                            {uploadResult.errors.length} row(s) failed — see details below
                                        </div>
                                        <div style={{ maxHeight: 240, overflowY: 'auto' }}>
                                            <table className="table" style={{ margin: 0 }}>
                                                <thead>
                                                    <tr style={{ background: '#fff5f5' }}>
                                                        <th style={{ fontSize: 'var(--font-size-xs)' }}>Row</th>
                                                        <th style={{ fontSize: 'var(--font-size-xs)' }}>Name</th>
                                                        <th style={{ fontSize: 'var(--font-size-xs)' }}>Email</th>
                                                        <th style={{ fontSize: 'var(--font-size-xs)' }}>Error(s)</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {uploadResult.errors.map((err, i) => (
                                                        <tr key={i}>
                                                            <td style={{ fontSize: 'var(--font-size-xs)' }}>{err.row || '—'}</td>
                                                            <td style={{ fontSize: 'var(--font-size-xs)' }}>{err.name}</td>
                                                            <td style={{ fontSize: 'var(--font-size-xs)', color: '#64748b' }}>{err.email}</td>
                                                            <td style={{ fontSize: 'var(--font-size-xs)', color: '#dc2626' }}>
                                                                {(err.errors || [err.error]).join(', ')}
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
                    </div>
                </div>
            )}

            {/* ======== ADD SINGLE STUDENT FORM ======== */}
            {showForm && (
                <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
                    <div className="card-header">
                        <h2 className="card-title">Add New Student</h2>
                        <button className="btn-icon" onClick={() => setShowForm(false)}><X size={18} /></button>
                    </div>
                    <form onSubmit={handleSubmit} style={{ padding: 'var(--space-6)' }}>
                        <div className="form-grid">
                            <div className="form-group">
                                <label className="form-label">Full Name *</label>
                                <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Student name" required />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Email Address *</label>
                                <input className="form-input" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="student@email.com" required />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Phone</label>
                                <input className="form-input" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="Phone number" />
                            </div>
                            <div className="form-group">
                                <label className="form-label">College *</label>
                                <select className="form-select" value={form.college_id} onChange={handleFormCollegeChange} required>
                                    <option value="">Select College</option>
                                    {colleges.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                </select>
                            </div>
                            {form.college_id && (
                                <div className="form-group">
                                    <label className="form-label">Batch</label>
                                    <select className="form-select" value={form.batch_id} onChange={e => setForm({ ...form, batch_id: e.target.value })}>
                                        <option value="">No Batch (General)</option>
                                        {allBatches.filter(b => b.college_id === parseInt(form.college_id)).map(b => (
                                            <option key={b.id} value={b.id}>{b.batch_name}</option>
                                        ))}
                                    </select>
                                </div>
                            )}
                            <div className="form-group">
                                <label className="form-label">Branch</label>
                                <input className="form-input" value={form.branch} onChange={e => setForm({ ...form, branch: e.target.value })} placeholder="Computer Science" />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Year</label>
                                <select className="form-select" value={form.year} onChange={e => setForm({ ...form, year: e.target.value })}>
                                    <option value="">Select Year</option>
                                    <option value="1st Year">1st Year</option>
                                    <option value="2nd Year">2nd Year</option>
                                    <option value="3rd Year">3rd Year</option>
                                    <option value="4th Year">4th Year</option>
                                </select>
                            </div>
                        </div>
                        <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-5)' }}>
                            <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Add Student'}</button>
                            <button type="button" className="btn btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
                        </div>
                    </form>
                </div>
            )}

            {/* Filters */}
            <div style={{ display: 'flex', gap: 'var(--space-3)', marginBottom: 'var(--space-5)', flexWrap: 'wrap' }}>
                <div className="form-input-wrapper" style={{ flex: 1, minWidth: 200 }}>
                    <Search size={16} className="form-input-icon" />
                    <input className="form-input form-input--icon" placeholder="Search students..." value={filter} onChange={e => setFilter(e.target.value)} />
                </div>
                <select className="form-select" style={{ width: 'auto', minWidth: 180 }} value={collegeFilter} onChange={e => { setCollegeFilter(e.target.value); setBatchFilter(''); }}>
                    <option value="">All Colleges</option>
                    {colleges.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <select className="form-select" style={{ width: 'auto', minWidth: 180 }} value={batchFilter} onChange={e => setBatchFilter(e.target.value)} disabled={!collegeFilter}>
                    <option value="">All Batches</option>
                    {allBatches.filter(b => !collegeFilter || String(b.college_id) === collegeFilter).map(b => (
                        <option key={b.id} value={b.id}>{b.batch_name}</option>
                    ))}
                </select>
                {batchFilter && (
                    <button
                        className="btn btn-secondary"
                        onClick={handleBatchDelete}
                        disabled={batchDeleting}
                        title="Delete all students in the selected batch"
                        style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#dc2626', borderColor: '#fecaca', background: '#fef2f2' }}
                        id="btn-delete-batch-students"
                    >
                        <Trash2 size={15} />
                        {batchDeleting ? 'Deleting...' : 'Delete Batch Students'}
                    </button>
                )}
            </div>

            <div className="card" id="students-table">
                <div className="card-header">
                    <h2 className="card-title"><Users size={18} /> All Students</h2>
                    <span className="text-muted" style={{ fontSize: 'var(--font-size-sm)' }}>{filtered.length} students</span>
                </div>
                <div className="table-wrapper">
                    <table className="table">
                        <thead>
                            <tr>
                                <th>Name</th>
                                <th>Email</th>
                                <th>College</th>
                                <th>Batch</th>
                                <th>Branch</th>
                                <th>Year</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.map(student => (
                                <tr key={student.id}>
                                    <td className="text-medium">{student.name}</td>
                                    <td className="text-muted">{student.email}</td>
                                    <td>{student.college_name}</td>
                                    <td>
                                        {student.batch_name ? (
                                            <span style={{ padding: '2px 8px', background: '#f5f3ff', color: '#7c3aed', borderRadius: '10px', fontSize: 'var(--font-size-xs)', fontWeight: 500 }}>
                                                {student.batch_name}
                                            </span>
                                        ) : '—'}
                                    </td>
                                    <td>{student.branch || '—'}</td>
                                    <td>{student.year || '—'}</td>
                                    <td>
                                        <div className="table-actions">
                                            <button
                                                className="btn-icon"
                                                onClick={() => handleEditClick(student)}
                                                title="Edit Student"
                                                style={{ color: '#6366f1' }}
                                            >
                                                <Pencil size={15} />
                                            </button>
                                            <button className="btn-icon btn-icon--danger" onClick={() => handleDelete(student.id)} title="Delete"><Trash2 size={15} /></button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {filtered.length === 0 && (
                                <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--color-gray-400)', padding: 'var(--space-8)' }}>No students found</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Spinner animation */}
            <style>{`
                @keyframes spin {
                    to { transform: rotate(360deg); }
                }
            `}</style>
        </div>
    );
}
