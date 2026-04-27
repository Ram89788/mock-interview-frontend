import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { collegesAPI, batchesAPI, comparePerformanceAPI } from '../../services/api';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
    ResponsiveContainer, Legend, Cell
} from 'recharts';
import {
    GitCompareArrows, Building2, Layers,
    TrendingUp, TrendingDown, Users, Target,
    BarChart3, TableProperties, Check, AlertCircle, Search, FileDown
} from 'lucide-react';
import {
    Document, Packer, Paragraph, Table, TableRow, TableCell,
    TextRun, HeadingLevel, WidthType, AlignmentType,
    BorderStyle, ShadingType
} from 'docx';
import { saveAs } from 'file-saver';
import '../Dashboard/Dashboard.css';
import './BatchComparison.css';

const CHART_COLORS = [
    '#2563eb', '#059669', '#d97706', '#dc2626', '#7c3aed',
    '#0891b2', '#e11d48', '#4f46e5', '#ca8a04', '#16a34a',
];

export default function BatchComparison() {
    const { user } = useAuth();

    // Filter state
    const [colleges, setColleges] = useState([]);
    const [batches, setBatches] = useState([]);
    const [selectedCollege, setSelectedCollege] = useState('');
    const [selectedBatches, setSelectedBatches] = useState([]);

    // Results state
    const [results, setResults] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [searchFilter, setSearchFilter] = useState('');

    // View mode: 'table' | 'chart'
    const [viewMode, setViewMode] = useState('table');

    // Load colleges on mount
    useEffect(() => {
        loadColleges();
    }, []);

    // Load batches when college changes
    useEffect(() => {
        if (selectedCollege) {
            loadBatches(selectedCollege);
        } else {
            setBatches([]);
            setSelectedBatches([]);
        }
        setResults(null);
    }, [selectedCollege]);

    const loadColleges = async () => {
        try {
            const data = await collegesAPI.getAll();
            setColleges(data);
        } catch (err) {
            setError(err.message);
        }
    };

    const loadBatches = async (collegeId) => {
        try {
            const data = await batchesAPI.getAll(collegeId);
            setBatches(data);
            setSelectedBatches([]);
        } catch (err) {
            setError(err.message);
        }
    };

    const toggleBatch = (batchId) => {
        setSelectedBatches(prev =>
            prev.includes(batchId)
                ? prev.filter(id => id !== batchId)
                : [...prev, batchId]
        );
    };

    const selectAllBatches = () => {
        setSelectedBatches(batches.map(b => b.id));
    };

    const clearBatches = () => {
        setSelectedBatches([]);
    };

    const handleCompare = async () => {
        if (selectedBatches.length < 2) {
            setError('Please select at least 2 batches to compare.');
            return;
        }

        setLoading(true);
        setError('');
        try {
            const data = await comparePerformanceAPI.compare({
                college_id: selectedCollege,
                batch_ids: selectedBatches,
            });
            setResults(data);
        } catch (err) {
            setError(err.message);
            setResults(null);
        } finally {
            setLoading(false);
        }
    };

    // Build a lookup: batchId → batchName
    const batchNameMap = {};
    if (results?.batches) {
        results.batches.forEach(b => { batchNameMap[b.id] = b.batch_name; });
    }

    // Calculate summary stats
    const getStats = () => {
        if (!results) return null;
        const students = results.students;
        const totalStudents = students.length;
        const avgScores = students
            .map(s => s.average)
            .filter(a => a !== null);
        const overallAvg = avgScores.length > 0
            ? (avgScores.reduce((a, b) => a + b, 0) / avgScores.length).toFixed(1)
            : 'N/A';
        const improvements = students.map(s => s.improvement).filter(i => i !== null);
        const improved = improvements.filter(i => i > 0).length;
        const declined = improvements.filter(i => i < 0).length;
        return { totalStudents, overallAvg, improved, declined };
    };

    // Filter students by search
    const filteredStudents = results?.students?.filter(s => {
        if (!searchFilter) return true;
        const q = searchFilter.toLowerCase();
        return s.name.toLowerCase().includes(q) || s.email.toLowerCase().includes(q);
    }) || [];

    // Build chart data — one bar group per student, one bar per batch
    const getChartData = () => {
        if (!results) return [];
        return filteredStudents.slice(0, 20).map(student => {
            const point = { name: student.name.length > 15 ? student.name.substring(0, 15) + '…' : student.name };
            results.batches.forEach(b => {
                point[b.batch_name] = student.scores[b.id] === 'N/A' ? null : student.scores[b.id];
            });
            return point;
        });
    };

    const getScoreClass = (score) => {
        if (score === 'N/A') return 'score-cell score-cell--na';
        if (score >= 85) return 'score-cell score-cell--high';
        if (score >= 60) return 'score-cell score-cell--mid';
        return 'score-cell score-cell--low';
    };

    const getImprovementDisplay = (improvement) => {
        if (improvement === null) {
            return <span className="improvement-na">N/A</span>;
        }
        if (improvement > 0) {
            return (
                <span className="improvement-positive">
                    <TrendingUp size={14} style={{ verticalAlign: 'middle', marginRight: 2 }} />+{improvement}
                </span>
            );
        }
        if (improvement < 0) {
            return (
                <span className="improvement-negative">
                    <TrendingDown size={14} style={{ verticalAlign: 'middle', marginRight: 2 }} />{improvement}
                </span>
            );
        }
        return <span className="improvement-zero">0</span>;
    };

    // ===== Download as Word Document =====
    const handleDownloadDocument = async () => {
        if (!results) return;

        const collegeName = colleges.find(c => String(c.id) === String(selectedCollege))?.name || 'College';
        const batchNames = results.batches.map(b => b.batch_name);
        const st = getStats();

        // Build header row
        const headerCells = [
            new TableCell({
                children: [new Paragraph({ children: [new TextRun({ text: 'Student', bold: true, size: 20, font: 'Calibri' })], alignment: AlignmentType.LEFT })],
                shading: { type: ShadingType.SOLID, color: '2563EB', fill: '2563EB' },
                width: { size: 3000, type: WidthType.DXA },
            }),
            ...batchNames.map(name => new TableCell({
                children: [new Paragraph({ children: [new TextRun({ text: name, bold: true, size: 20, font: 'Calibri', color: 'FFFFFF' })], alignment: AlignmentType.CENTER })],
                shading: { type: ShadingType.SOLID, color: '2563EB', fill: '2563EB' },
                width: { size: 1800, type: WidthType.DXA },
            })),
            new TableCell({
                children: [new Paragraph({ children: [new TextRun({ text: 'Average', bold: true, size: 20, font: 'Calibri', color: 'FFFFFF' })], alignment: AlignmentType.CENTER })],
                shading: { type: ShadingType.SOLID, color: '2563EB', fill: '2563EB' },
                width: { size: 1500, type: WidthType.DXA },
            }),
            new TableCell({
                children: [new Paragraph({ children: [new TextRun({ text: 'Improvement', bold: true, size: 20, font: 'Calibri', color: 'FFFFFF' })], alignment: AlignmentType.CENTER })],
                shading: { type: ShadingType.SOLID, color: '2563EB', fill: '2563EB' },
                width: { size: 1800, type: WidthType.DXA },
            }),
        ];

        // Build data rows
        const dataRows = filteredStudents.map((student, idx) => {
            const rowShading = idx % 2 === 0 ? { type: ShadingType.SOLID, color: 'F8FAFC', fill: 'F8FAFC' } : {};
            return new TableRow({
                children: [
                    new TableCell({
                        children: [
                            new Paragraph({ children: [new TextRun({ text: student.name, bold: true, size: 20, font: 'Calibri' })]}),
                            new Paragraph({ children: [new TextRun({ text: student.email, size: 16, font: 'Calibri', color: '94A3B8' })]}),
                        ],
                        shading: rowShading,
                    }),
                    ...results.batches.map(b => new TableCell({
                        children: [new Paragraph({
                            children: [new TextRun({
                                text: String(student.scores[b.id] === 'N/A' ? 'N/A' : student.scores[b.id]),
                                size: 20, font: 'Calibri',
                                color: student.scores[b.id] === 'N/A' ? '94A3B8' : student.scores[b.id] >= 85 ? '059669' : student.scores[b.id] >= 60 ? '2563EB' : 'DC2626',
                            })],
                            alignment: AlignmentType.CENTER,
                        })],
                        shading: rowShading,
                    })),
                    new TableCell({
                        children: [new Paragraph({
                            children: [new TextRun({
                                text: student.average !== null ? String(student.average) : 'N/A',
                                bold: true, size: 20, font: 'Calibri',
                            })],
                            alignment: AlignmentType.CENTER,
                        })],
                        shading: rowShading,
                    }),
                    new TableCell({
                        children: [new Paragraph({
                            children: [new TextRun({
                                text: student.improvement !== null ? (student.improvement > 0 ? `+${student.improvement}` : String(student.improvement)) : 'N/A',
                                bold: true, size: 20, font: 'Calibri',
                                color: student.improvement > 0 ? '059669' : student.improvement < 0 ? 'DC2626' : '94A3B8',
                            })],
                            alignment: AlignmentType.CENTER,
                        })],
                        shading: rowShading,
                    }),
                ],
            });
        });

        const doc = new Document({
            sections: [{
                properties: {},
                children: [
                    // Title
                    new Paragraph({
                        children: [new TextRun({ text: 'CRT Mock Interview Evaluation System', size: 32, bold: true, font: 'Calibri', color: '1E293B' })],
                        heading: HeadingLevel.HEADING_1,
                        alignment: AlignmentType.CENTER,
                        spacing: { after: 120 },
                    }),
                    new Paragraph({
                        children: [new TextRun({ text: 'Batch Performance Comparison Report', size: 24, font: 'Calibri', color: '64748B' })],
                        alignment: AlignmentType.CENTER,
                        spacing: { after: 400 },
                    }),
                    // College & Date info
                    new Paragraph({
                        children: [
                            new TextRun({ text: 'College: ', bold: true, size: 22, font: 'Calibri' }),
                            new TextRun({ text: collegeName, size: 22, font: 'Calibri' }),
                        ],
                        spacing: { after: 100 },
                    }),
                    new Paragraph({
                        children: [
                            new TextRun({ text: 'Batches Compared: ', bold: true, size: 22, font: 'Calibri' }),
                            new TextRun({ text: batchNames.join(', '), size: 22, font: 'Calibri' }),
                        ],
                        spacing: { after: 100 },
                    }),
                    new Paragraph({
                        children: [
                            new TextRun({ text: 'Generated: ', bold: true, size: 22, font: 'Calibri' }),
                            new TextRun({ text: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }), size: 22, font: 'Calibri' }),
                        ],
                        spacing: { after: 300 },
                    }),
                    // Summary stats
                    new Paragraph({
                        children: [new TextRun({ text: 'Summary', size: 26, bold: true, font: 'Calibri', color: '1E293B' })],
                        heading: HeadingLevel.HEADING_2,
                        spacing: { after: 150 },
                    }),
                    new Paragraph({
                        children: [
                            new TextRun({ text: `Total Students: ${st?.totalStudents || 0}   |   `, size: 20, font: 'Calibri' }),
                            new TextRun({ text: `Overall Average: ${st?.overallAvg || 'N/A'}   |   `, size: 20, font: 'Calibri' }),
                            new TextRun({ text: `Improved: ${st?.improved || 0}   |   `, size: 20, font: 'Calibri', color: '059669' }),
                            new TextRun({ text: `Declined: ${st?.declined || 0}`, size: 20, font: 'Calibri', color: 'DC2626' }),
                        ],
                        spacing: { after: 400 },
                    }),
                    // Performance Table
                    new Paragraph({
                        children: [new TextRun({ text: 'Performance Results', size: 26, bold: true, font: 'Calibri', color: '1E293B' })],
                        heading: HeadingLevel.HEADING_2,
                        spacing: { after: 200 },
                    }),
                    new Table({
                        rows: [
                            new TableRow({ children: headerCells, tableHeader: true }),
                            ...dataRows,
                        ],
                        width: { size: 100, type: WidthType.PERCENTAGE },
                    }),
                ],
            }],
        });

        const blob = await Packer.toBlob(doc);
        saveAs(blob, `Performance_Comparison_${collegeName.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.docx`);
    };

    const stats = getStats();

    return (
        <div className="page" id="batch-comparison-page">
            <div className="page-header">
                <div>
                    <h1 className="page-title">
                        <GitCompareArrows size={24} style={{ verticalAlign: 'middle', marginRight: 8 }} />
                        Batch Performance Comparison
                    </h1>
                    <p className="page-subtitle">
                        Compare student scores across batches for the same college
                    </p>
                </div>
            </div>

            {error && (
                <div style={{
                    padding: 'var(--space-3) var(--space-4)',
                    background: 'var(--color-danger-light)',
                    color: 'var(--color-danger)',
                    borderRadius: 'var(--radius-md)',
                    marginBottom: 'var(--space-4)',
                    fontSize: 'var(--font-size-sm)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-2)',
                }}>
                    <AlertCircle size={16} />
                    {error}
                    <button
                        onClick={() => setError('')}
                        style={{ marginLeft: 'auto', background: 'none', color: 'inherit', fontWeight: 600, border: 'none', cursor: 'pointer' }}
                    >
                        ×
                    </button>
                </div>
            )}

            {/* ======== FILTER PANEL ======== */}
            <div className="comparison-filters" id="comparison-filters">
                {/* College Dropdown */}
                <div className="comparison-filter-group" style={{ marginBottom: 'var(--space-5)' }}>
                    <label htmlFor="compare-college">
                        <Building2 size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                        College
                    </label>
                    <select
                        id="compare-college"
                        className="form-select"
                        value={selectedCollege}
                        onChange={e => setSelectedCollege(e.target.value)}
                    >
                        <option value="">— Select College —</option>
                        {colleges.map(c => (
                            <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                    </select>
                </div>

                {/* Batch Multi-select */}
                <div className="comparison-dates-section">
                    <label>
                        <Layers size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                        Select Batches to Compare
                        {selectedBatches.length > 0 && (
                            <span style={{ fontWeight: 400, color: 'var(--color-gray-400)', marginLeft: 8 }}>
                                ({selectedBatches.length} selected)
                            </span>
                        )}
                    </label>

                    {!selectedCollege ? (
                        <div className="comparison-dates-empty">
                            <Building2 size={18} />
                            Select a college first to see its batches
                        </div>
                    ) : batches.length === 0 ? (
                        <div className="comparison-dates-empty">
                            <AlertCircle size={18} />
                            No batches found for this college
                        </div>
                    ) : (
                        <>
                            <div className="comparison-dates-grid">
                                {batches.map(b => (
                                    <button
                                        key={b.id}
                                        className={`date-chip ${selectedBatches.includes(b.id) ? 'date-chip--selected' : ''}`}
                                        onClick={() => toggleBatch(b.id)}
                                        type="button"
                                    >
                                        {selectedBatches.includes(b.id) && (
                                            <Check size={14} className="date-chip-check" />
                                        )}
                                        {b.batch_name}
                                        <span className="date-chip-count">
                                            {b.student_count || 0}
                                        </span>
                                    </button>
                                ))}
                            </div>
                            <div style={{ marginTop: 'var(--space-2)', display: 'flex', gap: 'var(--space-2)' }}>
                                {batches.length > 2 && (
                                    <button
                                        className="btn btn-sm btn-secondary"
                                        onClick={selectAllBatches}
                                        type="button"
                                        style={{ fontSize: '12px' }}
                                    >
                                        Select All
                                    </button>
                                )}
                                {selectedBatches.length > 0 && (
                                    <button
                                        className="btn btn-sm btn-secondary"
                                        onClick={clearBatches}
                                        type="button"
                                        style={{ fontSize: '12px' }}
                                    >
                                        Clear
                                    </button>
                                )}
                            </div>
                        </>
                    )}
                </div>

                <div className="comparison-actions">
                    <button
                        className="btn btn-primary"
                        onClick={handleCompare}
                        disabled={loading || selectedBatches.length < 2}
                        id="btn-compare"
                        style={{ display: 'flex', alignItems: 'center', gap: 6 }}
                    >
                        {loading ? (
                            <><span className="btn-spinner-sm" /> Comparing...</>
                        ) : (
                            <><GitCompareArrows size={16} /> Compare Performance</>
                        )}
                    </button>
                    {selectedBatches.length > 0 && selectedBatches.length < 2 && (
                        <span className="selected-count" style={{ color: 'var(--color-danger)' }}>
                            Select at least 2 batches
                        </span>
                    )}
                    {selectedBatches.length >= 2 && (
                        <span className="selected-count">
                            {selectedBatches.length} batches selected
                        </span>
                    )}
                </div>
            </div>

            {/* ======== RESULTS ======== */}
            {results && (
                <>
                    {/* Summary Stats */}
                    {stats && (
                        <div className="comparison-summary" id="comparison-summary">
                            <div className="comparison-stat">
                                <div className="comparison-stat-value comparison-stat-value--blue">
                                    {stats.totalStudents}
                                </div>
                                <div className="comparison-stat-label">Total Students</div>
                            </div>
                            <div className="comparison-stat">
                                <div className="comparison-stat-value comparison-stat-value--purple">
                                    {stats.overallAvg}
                                </div>
                                <div className="comparison-stat-label">Overall Average</div>
                            </div>
                            <div className="comparison-stat">
                                <div className="comparison-stat-value comparison-stat-value--green">
                                    {stats.improved}
                                </div>
                                <div className="comparison-stat-label">Improved</div>
                            </div>
                            <div className="comparison-stat">
                                <div className="comparison-stat-value comparison-stat-value--red">
                                    {stats.declined}
                                </div>
                                <div className="comparison-stat-label">Declined</div>
                            </div>
                        </div>
                    )}

                    {/* Table/Chart Toggle + Search */}
                    <div className="card" id="comparison-results">
                        <div className="card-header" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 'var(--space-3)' }}>
                            <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <BarChart3 size={18} />
                                Performance Results
                                <span style={{ fontWeight: 400, fontSize: 'var(--font-size-sm)', color: 'var(--color-gray-400)' }}>
                                    ({filteredStudents.length} students)
                                </span>
                            </h2>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
                                <div className="form-input-wrapper" style={{ minWidth: 200 }}>
                                    <Search size={16} className="form-input-icon" />
                                    <input
                                        className="form-input form-input--icon"
                                        placeholder="Search students..."
                                        value={searchFilter}
                                        onChange={e => setSearchFilter(e.target.value)}
                                    />
                                </div>
                                <button
                                    className="btn btn-sm btn-download-doc"
                                    onClick={handleDownloadDocument}
                                    type="button"
                                    id="btn-download-document"
                                    title="Download as Word Document"
                                >
                                    <FileDown size={15} />
                                    Download Document
                                </button>
                                <div className="view-toggle">
                                    <button
                                        className={`view-toggle-btn ${viewMode === 'table' ? 'view-toggle-btn--active' : ''}`}
                                        onClick={() => setViewMode('table')}
                                        type="button"
                                    >
                                        <TableProperties size={14} /> Table
                                    </button>
                                    <button
                                        className={`view-toggle-btn ${viewMode === 'chart' ? 'view-toggle-btn--active' : ''}`}
                                        onClick={() => setViewMode('chart')}
                                        type="button"
                                    >
                                        <BarChart3 size={14} /> Chart
                                    </button>
                                </div>
                            </div>
                        </div>

                        {viewMode === 'table' ? (
                            <div className="comparison-table-wrapper">
                                {filteredStudents.length === 0 ? (
                                    <div className="comparison-empty-state">
                                        <Users size={48} />
                                        <p>No students found matching your search.</p>
                                    </div>
                                ) : (
                                    <table className="comparison-table">
                                        <thead>
                                            <tr>
                                                <th>Student</th>
                                                {results.batches.map(b => (
                                                    <th key={b.id} style={{ textAlign: 'center' }}>
                                                        {b.batch_name}
                                                    </th>
                                                ))}
                                                <th style={{ textAlign: 'center' }}>Average</th>
                                                <th style={{ textAlign: 'center' }}>Improvement</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {filteredStudents.map(student => (
                                                <tr key={student.email}>
                                                    <td>
                                                        <div className="student-cell">
                                                            <span className="student-cell-name">{student.name}</span>
                                                            <span className="student-cell-email">{student.email}</span>
                                                        </div>
                                                    </td>
                                                    {results.batches.map(b => (
                                                        <td key={b.id} className={getScoreClass(student.scores[b.id])}>
                                                            {student.scores[b.id] === 'N/A' ? 'N/A' : student.scores[b.id]}
                                                        </td>
                                                    ))}
                                                    <td className="avg-cell">
                                                        {student.average !== null ? student.average : (
                                                            <span className="score-cell--na">N/A</span>
                                                        )}
                                                    </td>
                                                    <td className="improvement-cell">
                                                        {getImprovementDisplay(student.improvement)}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                )}
                            </div>
                        ) : (
                            <div className="card-body" style={{ height: Math.max(400, filteredStudents.slice(0, 20).length * 35 + 80) }}>
                                {filteredStudents.length === 0 ? (
                                    <div className="comparison-empty-state">
                                        <BarChart3 size={48} />
                                        <p>No students found matching your search.</p>
                                    </div>
                                ) : (
                                    <>
                                        <ResponsiveContainer width="100%" height="100%">
                                            <BarChart data={getChartData()} layout="horizontal">
                                                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                                <XAxis
                                                    dataKey="name"
                                                    tick={{ fontSize: 11 }}
                                                    angle={-20}
                                                    textAnchor="end"
                                                    height={70}
                                                />
                                                <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                                                <Tooltip
                                                    contentStyle={{
                                                        borderRadius: 10,
                                                        border: '1px solid #e2e8f0',
                                                        boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                                                        fontSize: 13,
                                                    }}
                                                />
                                                <Legend wrapperStyle={{ fontSize: 13 }} />
                                                {results.batches.map((b, i) => (
                                                    <Bar
                                                        key={b.id}
                                                        dataKey={b.batch_name}
                                                        fill={CHART_COLORS[i % CHART_COLORS.length]}
                                                        radius={[4, 4, 0, 0]}
                                                    />
                                                ))}
                                            </BarChart>
                                        </ResponsiveContainer>
                                        {filteredStudents.length > 20 && (
                                            <p style={{
                                                textAlign: 'center',
                                                fontSize: 'var(--font-size-xs)',
                                                color: 'var(--color-gray-400)',
                                                marginTop: 'var(--space-2)',
                                            }}>
                                                Showing first 20 students in chart. Use search to filter.
                                            </p>
                                        )}
                                    </>
                                )}
                            </div>
                        )}
                    </div>
                </>
            )}

            {/* No results state */}
            {!results && !loading && (
                <div className="card">
                    <div className="comparison-empty-state">
                        <GitCompareArrows size={56} />
                        <p style={{ marginTop: 'var(--space-3)', fontSize: 'var(--font-size-base)' }}>
                            Select a college, pick at least <strong>2 batches</strong>, then click <strong>Compare Performance</strong> to see results.
                        </p>
                    </div>
                </div>
            )}
        </div>
    );
}
