import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ClipboardCheck, Mail, Lock } from 'lucide-react';
import './Login.css';

export default function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const { login } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!email || !password) {
            setError('Please enter both email and password');
            return;
        }

        setIsLoading(true);
        setError('');

        try {
            const user = await login(email, password);
            navigate('/dashboard');
        } catch (err) {
            setError(err.message || 'Login failed. Please check your credentials.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="login-page" id="login-page">
            <div className="login-container">
                <div className="login-left">
                    <div className="login-left-content">
                        <div className="login-hero-icon">
                            <ClipboardCheck size={48} />
                        </div>
                        <h1 className="login-hero-title">CRT Mock Interview<br />Evaluation System</h1>
                        <p className="login-hero-desc">
                            Streamline your campus recruitment training with structured mock interview evaluations.
                            Empower interviewers with comprehensive evaluation tools.
                        </p>
                        <div className="login-hero-features">
                            <div className="login-hero-feature">
                                <div className="login-hero-feature-dot" />
                                <span>Structured 100-mark evaluation</span>
                            </div>
                            <div className="login-hero-feature">
                                <div className="login-hero-feature-dot" />
                                <span>Multi-college management</span>
                            </div>
                            <div className="login-hero-feature">
                                <div className="login-hero-feature-dot" />
                                <span>Comprehensive reports & analytics</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="login-right">
                    <div className="login-form-wrapper">
                        <div className="login-form-header">
                            <h2 className="login-form-title">Welcome back</h2>
                            <p className="login-form-subtitle">Sign in to your account to continue</p>
                        </div>

                        {error && <div className="login-error" id="login-error">{error}</div>}

                        <form onSubmit={handleSubmit} className="login-form" id="login-form">
                            <div className="form-group">
                                <label className="form-label" htmlFor="email">Email / Username</label>
                                <div className="form-input-wrapper">
                                    <Mail size={16} className="form-input-icon" />
                                    <input
                                        id="email"
                                        type="text"
                                        className="form-input form-input--icon"
                                        placeholder="Enter email or college name"
                                        value={email}
                                        onChange={(e) => { setEmail(e.target.value); setError(''); }}
                                    />
                                </div>
                            </div>

                            <div className="form-group">
                                <label className="form-label" htmlFor="password">Password</label>
                                <div className="form-input-wrapper">
                                    <Lock size={16} className="form-input-icon" />
                                    <input
                                        id="password"
                                        type="password"
                                        className="form-input form-input--icon"
                                        placeholder="Enter your password"
                                        value={password}
                                        onChange={(e) => { setPassword(e.target.value); setError(''); }}
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                className="btn btn-primary btn-block"
                                id="btn-login"
                                disabled={isLoading}
                            >
                                {isLoading ? 'Signing In...' : 'Sign In'}
                            </button>
                        </form>

                        <p className="login-hint">
                            Admin: admin@crt.com / admin123<br />
                            Interviewer: rajesh@crt.com / interviewer123
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
