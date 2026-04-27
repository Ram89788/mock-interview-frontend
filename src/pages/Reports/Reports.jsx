import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { evaluationsAPI, collegesAPI, interviewersAPI, batchesAPI } from '../../services/api';
import { BarChart3, Eye, X, ClipboardCheck, Send, CheckCircle2, Mail, Download, FileSpreadsheet, Filter, Search, Layers, FolderOpen } from 'lucide-react';
import './Reports.css';
import '../Dashboard/Dashboard.css';

const evaluationSections = [
    {
        title: 'Self Introduction & Communication',
        maxMarks: 15,
        fields: [
            { key: 'score_self_intro', label: 'Clarity of Self Introduction', max: 5 },
            { key: 'score_communication', label: 'Communication Skills', max: 5 },
            { key: 'score_confidence', label: 'Confidence & Body Language', max: 5 },
        ],
    },
    {
        title: 'Technical Knowledge',
        maxMarks: 40,
        fields: [
            { key: 'score_programming', label: 'Programming Basics', max: 10 },
            { key: 'score_oops', label: 'OOP Concepts', max: 10 },
            { key: 'score_dsa', label: 'DSA Basics', max: 10 },
            { key: 'score_core_subject', label: 'Core Subject Knowledge', max: 10 },
        ],
    },
    {
        title: 'Problem Solving',
        maxMarks: 20,
        fields: [
            { key: 'score_logical', label: 'Logical Thinking', max: 10 },
            { key: 'score_approach', label: 'Approach to Solution', max: 10 },
        ],
    },
    {
        title: 'HR Evaluation',
        maxMarks: 25,
        fields: [
            { key: 'score_hr_handling', label: 'HR Question Handling', max: 10 },
            { key: 'score_strengths', label: 'Strengths & Weakness Explanation', max: 5 },
            { key: 'score_attitude', label: 'Attitude & Professionalism', max: 5 },
            { key: 'score_career', label: 'Career Clarity', max: 5 },
        ],
    },
];

const getSuggestions = (evaluation) => {
    const suggestions = [];
    if (evaluation.score_self_intro < 3) suggestions.push('Practice your self-introduction — keep it concise (60-90 seconds), structured, and confident.');
    if (evaluation.score_communication < 3) suggestions.push('Improve communication skills — join speaking clubs, practice explaining technical concepts in simple words.');
    if (evaluation.score_confidence < 3) suggestions.push('Work on body language — maintain eye contact, sit upright, practice mock interviews with peers.');
    if (evaluation.score_programming < 6) suggestions.push('Strengthen programming fundamentals — practice daily on LeetCode/HackerRank.');
    if (evaluation.score_oops < 6) suggestions.push('Revise OOP concepts — understand inheritance, polymorphism, abstraction with real-world examples.');
    if (evaluation.score_dsa < 6) suggestions.push('Dedicate time to DSA — start with arrays, strings, then trees, graphs. Solve 2-3 problems daily.');
    if (evaluation.score_core_subject < 6) suggestions.push('Review core subjects — focus on DBMS, OS, Computer Networks, Software Engineering.');
    if (evaluation.score_logical < 6) suggestions.push('Improve logical thinking — practice puzzles and aptitude questions regularly.');
    if (evaluation.score_approach < 6) suggestions.push('Learn structured problem-solving — think aloud, break problems down, discuss trade-offs.');
    if (evaluation.score_hr_handling < 6) suggestions.push('Prepare for common HR questions using the STAR method.');
    if (evaluation.score_strengths < 3) suggestions.push('Be specific about strengths/weaknesses — tie weaknesses to improvement actions.');
    if (evaluation.score_attitude < 3) suggestions.push('Work on professional demeanor — be punctual, dress formally, show enthusiasm.');
    if (evaluation.score_career < 3) suggestions.push('Develop career clarity — research roles and align your skills with career goals.');
    if (suggestions.length === 0) suggestions.push('Excellent performance! Continue practicing to maintain your skills.');
    return suggestions;
};

export default function Reports() {
    const { user } = useAuth();
    const [evaluations, setEvaluations] = useState([]);
    const [colleges, setColleges] = useState([]);
    const [interviewers, setInterviewers] = useState([]);
    const [batches, setBatches] = useState([]);
    const [selectedReport, setSelectedReport] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [sendingEmail, setSendingEmail] = useState({});
    const [emailSent, setEmailSent] = useState({});
    const [downloading, setDownloading] = useState(false);

    // Filters
    const [collegeFilter, setCollegeFilter] = useState('');
    const [interviewerFilter, setInterviewerFilter] = useState('');
    const [searchFilter, setSearchFilter] = useState('');
    const [batchFilter, setBatchFilter] = useState('');
    const [recommendationFilter, setRecommendationFilter] = useState('');
    const [scoreMinFilter, setScoreMinFilter] = useState('');
    const [scoreMaxFilter, setScoreMaxFilter] = useState('');

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const [evalsData, collegesData, interviewersData, batchesData] = await Promise.all([
                evaluationsAPI.getAll(),
                user?.role !== 'college' ? collegesAPI.getAll().catch(() => []) : Promise.resolve([]),
                user?.role !== 'college' ? interviewersAPI.getAll().catch(() => []) : Promise.resolve([]),
                batchesAPI.getAll(user?.role === 'college' ? user.collegeId : null).catch(() => []),
            ]);
            setEvaluations(evalsData);
            setColleges(collegesData);
            setInterviewers(interviewersData);
            setBatches(batchesData);

            const sentMap = {};
            evalsData.forEach(e => { if (e.email_sent) sentMap[e.id] = true; });
            setEmailSent(sentMap);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const getRecClass = (rec) => {
        if (rec === 'Highly Recommended') return 'highly';
        if (rec === 'Recommended') return 'recommended';
        if (rec === 'Needs Improvement') return 'needs';
        return 'not';
    };

    const handleSendEmail = async (evaluationId) => {
        setSendingEmail(prev => ({ ...prev, [evaluationId]: true }));
        try {
            await evaluationsAPI.sendEmail(evaluationId);
            setEmailSent(prev => ({ ...prev, [evaluationId]: true }));
        } catch (err) {
            setError(err.message);
        } finally {
            setSendingEmail(prev => ({ ...prev, [evaluationId]: false }));
        }
    };

    // ---- Download handlers ----
    const handleDownloadAll = async () => {
        setDownloading(true);
        setError('');
        try {
            const params = {};
            if (collegeFilter) params.college_id = collegeFilter;
            if (interviewerFilter) params.interviewer_id = interviewerFilter;
            if (batchFilter) params.batch_id = batchFilter;
            await evaluationsAPI.downloadReport(params);
        } catch (err) {
            setError(err.message);
        } finally {
            setDownloading(false);
        }
    };

    const handleDownloadByCollege = async (collegeId) => {
        setDownloading(true);
        setError('');
        try {
            await evaluationsAPI.downloadReport({ college_id: collegeId });
        } catch (err) {
            setError(err.message);
        } finally {
            setDownloading(false);
        }
    };

    const handleDownloadByInterviewer = async (interviewerId) => {
        setDownloading(true);
        setError('');
        try {
            await evaluationsAPI.downloadReport({ interviewer_id: interviewerId });
        } catch (err) {
            setError(err.message);
        } finally {
            setDownloading(false);
        }
    };

    const handleDownloadByBatch = async (batchId) => {
        setDownloading(true);
        setError('');
        try {
            await evaluationsAPI.downloadReport({ batch_id: batchId });
        } catch (err) {
            setError(err.message);
        } finally {
            setDownloading(false);
        }
    };

    // ---- Filtered evaluations ----
    const filtered = evaluations.filter(e => {
        const matchesCollege = !collegeFilter || e.college_name === colleges.find(c => String(c.id) === collegeFilter)?.name;
        const matchesInterviewer = !interviewerFilter || String(e.interviewer_id) === interviewerFilter;
        const matchesSearch = !searchFilter ||
            e.student_name.toLowerCase().includes(searchFilter.toLowerCase()) ||
            e.college_name.toLowerCase().includes(searchFilter.toLowerCase()) ||
            (e.interviewer_name || '').toLowerCase().includes(searchFilter.toLowerCase());
        const matchesBatch = !batchFilter || String(e.batch_id) === batchFilter;
        const matchesRecommendation = !recommendationFilter || e.recommendation_type === recommendationFilter;
        const matchesScoreMin = !scoreMinFilter || e.total_score >= parseInt(scoreMinFilter);
        const matchesScoreMax = !scoreMaxFilter || e.total_score <= parseInt(scoreMaxFilter);
        return matchesCollege && matchesInterviewer && matchesSearch && matchesBatch && matchesRecommendation && matchesScoreMin && matchesScoreMax;
    });

    // ---- Unique colleges & interviewers in the current data ----
    const collegesInData = [...new Map(evaluations.map(e => [e.college_name, e])).values()];
    const interviewersInData = [...new Map(evaluations.filter(e => e.interviewer_id).map(e => [e.interviewer_id, e])).values()];

    const clearAllFilters = () => {
        setCollegeFilter('');
        setInterviewerFilter('');
        setSearchFilter('');
        setBatchFilter('');
        setRecommendationFilter('');
        setScoreMinFilter('');
        setScoreMaxFilter('');
    };

    const hasActiveFilters = collegeFilter || interviewerFilter || searchFilter || batchFilter || recommendationFilter || scoreMinFilter || scoreMaxFilter;
    
    // Filter batches based on selected college
    const filteredBatches = batches.filter(b => !collegeFilter || String(b.college_id) === String(collegeFilter));

    if (loading) {
        return <div className="page"><p style={{ color: 'var(--color-gray-500)', textAlign: 'center', padding: 'var(--space-12)' }}>Loading reports...</p></div>;
    }

    return (
        <div className="page" id="reports-page">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Reports</h1>
                    <p className="page-subtitle">View evaluation reports, filter by college or interviewer, and download as Excel</p>
                </div>
                <button
                    className="btn btn-primary"
                    onClick={handleDownloadAll}
                    disabled={downloading || filtered.length === 0}
                    id="btn-download-all"
                    style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                    {downloading ? (
                        <><span className="btn-spinner-sm" /> Downloading...</>
                    ) : (
                        <><Download size={16} /> Download {collegeFilter || interviewerFilter || batchFilter ? 'Filtered' : 'All'} Reports</>
                    )}
                </button>
            </div>

            {error && (
                <div style={{ padding: 'var(--space-3) var(--space-4)', background: 'var(--color-danger-light)', color: 'var(--color-danger)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-4)', fontSize: 'var(--font-size-sm)' }}>
                    {error}
                    <button onClick={() => setError('')} style={{ float: 'right', background: 'none', color: 'inherit', fontWeight: 600, border: 'none', cursor: 'pointer' }}>×</button>
                </div>
            )}

            {/* ======== DOWNLOAD BY COLLEGE SECTION ======== */}
            {colleges.length > 0 && (
                <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
                    <div className="card-header">
                        <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <FileSpreadsheet size={18} /> Download Reports by College
                        </h2>
                    </div>
                    <div style={{ padding: 'var(--space-4) var(--space-6)', display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
                        {colleges.map(college => {
                            const count = evaluations.filter(e => e.college_name === college.name).length;
                            return (
                                <button
                                    key={college.id}
                                    className="download-college-btn"
                                    onClick={() => handleDownloadByCollege(college.id)}
                                    disabled={downloading || count === 0}
                                    title={count === 0 ? 'No evaluations for this college' : `Download ${count} report(s)`}
                                >
                                    <Download size={14} />
                                    <span className="download-college-name">{college.name}</span>
                                    <span className="download-college-count">{count}</span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* ======== DOWNLOAD BY INTERVIEWER SECTION ======== */}
            {interviewersInData.length > 0 && (
                <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
                    <div className="card-header">
                        <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <FileSpreadsheet size={18} /> Download Reports by Interviewer
                        </h2>
                    </div>
                    <div style={{ padding: 'var(--space-4) var(--space-6)', display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
                        {interviewersInData.map(intv => {
                            const count = evaluations.filter(e => e.interviewer_id === intv.interviewer_id).length;
                            return (
                                <button
                                    key={intv.interviewer_id}
                                    className="download-college-btn download-interviewer-btn"
                                    onClick={() => handleDownloadByInterviewer(intv.interviewer_id)}
                                    disabled={downloading}
                                >
                                    <Download size={14} />
                                    <span className="download-college-name">{intv.interviewer_name}</span>
                                    <span className="download-college-count">{count}</span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* ======== DOWNLOAD BY BATCH SECTION ======== */}
            {batches.length > 0 && (
                <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
                    <div className="card-header">
                        <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <FolderOpen size={18} /> Download Reports by Batch
                        </h2>
                    </div>
                    <div style={{ padding: 'var(--space-4) var(--space-6)', display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
                        {filteredBatches.map(batch => {
                            const count = evaluations.filter(e => String(e.batch_id) === String(batch.id)).length;
                            return (
                                <button
                                    key={batch.id}
                                    className="download-college-btn download-batch-btn"
                                    onClick={() => handleDownloadByBatch(batch.id)}
                                    disabled={downloading || count === 0}
                                    title={count === 0 ? 'No evaluations for this batch' : `Download ${count} report(s)`}
                                >
                                    <Download size={14} />
                                    <span className="download-college-name">{batch.batch_name}</span>
                                    {batch.college_name && user?.role !== 'college' && (
                                        <span style={{ fontSize: '11px', color: 'var(--color-gray-400)', fontWeight: 400 }}>({batch.college_name})</span>
                                    )}
                                    <span className="download-college-count">{count}</span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* ======== FILTERS ======== */}
            <div className="reports-filter-panel">
                <div className="reports-filter-row">
                    <div className="form-input-wrapper" style={{ flex: 1, minWidth: 200 }}>
                        <Search size={16} className="form-input-icon" />
                        <input
                            className="form-input form-input--icon"
                            placeholder="Search by student, college, or interviewer..."
                            value={searchFilter}
                            onChange={e => setSearchFilter(e.target.value)}
                        />
                    </div>
                    {colleges.length > 0 && (
                        <select className="form-select" style={{ width: 'auto', minWidth: 160 }} value={collegeFilter} onChange={e => { setCollegeFilter(e.target.value); setBatchFilter(''); }}>
                            <option value="">All Colleges</option>
                            {colleges.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </select>
                    )}
                    {interviewersInData.length > 0 && (
                        <select className="form-select" style={{ width: 'auto', minWidth: 160 }} value={interviewerFilter} onChange={e => setInterviewerFilter(e.target.value)}>
                            <option value="">All Interviewers</option>
                            {interviewersInData.map(intv => (
                                <option key={intv.interviewer_id} value={intv.interviewer_id}>{intv.interviewer_name}</option>
                            ))}
                        </select>
                    )}
                </div>
                <div className="reports-filter-row">
                    {filteredBatches.length > 0 && (
                        <select className="form-select" style={{ width: 'auto', minWidth: 160 }} value={batchFilter} onChange={e => setBatchFilter(e.target.value)}>
                            <option value="">All Batches</option>
                            {filteredBatches.map(b => <option key={b.id} value={b.id}>{b.batch_name}</option>)}
                        </select>
                    )}
                    <select className="form-select" style={{ width: 'auto', minWidth: 180 }} value={recommendationFilter} onChange={e => setRecommendationFilter(e.target.value)}>
                        <option value="">All Recommendations</option>
                        <option value="Highly Recommended">Highly Recommended</option>
                        <option value="Recommended">Recommended</option>
                        <option value="Not Recommended">Not Recommended</option>
                    </select>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                        <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-gray-500)', whiteSpace: 'nowrap' }}>Score:</span>
                        <input
                            className="form-input"
                            type="number"
                            placeholder="Min"
                            min="0" max="100"
                            value={scoreMinFilter}
                            onChange={e => setScoreMinFilter(e.target.value)}
                            style={{ width: 80 }}
                        />
                        <span style={{ color: 'var(--color-gray-400)' }}>—</span>
                        <input
                            className="form-input"
                            type="number"
                            placeholder="Max"
                            min="0" max="100"
                            value={scoreMaxFilter}
                            onChange={e => setScoreMaxFilter(e.target.value)}
                            style={{ width: 80 }}
                        />
                    </div>
                    {hasActiveFilters && (
                        <button className="btn btn-sm btn-secondary" onClick={clearAllFilters} style={{ whiteSpace: 'nowrap' }}>
                            <X size={14} /> Clear Filters
                        </button>
                    )}
                </div>
            </div>

            {/* ======== EVALUATIONS TABLE ======== */}
            <div className="card" id="reports-table">
                <div className="card-header">
                    <h2 className="card-title"><BarChart3 size={18} /> Evaluation Reports</h2>
                    <span className="text-muted" style={{ fontSize: 'var(--font-size-sm)' }}>{filtered.length} evaluations</span>
                </div>
                <div className="table-wrapper">
                    <table className="table">
                        <thead>
                            <tr>
                                <th>Student Name</th>
                                <th>College</th>
                                <th>Interviewer</th>
                                <th>Total Score</th>
                                <th>Recommendation</th>
                                <th>Date</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.map((evaluation) => (
                                <tr key={evaluation.id}>
                                    <td className="text-medium">{evaluation.student_name}</td>
                                    <td>{evaluation.college_name}</td>
                                    <td>{evaluation.interviewer_name || 'N/A'}</td>
                                    <td>
                                        <span className="score-display">
                                            <span className="score-value">{evaluation.total_score}</span>
                                            <span className="score-max">/100</span>
                                        </span>
                                    </td>
                                    <td>
                                        <span className={`rec-badge rec-badge--${getRecClass(evaluation.recommendation)}`}>
                                            {evaluation.recommendation}
                                        </span>
                                    </td>
                                    <td className="text-muted">{new Date(evaluation.created_at).toLocaleDateString()}</td>
                                    <td>
                                        <div className="table-actions">
                                            <button className="btn btn-sm btn-secondary" onClick={() => setSelectedReport(evaluation)}>
                                                <Eye size={14} /> View
                                            </button>
                                            {emailSent[evaluation.id] ? (
                                                <span className="email-sent-badge"><CheckCircle2 size={12} /> Sent</span>
                                            ) : (
                                                <button className="btn btn-sm btn-primary" onClick={() => handleSendEmail(evaluation.id)} disabled={sendingEmail[evaluation.id]}>
                                                    {sendingEmail[evaluation.id] ? (<><span className="btn-spinner-sm" /> Sending</>) : (<><Mail size={14} /> Email</>)}
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {filtered.length === 0 && (
                                <tr><td colSpan={7} style={{ textAlign: 'center', color: 'var(--color-gray-400)', padding: 'var(--space-8)' }}>No evaluations found</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* ======== REPORT DETAIL MODAL ======== */}
            {selectedReport && (
                <div className="modal-overlay" onClick={() => setSelectedReport(null)}>
                    <div className="modal modal--wide" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header modal-header--blue">
                            <h2 className="modal-title" style={{ color: 'white' }}>
                                <ClipboardCheck size={20} /> CRT Mock Interview Report
                            </h2>
                            <button className="modal-close modal-close--white" onClick={() => setSelectedReport(null)}>
                                <X size={18} />
                            </button>
                        </div>
                        <div className="modal-body">
                            <div className="report-info-grid">
                                <div className="report-info-item">
                                    <span className="report-info-label">Student</span>
                                    <span className="report-info-value">{selectedReport.student_name}</span>
                                </div>
                                <div className="report-info-item">
                                    <span className="report-info-label">College</span>
                                    <span className="report-info-value">{selectedReport.college_name}</span>
                                </div>
                                <div className="report-info-item">
                                    <span className="report-info-label">Interviewer</span>
                                    <span className="report-info-value">{selectedReport.interviewer_name || 'N/A'}</span>
                                </div>
                                <div className="report-info-item">
                                    <span className="report-info-label">Date</span>
                                    <span className="report-info-value">{new Date(selectedReport.created_at).toLocaleDateString()}</span>
                                </div>
                            </div>

                            <div className="report-score-header">
                                <div>
                                    <span className="report-score-big">{selectedReport.total_score}</span>
                                    <span className="report-score-max">/ 100</span>
                                </div>
                                <span className={`rec-badge rec-badge--${getRecClass(selectedReport.recommendation)}`}>
                                    {selectedReport.recommendation}
                                </span>
                            </div>

                            <div className="report-sections">
                                {evaluationSections.map((section, sIdx) => {
                                    const sectionTotal = section.fields.reduce((sum, f) => sum + (selectedReport[f.key] || 0), 0);
                                    const percentage = Math.round((sectionTotal / section.maxMarks) * 100);
                                    return (
                                        <div className="report-section" key={sIdx}>
                                            <div className="report-section-header-row">
                                                <h4 className="report-section-title">{section.title}</h4>
                                                <span className="report-section-total">{sectionTotal}/{section.maxMarks}</span>
                                            </div>
                                            <div className="report-section-progress">
                                                <div className={`report-section-progress-fill ${percentage >= 70 ? 'bar-green' : percentage >= 45 ? 'bar-amber' : 'bar-red'}`} style={{ width: `${percentage}%` }} />
                                            </div>
                                            <div className="report-score-items">
                                                {section.fields.map(field => (
                                                    <div className="report-score-item" key={field.key}>
                                                        <span>{field.label}</span>
                                                        <span className="report-score-chip">{selectedReport[field.key] || 0}/{field.max}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            <div className="report-feedback">
                                {selectedReport.strengths_text && (
                                    <div className="report-feedback-item">
                                        <h4 className="report-feedback-label">💪 Strengths</h4>
                                        <p className="report-feedback-text">{selectedReport.strengths_text}</p>
                                    </div>
                                )}
                                {selectedReport.improvements && (
                                    <div className="report-feedback-item">
                                        <h4 className="report-feedback-label">📈 Areas of Improvement</h4>
                                        <p className="report-feedback-text">{selectedReport.improvements}</p>
                                    </div>
                                )}
                                {selectedReport.comments && (
                                    <div className="report-feedback-item">
                                        <h4 className="report-feedback-label">📝 Interviewer Comments</h4>
                                        <p className="report-feedback-text">{selectedReport.comments}</p>
                                    </div>
                                )}
                            </div>

                            <div className="report-suggestions-section">
                                <h4 className="report-feedback-label">🎯 Personalized Improvement Suggestions</h4>
                                <ul className="report-suggestions-list">
                                    {getSuggestions(selectedReport).map((s, i) => <li key={i}>{s}</li>)}
                                </ul>
                            </div>

                            <div className="report-modal-email">
                                {emailSent[selectedReport.id] ? (
                                    <div className="report-modal-email-sent">
                                        <CheckCircle2 size={16} /> Report sent to {selectedReport.student_email}
                                    </div>
                                ) : (
                                    <button className="btn btn-primary" onClick={() => handleSendEmail(selectedReport.id)} disabled={sendingEmail[selectedReport.id]}>
                                        {sendingEmail[selectedReport.id] ? (<><span className="btn-spinner-sm" /> Sending...</>) : (<><Send size={16} /> Send Report to {selectedReport.student_email}</>)}
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
