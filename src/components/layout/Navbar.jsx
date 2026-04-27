import { useAuth } from '../../context/AuthContext';
import { ChevronDown, User } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './Navbar.css';

export default function Navbar() {
    const { user, logout } = useAuth();
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const dropdownRef = useRef(null);
    const navigate = useNavigate();

    useEffect(() => {
        function handleClickOutside(e) {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
                setDropdownOpen(false);
            }
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <header className="navbar" id="top-navbar">
            <div className="navbar-left">
                <h1 className="navbar-title">CRT Mock Interview Evaluation System</h1>
            </div>
            <div className="navbar-right">
                <span className={`role-badge role-badge--${user?.role}`}>
                    {user?.role === 'admin' ? 'Admin' : 'Interviewer'}
                </span>
                <div className="navbar-profile" ref={dropdownRef}>
                    <button
                        className="navbar-profile-btn"
                        onClick={() => setDropdownOpen(!dropdownOpen)}
                        id="btn-profile-dropdown"
                    >
                        <div className="navbar-avatar">
                            <User size={16} />
                        </div>
                        <span className="navbar-username">{user?.name}</span>
                        <ChevronDown size={14} className={`navbar-chevron ${dropdownOpen ? 'navbar-chevron--open' : ''}`} />
                    </button>
                    {dropdownOpen && (
                        <div className="navbar-dropdown" id="profile-dropdown">
                            <div className="navbar-dropdown-header">
                                <p className="navbar-dropdown-name">{user?.name}</p>
                                <p className="navbar-dropdown-email">{user?.email}</p>
                            </div>
                            <div className="navbar-dropdown-divider" />
                            <button className="navbar-dropdown-item" onClick={handleLogout}>
                                Logout
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
}
