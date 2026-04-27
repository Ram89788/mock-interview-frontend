import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { collegesAPI, batchesAPI, topPerformersAPI } from '../../services/api';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
    ResponsiveContainer, Legend, Cell
} from 'recharts';
import {
    Trophy, Building2, Layers, Medal,
    TrendingUp, Users, Target, Crown,
    BarChart3, TableProperties, Check, AlertCircle, Search, FileDown,
    Award, Star, ChevronUp, ChevronDown
} from 'lucide-react';
import {
    Document, Packer, Paragraph, Table as DocTable, TableRow, TableCell,
    TextRun, HeadingLevel, WidthType, AlignmentType, ShadingType
} from 'docx';
import { saveAs } from 'file-saver';
import '../Dashboard/Dashboard.css';
import './TopPerformers.css';

const MEDAL_COLORS = ['#FFD700', '#C0C0C0', '#CD7F32'];
const CHART_COLORS = [
    '#2563eb', '#059669', '#d97706', '#dc2626', '#7c3aed',
    '#0891b2', '#e11d48', '#4f46e5', '#ca8a04', '#16a34a',
];

export default function TopPerformers() {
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

    // View mode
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

    const handleGetTopPerformers = async () => {
        if (selectedBatches.length < 1) {
            setError('Please select at least 1 batch.');
            return;
        }

        setLoading(true);
        setError('');
        try {
            const data = await topPerformersAPI.getTopPerformers({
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

    // Summary stats
    const getStats = () => {
        if (!results) return null;
        const performers = results.performers;
        const evaluated = performers.filter(p => p.average !== null);
        const avgScores = evaluated.map(p => p.average);
        const overallAvg = avgScores.length > 0
            ? (avgScores.reduce((a, b) => a + b, 0) / avgScores.length).toFixed(1)
            : 'N/A';
        const topScore = avgScores.length > 0 ? Math.max(...avgScores) : 'N/A';
        return {
            totalStudents: performers.length,
            evaluatedStudents: evaluated.length,
            overallAvg,
            topScore,
        };
    };

    // Filter performers by search
    const filteredPerformers = results?.performers?.filter(p => {
        if (!searchFilter) return true;
        const q = searchFilter.toLowerCase();
        return p.name.toLowerCase().includes(q) || p.email.toLowerCase().includes(q);
    }) || [];

    // Build chart data (top 20 performers)
    const getChartData = () => {
        if (!results) return [];
        return filteredPerformers
            .filter(p => p.average !== null)
            .slice(0, 20)
            .map(p => ({
                name: p.name.length > 18 ? p.name.substring(0, 18) + '…' : p.name,
                Average: p.average,
                Highest: p.highest,
                Lowest: p.lowest,
            }));
    };

    const getRankBadge = (rank) => {
        if (rank === null) return null;
        if (rank === 1) return <Crown size={18} className="rank-icon rank-icon--gold" />;
        if (rank === 2) return <Medal size={18} className="rank-icon rank-icon--silver" />;
        if (rank === 3) return <Medal size={18} className="rank-icon rank-icon--bronze" />;
        return <span className="rank-number">#{rank}</span>;
    };

    const getScoreClass = (score) => {
        if (score === null || score === undefined) return 'tp-score tp-score--na';
        if (score >= 85) return 'tp-score tp-score--high';
        if (score >= 60) return 'tp-score tp-score--mid';
        return 'tp-score tp-score--low';
    };

    const getPerformanceTier = (avg) => {
        if (avg === null) return { label: 'Not Evaluated', cls: 'tier--na' };
        if (avg >= 85) return { label: 'Excellent', cls: 'tier--excellent' };
        if (avg >= 70) return { label: 'Good', cls: 'tier--good' };
        if (avg >= 50) return { label: 'Average', cls: 'tier--average' };
        return { label: 'Needs Improvement', cls: 'tier--poor' };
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
                children: [new Paragraph({ children: [new TextRun({ text: 'Rank', bold: true, size: 20, font: 'Calibri', color: 'FFFFFF' })], alignment: AlignmentType.CENTER })],
                shading: { type: ShadingType.SOLID, color: '7C3AED', fill: '7C3AED' },
                width: { size: 800, type: WidthType.DXA },
            }),
            new TableCell({
                children: [new Paragraph({ children: [new TextRun({ text: 'Student', bold: true, size: 20, font: 'Calibri', color: 'FFFFFF' })], alignment: AlignmentType.LEFT })],
                shading: { type: ShadingType.SOLID, color: '7C3AED', fill: '7C3AED' },
                width: { size: 3000, type: WidthType.DXA },
            }),
            new TableCell({
                children: [new Paragraph({ children: [new TextRun({ text: 'Batches', bold: true, size: 20, font: 'Calibri', color: 'FFFFFF' })], alignment: AlignmentType.CENTER })],
                shading: { type: ShadingType.SOLID, color: '7C3AED', fill: '7C3AED' },
                width: { size: 2000, type: WidthType.DXA },
            }),
            new TableCell({
                children: [new Paragraph({ children: [new TextRun({ text: 'Average', bold: true, size: 20, font: 'Calibri', color: 'FFFFFF' })], alignment: AlignmentType.CENTER })],
                shading: { type: ShadingType.SOLID, color: '7C3AED', fill: '7C3AED' },
                width: { size: 1200, type: WidthType.DXA },
            }),
            new TableCell({
                children: [new Paragraph({ children: [new TextRun({ text: 'Highest', bold: true, size: 20, font: 'Calibri', color: 'FFFFFF' })], alignment: AlignmentType.CENTER })],
                shading: { type: ShadingType.SOLID, color: '7C3AED', fill: '7C3AED' },
                width: { size: 1200, type: WidthType.DXA },
            }),
            new TableCell({
                children: [new Paragraph({ children: [new TextRun({ text: 'Lowest', bold: true, size: 20, font: 'Calibri', color: 'FFFFFF' })], alignment: AlignmentType.CENTER })],
                shading: { type: ShadingType.SOLID, color: '7C3AED', fill: '7C3AED' },
                width: { size: 1200, type: WidthType.DXA },
            }),
            new TableCell({
                children: [new Paragraph({ children: [new TextRun({ text: 'Tier', bold: true, size: 20, font: 'Calibri', color: 'FFFFFF' })], alignment: AlignmentType.CENTER })],
                shading: { type: ShadingType.SOLID, color: '7C3AED', fill: '7C3AED' },
                width: { size: 1500, type: WidthType.DXA },
            }),
        ];

        // Build data rows
        const dataRows = filteredPerformers.map((performer, idx) => {
            const rowShading = idx % 2 === 0 ? { type: ShadingType.SOLID, color: 'F8FAFC', fill: 'F8FAFC' } : {};
            const tier = getPerformanceTier(performer.average);
            return new TableRow({
                children: [
                    new TableCell({
                        children: [new Paragraph({
                            children: [new TextRun({
                                text: performer.rank !== null ? `#${performer.rank}` : '-',
                                bold: true, size: 20, font: 'Calibri',
                                color: performer.rank === 1 ? 'D97706' : performer.rank === 2 ? '94A3B8' : performer.rank === 3 ? 'CD7F32' : '64748B',
                            })],
                            alignment: AlignmentType.CENTER,
                        })],
                        shading: rowShading,
                    }),
                    new TableCell({
                        children: [
                            new Paragraph({ children: [new TextRun({ text: performer.name, bold: true, size: 20, font: 'Calibri' })] }),
                            new Paragraph({ children: [new TextRun({ text: performer.email, size: 16, font: 'Calibri', color: '94A3B8' })] }),
                        ],
                        shading: rowShading,
                    }),
                    new TableCell({
                        children: [new Paragraph({
                            children: [new TextRun({ text: performer.batches.join(', '), size: 18, font: 'Calibri', color: '64748B' })],
                            alignment: AlignmentType.CENTER,
                        })],
                        shading: rowShading,
                    }),
                    new TableCell({
                        children: [new Paragraph({
                            children: [new TextRun({
                                text: performer.average !== null ? String(performer.average) : 'N/A',
                                bold: true, size: 22, font: 'Calibri',
                                color: performer.average >= 85 ? '059669' : performer.average >= 60 ? '2563EB' : performer.average !== null ? 'DC2626' : '94A3B8',
                            })],
                            alignment: AlignmentType.CENTER,
                        })],
                        shading: rowShading,
                    }),
                    new TableCell({
                        children: [new Paragraph({
                            children: [new TextRun({
                                text: performer.highest !== null ? String(performer.highest) : '-',
                                size: 20, font: 'Calibri',
                            })],
                            alignment: AlignmentType.CENTER,
                        })],
                        shading: rowShading,
                    }),
                    new TableCell({
                        children: [new Paragraph({
                            children: [new TextRun({
                                text: performer.lowest !== null ? String(performer.lowest) : '-',
                                size: 20, font: 'Calibri',
                            })],
                            alignment: AlignmentType.CENTER,
                        })],
                        shading: rowShading,
                    }),
                    new TableCell({
                        children: [new Paragraph({
                            children: [new TextRun({
                                text: tier.label,
                                size: 18, font: 'Calibri', bold: true,
                                color: tier.cls === 'tier--excellent' ? '059669' : tier.cls === 'tier--good' ? '2563EB' : tier.cls === 'tier--average' ? 'D97706' : tier.cls === 'tier--poor' ? 'DC2626' : '94A3B8',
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
                    new Paragraph({
                        children: [new TextRun({ text: 'CRT Mock Interview Evaluation System', size: 32, bold: true, font: 'Calibri', color: '1E293B' })],
                        heading: HeadingLevel.HEADING_1,
                        alignment: AlignmentType.CENTER,
                        spacing: { after: 120 },
                    }),
                    new Paragraph({
                        children: [new TextRun({ text: 'Top Performers Report', size: 24, font: 'Calibri', color: '64748B' })],
                        alignment: AlignmentType.CENTER,
                        spacing: { after: 400 },
                    }),
                    new Paragraph({
                        children: [
                            new TextRun({ text: 'College: ', bold: true, size: 22, font: 'Calibri' }),
                            new TextRun({ text: collegeName, size: 22, font: 'Calibri' }),
                        ],
                        spacing: { after: 100 },
                    }),
                    new Paragraph({
                        children: [
                            new TextRun({ text: 'Batches: ', bold: true, size: 22, font: 'Calibri' }),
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
                    new Paragraph({
                        children: [new TextRun({ text: 'Summary', size: 26, bold: true, font: 'Calibri', color: '1E293B' })],
                        heading: HeadingLevel.HEADING_2,
                        spacing: { after: 150 },
                    }),
                    new Paragraph({
                        children: [
                            new TextRun({ text: `Total Students: ${st?.totalStudents || 0}   |   `, size: 20, font: 'Calibri' }),
                            new TextRun({ text: `Evaluated: ${st?.evaluatedStudents || 0}   |   `, size: 20, font: 'Calibri' }),
                            new TextRun({ text: `Overall Average: ${st?.overallAvg || 'N/A'}   |   `, size: 20, font: 'Calibri' }),
                            new TextRun({ text: `Top Score: ${st?.topScore || 'N/A'}`, size: 20, font: 'Calibri', color: '059669' }),
                        ],
                        spacing: { after: 400 },
                    }),
                    new Paragraph({
                        children: [new TextRun({ text: 'Top Performers Ranking', size: 26, bold: true, font: 'Calibri', color: '1E293B' })],
                        heading: HeadingLevel.HEADING_2,
                        spacing: { after: 200 },
                    }),
                    new DocTable({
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
        saveAs(blob, `Top_Performers_${collegeName.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.docx`);
    };

    const stats = getStats();

    return (
        <div className="page" id="top-performers-page">
            <div className="page-header">
                <div>
                    <h1 className="page-title">
                        <Trophy size={24} style={{ verticalAlign: 'middle', marginRight: 8 }} />
                        Top Performers
                    </h1>
                    <p className="page-subtitle">
                        Rank students across batches by their average performance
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
            <div className="tp-filters" id="tp-filters">
                {/* College Dropdown */}
                <div className="tp-filter-group" style={{ marginBottom: 'var(--space-5)' }}>
                    <label htmlFor="tp-college">
                        <Building2 size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                        College
                    </label>
                    <select
                        id="tp-college"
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
                <div className="tp-batches-section">
                    <label>
                        <Layers size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                        Select Batches
                        {selectedBatches.length > 0 && (
                            <span style={{ fontWeight: 400, color: 'var(--color-gray-400)', marginLeft: 8 }}>
                                ({selectedBatches.length} selected)
                            </span>
                        )}
                    </label>

                    {!selectedCollege ? (
                        <div className="tp-batches-empty">
                            <Building2 size={18} />
                            Select a college first to see its batches
                        </div>
                    ) : batches.length === 0 ? (
                        <div className="tp-batches-empty">
                            <AlertCircle size={18} />
                            No batches found for this college
                        </div>
                    ) : (
                        <>
                            <div className="tp-batches-grid">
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

                <div className="tp-actions">
                    <button
                        className="btn btn-primary tp-btn-rank"
                        onClick={handleGetTopPerformers}
                        disabled={loading || selectedBatches.length < 1}
                        id="btn-get-top-performers"
                    >
                        {loading ? (
                            <><span className="btn-spinner-sm" /> Ranking...</>
                        ) : (
                            <><Trophy size={16} /> Get Top Performers</>
                        )}
                    </button>
                    {selectedBatches.length > 0 && (
                        <span className="tp-selected-count">
                            {selectedBatches.length} batch{selectedBatches.length > 1 ? 'es' : ''} selected
                        </span>
                    )}
                </div>
            </div>

            {/* ======== RESULTS ======== */}
            {results && (
                <>
                    {/* Summary Stats */}
                    {stats && (
                        <div className="tp-summary" id="tp-summary">
                            <div className="tp-stat">
                                <div className="tp-stat-icon tp-stat-icon--blue">
                                    <Users size={20} />
                                </div>
                                <div>
                                    <div className="tp-stat-value">{stats.totalStudents}</div>
                                    <div className="tp-stat-label">Total Students</div>
                                </div>
                            </div>
                            <div className="tp-stat">
                                <div className="tp-stat-icon tp-stat-icon--green">
                                    <Target size={20} />
                                </div>
                                <div>
                                    <div className="tp-stat-value">{stats.evaluatedStudents}</div>
                                    <div className="tp-stat-label">Evaluated</div>
                                </div>
                            </div>
                            <div className="tp-stat">
                                <div className="tp-stat-icon tp-stat-icon--purple">
                                    <BarChart3 size={20} />
                                </div>
                                <div>
                                    <div className="tp-stat-value">{stats.overallAvg}</div>
                                    <div className="tp-stat-label">Overall Average</div>
                                </div>
                            </div>
                            <div className="tp-stat">
                                <div className="tp-stat-icon tp-stat-icon--gold">
                                    <Crown size={20} />
                                </div>
                                <div>
                                    <div className="tp-stat-value">{stats.topScore}</div>
                                    <div className="tp-stat-label">Top Score</div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Top 3 Podium */}
                    {filteredPerformers.filter(p => p.rank && p.rank <= 3).length > 0 && !searchFilter && (
                        <div className="tp-podium" id="tp-podium">
                            {filteredPerformers.filter(p => p.rank && p.rank <= 3).map(p => (
                                <div key={p.email} className={`tp-podium-card tp-podium-card--rank${p.rank}`}>
                                    <div className="tp-podium-rank">
                                        {p.rank === 1 ? <Crown size={28} /> : <Medal size={24} />}
                                    </div>
                                    <div className="tp-podium-name">{p.name}</div>
                                    <div className="tp-podium-email">{p.email}</div>
                                    <div className="tp-podium-score">{p.average}</div>
                                    <div className="tp-podium-label">Average Score</div>
                                    <div className="tp-podium-batches">
                                        {p.batches.join(', ')}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Table/Chart Toggle + Search */}
                    <div className="card" id="tp-results">
                        <div className="card-header" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 'var(--space-3)' }}>
                            <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <Award size={18} />
                                Performance Ranking
                                <span style={{ fontWeight: 400, fontSize: 'var(--font-size-sm)', color: 'var(--color-gray-400)' }}>
                                    ({filteredPerformers.length} students)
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
                                    id="btn-tp-download-document"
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
                                {filteredPerformers.length === 0 ? (
                                    <div className="comparison-empty-state">
                                        <Users size={48} />
                                        <p>No students found matching your search.</p>
                                    </div>
                                ) : (
                                    <table className="comparison-table tp-table">
                                        <thead>
                                            <tr>
                                                <th style={{ textAlign: 'center', width: 70 }}>Rank</th>
                                                <th>Student</th>
                                                <th style={{ textAlign: 'center' }}>Batches</th>
                                                <th style={{ textAlign: 'center' }}>Average</th>
                                                <th style={{ textAlign: 'center' }}>Highest</th>
                                                <th style={{ textAlign: 'center' }}>Lowest</th>
                                                <th style={{ textAlign: 'center' }}>Tier</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {filteredPerformers.map(performer => {
                                                const tier = getPerformanceTier(performer.average);
                                                return (
                                                    <tr key={performer.email} className={performer.rank && performer.rank <= 3 ? `tp-row-top tp-row-top--${performer.rank}` : ''}>
                                                        <td style={{ textAlign: 'center' }}>
                                                            <div className="tp-rank-cell">
                                                                {getRankBadge(performer.rank)}
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <div className="student-cell">
                                                                <span className="student-cell-name">{performer.name}</span>
                                                                <span className="student-cell-email">{performer.email}</span>
                                                            </div>
                                                        </td>
                                                        <td style={{ textAlign: 'center' }}>
                                                            <div className="tp-batches-cell">
                                                                {performer.batches.map((b, i) => (
                                                                    <span key={i} className="tp-batch-tag">{b}</span>
                                                                ))}
                                                            </div>
                                                        </td>
                                                        <td className={getScoreClass(performer.average)} style={{ textAlign: 'center' }}>
                                                            {performer.average !== null ? performer.average : 'N/A'}
                                                        </td>
                                                        <td className={getScoreClass(performer.highest)} style={{ textAlign: 'center' }}>
                                                            {performer.highest !== null ? performer.highest : '-'}
                                                        </td>
                                                        <td className={getScoreClass(performer.lowest)} style={{ textAlign: 'center' }}>
                                                            {performer.lowest !== null ? performer.lowest : '-'}
                                                        </td>
                                                        <td style={{ textAlign: 'center' }}>
                                                            <span className={`tp-tier-badge ${tier.cls}`}>
                                                                {tier.label}
                                                            </span>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                )}
                            </div>
                        ) : (
                            <div className="card-body" style={{ height: Math.max(400, getChartData().length * 35 + 80) }}>
                                {filteredPerformers.filter(p => p.average !== null).length === 0 ? (
                                    <div className="comparison-empty-state">
                                        <BarChart3 size={48} />
                                        <p>No evaluated students to chart.</p>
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
                                                <Bar dataKey="Average" fill="#7c3aed" radius={[4, 4, 0, 0]} />
                                                <Bar dataKey="Highest" fill="#059669" radius={[4, 4, 0, 0]} />
                                                <Bar dataKey="Lowest" fill="#dc2626" radius={[4, 4, 0, 0]} />
                                            </BarChart>
                                        </ResponsiveContainer>
                                        {filteredPerformers.filter(p => p.average !== null).length > 20 && (
                                            <p style={{
                                                textAlign: 'center',
                                                fontSize: 'var(--font-size-xs)',
                                                color: 'var(--color-gray-400)',
                                                marginTop: 'var(--space-2)',
                                            }}>
                                                Showing top 20 in chart. Use search to filter.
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
                        <Trophy size={56} />
                        <p style={{ marginTop: 'var(--space-3)', fontSize: 'var(--font-size-base)' }}>
                            Select a college, pick <strong>one or more batches</strong>, then click <strong>Get Top Performers</strong> to see the ranked list.
                        </p>
                    </div>
                </div>
            )}
        </div>
    );
}
