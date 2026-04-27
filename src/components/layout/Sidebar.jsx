import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
    LayoutDashboard, Building2, GraduationCap, Users,
    ClipboardCheck, BarChart3, LogOut, Layers, PieChart, GitCompareArrows, Trophy
} from 'lucide-react';
import './Sidebar.css';

export default function Sidebar() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const adminLinks = [
        { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
        { to: '/colleges', icon: Building2, label: 'Colleges' },
        { to: '/students', icon: GraduationCap, label: 'Students' },
        { to: '/interviewers', icon: Users, label: 'Interviewers' },
        { to: '/batches', icon: Layers, label: 'Batches' },
        { to: '/evaluation', icon: ClipboardCheck, label: 'Evaluation' },
        { to: '/reports', icon: BarChart3, label: 'Reports' },
        { to: '/analytics', icon: PieChart, label: 'Analytics' },
        { to: '/batch-comparison', icon: GitCompareArrows, label: 'Compare' },
        { to: '/top-performers', icon: Trophy, label: 'Top Performers' },
    ];

    const interviewerLinks = [
        { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
        { to: '/evaluation', icon: ClipboardCheck, label: 'Evaluation' },
        { to: '/reports', icon: BarChart3, label: 'Reports' },
    ];

    const collegeLinks = [
        { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
        { to: '/batches', icon: Layers, label: 'Batches' },
        { to: '/reports', icon: BarChart3, label: 'Reports' },
        { to: '/analytics', icon: PieChart, label: 'Analytics' },
    ];

    const links = user?.role === 'admin' ? adminLinks :
        user?.role === 'college' ? collegeLinks :
            interviewerLinks;

    return (
        <aside className="sidebar" id="sidebar-nav">
            <div className="sidebar-header">
                <div className="sidebar-logo">
                    <div className="sidebar-logo-icon">
                        <ClipboardCheck size={22} />
                    </div>
                    <div className="sidebar-logo-text">
                        <span className="sidebar-brand">CRT Evaluator</span>
                        <span className="sidebar-subtitle">Mock Interview System</span>
                    </div>
                </div>
            </div>

            <nav className="sidebar-nav">
                <div className="sidebar-nav-label">
                    {user?.role === 'admin' ? 'Admin Panel' :
                        user?.role === 'college' ? 'College Panel' :
                            'Interviewer Panel'}
                </div>
                {links.map((link) => (
                    <NavLink
                        key={link.to}
                        to={link.to}
                        className={({ isActive }) =>
                            `sidebar-link ${isActive ? 'sidebar-link--active' : ''}`
                        }
                        id={`nav-${link.label.toLowerCase()}`}
                    >
                        <link.icon size={18} className="sidebar-link-icon" />
                        <span>{link.label}</span>
                    </NavLink>
                ))}
            </nav>

            <div className="sidebar-footer">
                <div className="sidebar-user-info">
                    <span className="sidebar-user-name">{user?.name}</span>
                    <span className="sidebar-user-role">{user?.role === 'college' ? `College${user?.collegeName ? ` · ${user.collegeName}` : ''}` : user?.role}</span>
                </div>
                <button className="sidebar-logout" onClick={handleLogout} id="btn-logout">
                    <LogOut size={18} />
                    <span>Logout</span>
                </button>
            </div>
        </aside>
    );
}
