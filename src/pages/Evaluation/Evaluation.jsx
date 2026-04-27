import { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { collegesAPI, studentsAPI, evaluationsAPI, batchesAPI } from '../../services/api';
import {
    Building2, Users, ClipboardCheck, CheckCircle2, Send, ChevronRight, ChevronLeft,
    User, Mail, ArrowRight, Inbox, Layers, Search
} from 'lucide-react';
import './Evaluation.css';
import '../Dashboard/Dashboard.css';

const evaluationSections = [
    {
        title: 'Self Introduction & Communication',
        maxMarks: 15,
        fields: [
            { key: 'selfIntro', dbKey: 'score_self_intro', label: 'Clarity of Self Introduction', max: 5 },
            { key: 'communication', dbKey: 'score_communication', label: 'Communication Skills', max: 5 },
            { key: 'confidence', dbKey: 'score_confidence', label: 'Confidence & Body Language', max: 5 },
        ],
    },
    {
        title: 'Technical Knowledge',
        maxMarks: 40,
        fields: [
            { key: 'programming', dbKey: 'score_programming', label: 'Programming Basics', max: 10 },
            { key: 'oops', dbKey: 'score_oops', label: 'OOP Concepts', max: 10 },
            { key: 'dsa', dbKey: 'score_dsa', label: 'DSA Basics', max: 10 },
            { key: 'coreSubject', dbKey: 'score_core_subject', label: 'Core Subject Knowledge', max: 10 },
        ],
    },
    {
        title: 'Problem Solving',
        maxMarks: 20,
        fields: [
            { key: 'logical', dbKey: 'score_logical', label: 'Logical Thinking', max: 10 },
            { key: 'approach', dbKey: 'score_approach', label: 'Approach to Solution', max: 10 },
        ],
    },
    {
        title: 'HR Evaluation',
        maxMarks: 25,
        fields: [
            { key: 'hrHandling', dbKey: 'score_hr_handling', label: 'HR Question Handling', max: 10 },
            { key: 'strengths', dbKey: 'score_strengths', label: 'Strengths & Weakness Explanation', max: 5 },
            { key: 'attitude', dbKey: 'score_attitude', label: 'Attitude & Professionalism', max: 5 },
            { key: 'career', dbKey: 'score_career', label: 'Career Clarity', max: 5 },
        ],
    },
];

const getSuggestions = (scores) => {
    const suggestions = [];
    if ((scores.selfIntro || 0) < 3) suggestions.push('Practice your self-introduction — keep it concise (60-90 seconds), structured, and confident.');
    if ((scores.communication || 0) < 3) suggestions.push('Improve communication skills — join speaking clubs, practice explaining technical concepts in simple words.');
    if ((scores.confidence || 0) < 3) suggestions.push('Work on body language — maintain eye contact, sit upright, practice mock interviews with peers.');
    if ((scores.programming || 0) < 6) suggestions.push('Strengthen programming fundamentals — practice daily on LeetCode/HackerRank.');
    if ((scores.oops || 0) < 6) suggestions.push('Revise OOP concepts — understand inheritance, polymorphism, abstraction with real-world examples.');
    if ((scores.dsa || 0) < 6) suggestions.push('Dedicate time to DSA — start with arrays, strings, then trees, graphs. Solve 2-3 problems daily.');
    if ((scores.coreSubject || 0) < 6) suggestions.push('Review core subjects — focus on DBMS, OS, Computer Networks, Software Engineering.');
    if ((scores.logical || 0) < 6) suggestions.push('Improve logical thinking — practice puzzles and aptitude questions regularly.');
    if ((scores.approach || 0) < 6) suggestions.push('Learn structured problem-solving — think aloud, break problems down, discuss trade-offs.');
    if ((scores.hrHandling || 0) < 6) suggestions.push('Prepare for common HR questions using the STAR method.');
    if ((scores.strengths || 0) < 3) suggestions.push('Be specific about strengths/weaknesses — tie weaknesses to improvement actions.');
    if ((scores.attitude || 0) < 3) suggestions.push('Work on professional demeanor — be punctual, dress formally, show enthusiasm.');
    if ((scores.career || 0) < 3) suggestions.push('Develop career clarity — research roles and align your skills with career goals.');
    if (suggestions.length === 0) suggestions.push('Excellent performance! Continue practicing to maintain your skills.');
    return suggestions;
};

export default function Evaluation() {
    const { user } = useAuth();
    const [step, setStep] = useState('select-college');
    const [colleges, setColleges] = useState([]);
    const [batches, setBatches] = useState([]);
    const [students, setStudents] = useState([]);
    const [selectedCollege, setSelectedCollege] = useState(null);
    const [selectedBatch, setSelectedBatch] = useState(null);
    const [selectedStudent, setSelectedStudent] = useState(null);
    const [scores, setScores] = useState({});
    const [feedback, setFeedback] = useState({ strengths: '', improvements: '', comments: '' });
    const [submitted, setSubmitted] = useState(false);
    const [submittedData, setSubmittedData] = useState(null);
    const [emailSending, setEmailSending] = useState(false);
    const [emailSent, setEmailSent] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [studentSearch, setStudentSearch] = useState('');

    // Check if the interviewer has batch assignments
    const hasBatchAssignments = user?.role === 'interviewer' && user?.assignedBatchIds?.length > 0;

    useEffect(() => {
        loadColleges();
    }, []);

    const loadColleges = async () => {
        try {
            const data = await collegesAPI.getAll();
            // If interviewer, filter to only their assigned colleges
            if (user?.role === 'interviewer' && user?.assignedCollegeIds?.length > 0) {
                const filtered = data.filter(c => user.assignedCollegeIds.includes(c.id));
                setColleges(filtered);
            } else {
                setColleges(data);
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleCollegeSelect = async (college) => {
        setSelectedCollege(college);
        try {
            if (hasBatchAssignments) {
                // Load batches for this college that are assigned to this interviewer
                const allBatches = await batchesAPI.getAll(college.id);
                const assignedBatchIds = user.assignedBatchIds || [];
                const filteredBatches = allBatches.filter(b => assignedBatchIds.includes(b.id));
                setBatches(filteredBatches);

                if (filteredBatches.length === 1) {
                    // Auto-select if only one batch
                    handleBatchSelect(filteredBatches[0], college);
                } else if (filteredBatches.length > 1) {
                    setStep('select-batch');
                } else {
                    // No batches assigned for this college, show all students
                    const data = await studentsAPI.getAll(college.id);
                    setStudents(data);
                    setStep('select-student');
                }
            } else {
                // No batch assignments — show all students from the college
                const data = await studentsAPI.getAll(college.id);
                setStudents(data);
                setStep('select-student');
            }
        } catch (err) {
            setError(err.message);
        }
    };

    const handleBatchSelect = async (batch, college = null) => {
        const c = college || selectedCollege;
        setSelectedBatch(batch);
        try {
            const data = await studentsAPI.getAll(c.id, batch.id);
            setStudents(data);
            setStep('select-student');
        } catch (err) {
            setError(err.message);
        }
    };

    const handleStudentSelect = (student) => {
        setSelectedStudent(student);
    };

    const handleStartEvaluation = () => {
        if (selectedStudent) setStep('evaluate');
    };

    const handleScoreChange = (key, value, max) => {
        const num = Math.min(Math.max(0, parseInt(value) || 0), max);
        setScores(prev => ({ ...prev, [key]: num }));
    };

    const totalScore = useMemo(() => {
        return evaluationSections.reduce((total, section) =>
            total + section.fields.reduce((sTotal, field) => sTotal + (scores[field.key] || 0), 0), 0);
    }, [scores]);

    const recommendation = useMemo(() => {
        if (totalScore >= 80) return 'Highly Recommended';
        if (totalScore >= 60) return 'Recommended';
        if (totalScore >= 40) return 'Needs Improvement';
        return 'Not Recommended';
    }, [totalScore]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const payload = {
                student_id: selectedStudent.id,
            };
            // Map scores to db keys
            evaluationSections.forEach(section => {
                section.fields.forEach(field => {
                    payload[field.dbKey] = scores[field.key] || 0;
                });
            });
            payload.strengths_text = feedback.strengths;
            payload.improvements = feedback.improvements;
            payload.comments = feedback.comments;

            const result = await evaluationsAPI.create(payload);
            setSubmittedData(result);
            setSubmitted(true);
            setStep('completed');
        } catch (err) {
            setError(err.message);
        }
    };

    const handleSendEmail = async () => {
        if (!submittedData) return;
        setEmailSending(true);
        try {
            await evaluationsAPI.sendEmail(submittedData.id);
            setEmailSent(true);
        } catch (err) {
            setError(err.message);
        } finally {
            setEmailSending(false);
        }
    };

    const handleNewEvaluation = () => {
        // Go back to student selection (not college) so interviewer can pick another student from same batch
        setStep('select-student');
        setSelectedStudent(null);
        setScores({});
        setFeedback({ strengths: '', improvements: '', comments: '' });
        setSubmitted(false);
        setSubmittedData(null);
        setEmailSent(false);
        setEmailSending(false);
        setStudentSearch('');
        // Reload students to get updated evaluation status
        if (selectedCollege) {
            studentsAPI.getAll(selectedCollege.id, selectedBatch?.id).then(data => setStudents(data)).catch(() => {});
        }
    };

    // Build steps dynamically based on whether batch selection is needed
    const steps = [
        { key: 'select-college', label: 'College' },
        ...(hasBatchAssignments ? [{ key: 'select-batch', label: 'Batch' }] : []),
        { key: 'select-student', label: 'Student' },
        { key: 'evaluate', label: 'Evaluate' },
        { key: 'completed', label: 'Complete' },
    ];

    const currentStepIndex = steps.findIndex(s => s.key === step);

    if (loading) {
        return <div className="page"><p style={{ color: 'var(--color-gray-500)', textAlign: 'center', padding: 'var(--space-12)' }}>Loading...</p></div>;
    }

    return (
        <div className="page" id="evaluation-page">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Evaluation</h1>
                    <p className="page-subtitle">Conduct mock interview evaluations</p>
                </div>
            </div>

            {error && (
                <div style={{ padding: 'var(--space-3) var(--space-4)', background: 'var(--color-danger-light)', color: 'var(--color-danger)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-4)', fontSize: 'var(--font-size-sm)' }}>
                    {error}
                    <button onClick={() => setError('')} style={{ float: 'right', background: 'none', color: 'inherit', fontWeight: 600 }}>×</button>
                </div>
            )}

            {/* Stepper */}
            <div className="eval-stepper">
                {steps.map((s, i) => (
                    <div key={s.key} style={{ display: 'flex', alignItems: 'center' }}>
                        <div className={`eval-step ${i === currentStepIndex ? 'eval-step--active' : ''} ${i < currentStepIndex ? 'eval-step--done' : ''}`}>
                            <div className="eval-step-circle">{i < currentStepIndex ? <CheckCircle2 size={16} /> : i + 1}</div>
                            <span className="eval-step-label">{s.label}</span>
                        </div>
                        {i < steps.length - 1 && <div className={`eval-step-line ${i < currentStepIndex ? 'eval-step-line--done' : ''}`} />}
                    </div>
                ))}
            </div>

            {/* Step 1 - Select College */}
            {step === 'select-college' && (
                <div className="card">
                    <div className="eval-selection-card">
                        <div className="eval-selection-icon"><Building2 size={36} /></div>
                        <h2 className="eval-selection-title">Select a College</h2>
                        <p className="eval-selection-desc">
                            {user?.role === 'interviewer'
                                ? 'Choose from your assigned colleges'
                                : 'Choose the college to evaluate students from'}
                        </p>
                        <div style={{ maxWidth: 400, margin: '0 auto' }}>
                            <select className="form-select" value={selectedCollege?.id || ''} onChange={e => {
                                const c = colleges.find(col => col.id === parseInt(e.target.value));
                                if (c) handleCollegeSelect(c);
                            }}>
                                <option value="">-- Select College --</option>
                                {colleges.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                            </select>
                        </div>
                    </div>
                </div>
            )}

            {/* Step 1.5 - Select Batch (only for interviewers with batch assignments) */}
            {step === 'select-batch' && (
                <div className="card">
                    <div className="card-header">
                        <h2 className="card-title"><Layers size={18} /> Select Batch from {selectedCollege?.name}</h2>
                        <button className="btn btn-secondary btn-sm" onClick={() => { setStep('select-college'); setSelectedBatch(null); }}>
                            <ChevronLeft size={14} /> Back
                        </button>
                    </div>
                    <div style={{ padding: 'var(--space-6)' }}>
                        {batches.length > 0 ? (
                            <div style={{
                                display: 'grid',
                                gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
                                gap: 'var(--space-4)',
                            }}>
                                {batches.map(batch => (
                                    <div
                                        key={batch.id}
                                        onClick={() => handleBatchSelect(batch)}
                                        style={{
                                            padding: 'var(--space-5)',
                                            border: '2px solid var(--color-gray-200)',
                                            borderRadius: 'var(--radius-lg)',
                                            cursor: 'pointer',
                                            transition: 'all 0.2s ease',
                                            background: 'white',
                                            display: 'flex',
                                            flexDirection: 'column',
                                            gap: 'var(--space-2)',
                                        }}
                                        onMouseEnter={e => {
                                            e.currentTarget.style.borderColor = '#7c3aed';
                                            e.currentTarget.style.background = '#faf5ff';
                                            e.currentTarget.style.transform = 'translateY(-2px)';
                                            e.currentTarget.style.boxShadow = '0 4px 12px rgba(124, 58, 237, 0.15)';
                                        }}
                                        onMouseLeave={e => {
                                            e.currentTarget.style.borderColor = 'var(--color-gray-200)';
                                            e.currentTarget.style.background = 'white';
                                            e.currentTarget.style.transform = 'none';
                                            e.currentTarget.style.boxShadow = 'none';
                                        }}
                                    >
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                                            <div style={{
                                                width: 36,
                                                height: 36,
                                                borderRadius: 'var(--radius-md)',
                                                background: 'linear-gradient(135deg, #7c3aed, #a855f7)',
                                                color: 'white',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                flexShrink: 0,
                                            }}>
                                                <Layers size={18} />
                                            </div>
                                            <div>
                                                <div style={{ fontWeight: 600, fontSize: 'var(--font-size-md)', color: 'var(--color-gray-800)' }}>
                                                    {batch.batch_name}
                                                </div>
                                                {batch.year && (
                                                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-400)' }}>
                                                        Year: {batch.year}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                        <div style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '6px',
                                            marginTop: 'var(--space-2)',
                                            padding: 'var(--space-2) var(--space-3)',
                                            background: 'var(--color-gray-50)',
                                            borderRadius: 'var(--radius-sm)',
                                            fontSize: 'var(--font-size-xs)',
                                            color: 'var(--color-gray-500)',
                                        }}>
                                            <Users size={12} />
                                            {batch.student_count || 0} Students
                                        </div>
                                        {batch.description && (
                                            <p style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-400)', margin: 0 }}>
                                                {batch.description}
                                            </p>
                                        )}
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="eval-empty-state"><Inbox size={48} /><p>No batches assigned for this college</p></div>
                        )}
                    </div>
                </div>
            )}

            {/* Step 2 - Select Student */}
            {step === 'select-student' && (
                <div className="card">
                    <div className="card-header">
                        <h2 className="card-title">
                            <Users size={18} /> Select Student from {selectedCollege?.name}
                            {selectedBatch && (
                                <span style={{
                                    marginLeft: 8,
                                    padding: '2px 10px',
                                    background: '#f5f3ff',
                                    color: '#7c3aed',
                                    borderRadius: '12px',
                                    fontSize: 'var(--font-size-xs)',
                                    fontWeight: 500,
                                    verticalAlign: 'middle',
                                }}>
                                    <Layers size={11} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                                    {selectedBatch.batch_name}
                                </span>
                            )}
                        </h2>
                        <button className="btn btn-secondary btn-sm" onClick={() => {
                            if (selectedBatch && batches.length > 1) {
                                setStep('select-batch');
                                setSelectedBatch(null);
                            } else {
                                setStep('select-college');
                                setSelectedBatch(null);
                            }
                            setSelectedStudent(null);
                        }}>
                            <ChevronLeft size={14} /> Back
                        </button>
                    </div>
                    <div style={{ padding: 'var(--space-6)' }}>
                        {students.length > 0 ? (
                            <>
                                {/* Search Bar */}
                                <div className="eval-student-search-wrapper">
                                    <Search size={18} className="eval-student-search-icon" />
                                    <input
                                        type="text"
                                        className="eval-student-search-input"
                                        placeholder={`Search students by name${selectedBatch ? ` in ${selectedBatch.batch_name}` : ''}...`}
                                        value={studentSearch}
                                        onChange={e => setStudentSearch(e.target.value)}
                                        id="student-search-input"
                                    />
                                    {studentSearch && (
                                        <button
                                            className="eval-student-search-clear"
                                            onClick={() => setStudentSearch('')}
                                            title="Clear search"
                                        >
                                            ×
                                        </button>
                                    )}
                                </div>
                                {(() => {
                                    const filteredStudents = students.filter(s =>
                                        s.name.toLowerCase().includes(studentSearch.toLowerCase())
                                    );
                                    return filteredStudents.length > 0 ? (
                                        <div className="eval-student-grid">
                                            {filteredStudents.map(student => (
                                                <div key={student.id}
                                                    className={`eval-student-card ${selectedStudent?.id === student.id ? 'eval-student-card--selected' : ''} ${student.is_evaluated ? 'eval-student-card--evaluated' : ''}`}
                                                    onClick={() => handleStudentSelect(student)}>
                                                    <div className="eval-student-avatar-wrapper">
                                                        <div className={`eval-student-avatar ${student.is_evaluated ? 'eval-student-avatar--evaluated' : ''}`}>
                                                            {student.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                                                        </div>
                                                        {student.is_evaluated && (
                                                            <div className="eval-student-evaluated-badge" title="Interview Completed">
                                                                <CheckCircle2 size={16} />
                                                            </div>
                                                        )}
                                                    </div>
                                                    <div className="eval-student-info">
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                            <span className="eval-student-name">{student.name}</span>
                                                            {student.is_evaluated && (
                                                                <span className="eval-evaluated-tag">✓ Evaluated</span>
                                                            )}
                                                        </div>
                                                        <span className="eval-student-detail">{student.branch} • {student.year}</span>
                                                        <span className="eval-student-detail">{student.email}</span>
                                                        {student.batch_name && (
                                                            <span className="eval-student-detail" style={{ color: '#7c3aed', fontWeight: 500 }}>
                                                                📦 {student.batch_name}
                                                            </span>
                                                        )}
                                                    </div>
                                                    {selectedStudent?.id === student.id && <CheckCircle2 size={20} className="eval-student-check" />}
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="eval-empty-state" style={{ padding: 'var(--space-8) var(--space-6)' }}>
                                            <Search size={40} style={{ opacity: 0.4 }} />
                                            <p>No students found matching "{studentSearch}"</p>
                                            <button
                                                className="btn btn-secondary btn-sm"
                                                style={{ marginTop: 'var(--space-3)' }}
                                                onClick={() => setStudentSearch('')}
                                            >
                                                Clear Search
                                            </button>
                                        </div>
                                    );
                                })()}
                                <div style={{ marginTop: 'var(--space-6)', display: 'flex', justifyContent: 'flex-end' }}>
                                    <button className="btn btn-primary" disabled={!selectedStudent} onClick={handleStartEvaluation}>
                                        Start Evaluation <ArrowRight size={16} />
                                    </button>
                                </div>
                            </>
                        ) : (
                            <div className="eval-empty-state"><Inbox size={48} /><p>No students found{selectedBatch ? ` in batch "${selectedBatch.batch_name}"` : ' in this college'}</p></div>
                        )}
                    </div>
                </div>
            )}

            {/* Step 3 - Evaluation Form */}
            {step === 'evaluate' && selectedStudent && (
                <form onSubmit={handleSubmit}>
                    {/* Student Banner */}
                    <div className="eval-student-banner">
                        <div className="eval-student-banner-avatar">{selectedStudent.name.split(' ').map(n => n[0]).join('').slice(0, 2)}</div>
                        <div className="eval-student-banner-info">
                            <h3>{selectedStudent.name}</h3>
                            <p>{selectedCollege?.name} • {selectedStudent.branch} • {selectedStudent.year}
                                {selectedBatch && ` • ${selectedBatch.batch_name}`}
                            </p>
                        </div>
                    </div>

                    {/* Score Sections */}
                    {evaluationSections.map((section, sIdx) => (
                        <div className="card" key={sIdx} style={{ marginBottom: 'var(--space-5)' }}>
                            <div style={{ padding: 'var(--space-5) var(--space-6)' }}>
                                <div className="eval-section-header">
                                    <h3 className="eval-section-title">{section.title}</h3>
                                    <span className="eval-section-max">Max: {section.maxMarks}</span>
                                </div>
                                <div className="eval-fields">
                                    {section.fields.map(field => (
                                        <div className="eval-field" key={field.key}>
                                            <div className="eval-field-info">
                                                <span className="eval-field-label">{field.label}</span>
                                                <span className="eval-field-max">Max: {field.max}</span>
                                            </div>
                                            <input type="number" className="eval-field-input" min="0" max={field.max}
                                                value={scores[field.key] || ''}
                                                onChange={e => handleScoreChange(field.key, e.target.value, field.max)}
                                                placeholder="0" />
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    ))}

                    {/* Total Score */}
                    <div className="eval-total-card">
                        <div className="eval-total-left">
                            <span className="eval-total-label">Total Score</span>
                            <span className="eval-total-value">{totalScore}/100</span>
                        </div>
                        <div className="eval-total-bar">
                            <div className="eval-total-bar-fill" style={{ width: `${totalScore}%` }} />
                        </div>
                        <div className="eval-total-right">
                            <span className="eval-total-label">Recommendation</span>
                            <span style={{ fontWeight: 600, color: totalScore >= 80 ? 'var(--color-success)' : totalScore >= 60 ? 'var(--color-primary)' : totalScore >= 40 ? 'var(--color-warning)' : 'var(--color-danger)' }}>
                                {recommendation}
                            </span>
                        </div>
                    </div>

                    {/* Feedback */}
                    <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
                        <div style={{ padding: 'var(--space-5) var(--space-6)' }}>
                            <h3 className="eval-section-title" style={{ marginBottom: 'var(--space-4)' }}>Feedback & Comments</h3>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
                                <div className="form-group">
                                    <label className="form-label">Strengths</label>
                                    <textarea className="form-textarea" value={feedback.strengths} onChange={e => setFeedback({ ...feedback, strengths: e.target.value })} placeholder="What did the student do well?" rows={3} />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Areas of Improvement</label>
                                    <textarea className="form-textarea" value={feedback.improvements} onChange={e => setFeedback({ ...feedback, improvements: e.target.value })} placeholder="Where can the student improve?" rows={3} />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Additional Comments</label>
                                    <textarea className="form-textarea" value={feedback.comments} onChange={e => setFeedback({ ...feedback, comments: e.target.value })} placeholder="Any other observations..." rows={3} />
                                </div>
                            </div>
                        </div>
                    </div>

                    <div style={{ display: 'flex', gap: 'var(--space-3)', justifyContent: 'flex-end' }}>
                        <button type="button" className="btn btn-secondary" onClick={() => setStep('select-student')}>
                            <ChevronLeft size={16} /> Back
                        </button>
                        <button type="submit" className="btn btn-primary btn-lg">
                            <ClipboardCheck size={18} /> Submit Evaluation
                        </button>
                    </div>
                </form>
            )}

            {/* Step 4 - Completed */}
            {step === 'completed' && submitted && submittedData && (
                <div>
                    <div className="eval-success-banner">
                        <CheckCircle2 size={32} />
                        <div>
                            <h3>Evaluation Submitted Successfully!</h3>
                            <p>{selectedStudent?.name}'s mock interview has been evaluated.</p>
                        </div>
                    </div>

                    {/* Report Preview */}
                    <div className="report-preview-card">
                        <div className="report-preview-header">
                            <div className="report-preview-logo"><ClipboardCheck size={20} /> CRT Mock Interview Report</div>
                            <div className="report-preview-date">{new Date().toLocaleDateString()}</div>
                        </div>
                        <div className="report-preview-student">
                            <div className="report-preview-avatar">{selectedStudent?.name?.split(' ').map(n => n[0]).join('').slice(0, 2)}</div>
                            <div>
                                <h3>{selectedStudent?.name}</h3>
                                <p>{selectedCollege?.name} • {selectedStudent?.branch}
                                    {selectedBatch && ` • ${selectedBatch.batch_name}`}
                                </p>
                                <p>{selectedStudent?.email}</p>
                            </div>
                        </div>
                        <div className="report-preview-score-banner">
                            <div className="report-preview-score-main">
                                <span className="report-preview-score-num">{submittedData.total_score}</span>
                                <span className="report-preview-score-max">/100</span>
                            </div>
                            <span className={`rec-badge rec-badge--${submittedData.total_score >= 80 ? 'highly' : submittedData.total_score >= 60 ? 'recommended' : submittedData.total_score >= 40 ? 'needs' : 'not'}`}>
                                {submittedData.recommendation}
                            </span>
                        </div>
                        <div className="report-preview-sections">
                            {evaluationSections.map((section, sIdx) => {
                                const sectionTotal = section.fields.reduce((sum, f) => sum + (scores[f.key] || 0), 0);
                                const percentage = Math.round((sectionTotal / section.maxMarks) * 100);
                                return (
                                    <div className="report-preview-section" key={sIdx}>
                                        <div className="report-preview-section-header">
                                            <span className="report-preview-section-title">{section.title}</span>
                                            <span className="report-preview-section-score">{sectionTotal}/{section.maxMarks}</span>
                                        </div>
                                        <div className="report-preview-section-bar">
                                            <div className={`report-preview-section-bar-fill ${percentage >= 70 ? 'bar-green' : percentage >= 45 ? 'bar-amber' : 'bar-red'}`} style={{ width: `${percentage}%` }} />
                                        </div>
                                        <div className="report-preview-section-fields">
                                            {section.fields.map(field => (
                                                <div className="report-preview-field" key={field.key}>
                                                    <span>{field.label}</span>
                                                    <span style={{ fontWeight: 600 }}>{scores[field.key] || 0}/{field.max}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                        {feedback.strengths && (
                            <div className="report-preview-feedback">
                                <h4>💪 Strengths</h4>
                                <p>{feedback.strengths}</p>
                            </div>
                        )}
                        <div className="report-preview-suggestions">
                            <h4>🎯 Improvement Suggestions</h4>
                            <ul>{getSuggestions(scores).map((s, i) => <li key={i}>{s}</li>)}</ul>
                        </div>
                    </div>

                    {/* Email Action */}
                    <div className="eval-email-actions">
                        <div className="eval-email-info">
                            <Mail size={18} />
                            <div>
                                <div className="eval-email-label">Send Report to Student</div>
                                <div className="eval-email-address">{selectedStudent?.email}</div>
                            </div>
                        </div>
                        {emailSent ? (
                            <div className="eval-email-sent"><CheckCircle2 size={16} /> Report Sent Successfully!</div>
                        ) : (
                            <button className="btn btn-primary" onClick={handleSendEmail} disabled={emailSending}>
                                {emailSending ? (<><span className="btn-spinner" /> Sending...</>) : (<><Send size={16} /> Send Email Report</>)}
                            </button>
                        )}
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'center', marginTop: 'var(--space-6)' }}>
                        <button className="btn btn-primary btn-lg" onClick={handleNewEvaluation}>
                            <ClipboardCheck size={18} /> Start New Evaluation
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
