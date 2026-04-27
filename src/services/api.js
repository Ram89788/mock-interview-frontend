const API_BASE = import.meta.env.VITE_API_URL || 'http://13.235.33.91:5000/api';

function getToken() {
    return localStorage.getItem('token');
}

function setToken(token) {
    localStorage.setItem('token', token);
}

function removeToken() {
    localStorage.removeItem('token');
}

async function request(endpoint, options = {}) {
    const token = getToken();
    const headers = {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
    };

    const res = await fetch(`${API_BASE}${endpoint}`, {
        ...options,
        headers,
    });

    if (res.status === 401) {
        removeToken();
        window.location.href = '/login';
        throw new Error('Session expired. Please login again.');
    }

    const data = await res.json();
    if (!res.ok) {
        throw new Error(data.error || 'Something went wrong');
    }
    return data;
}

// ============================================
// Auth API
// ============================================
export const authAPI = {
    login: (email, password) =>
        request('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password }),
        }),
    getMe: () => request('/auth/me'),
    getToken,
    setToken,
    removeToken,
};

// ============================================
// Colleges API
// ============================================
export const collegesAPI = {
    getAll: () => request('/colleges'),
    getById: (id) => request(`/colleges/${id}`),
    create: (data) =>
        request('/colleges', {
            method: 'POST',
            body: JSON.stringify(data),
        }),
    update: (id, data) =>
        request(`/colleges/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        }),
    delete: (id) =>
        request(`/colleges/${id}`, { method: 'DELETE' }),
    // College login management
    getLoginInfo: (id) => request(`/colleges/${id}/login-info`),
    createLogin: (id, data) =>
        request(`/colleges/${id}/create-login`, {
            method: 'POST',
            body: JSON.stringify(data),
        }),
    updateLogin: (id, data) =>
        request(`/colleges/${id}/update-login`, {
            method: 'PUT',
            body: JSON.stringify(data),
        }),
    deleteLogin: (id) =>
        request(`/colleges/${id}/login`, { method: 'DELETE' }),
};

// ============================================
// Students API
// ============================================
export const studentsAPI = {
    getAll: (collegeId, batchId) => {
        const params = new URLSearchParams();
        if (collegeId) params.append('college_id', collegeId);
        if (batchId) params.append('batch_id', batchId);
        const qs = params.toString() ? `?${params.toString()}` : '';
        return request(`/students${qs}`);
    },
    getById: (id) => request(`/students/${id}`),
    create: (data) =>
        request('/students', {
            method: 'POST',
            body: JSON.stringify(data),
        }),
    bulkCreate: (students) =>
        request('/students/bulk', {
            method: 'POST',
            body: JSON.stringify({ students }),
        }),
    bulkUploadFile: async (file, options = {}) => {
        const token = getToken();
        const formData = new FormData();
        formData.append('file', file);
        if (options.college_id) formData.append('college_id', options.college_id);
        if (options.batch_id) formData.append('batch_id', options.batch_id);

        const res = await fetch(`${API_BASE}/students/bulk`, {
            method: 'POST',
            headers: {
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            body: formData,
        });

        if (res.status === 401) {
            removeToken();
            window.location.href = '/login';
            throw new Error('Session expired. Please login again.');
        }

        const data = await res.json();
        if (!res.ok && data.successful === 0) {
            throw new Error(data.error || 'Bulk upload failed');
        }
        return data;
    },
    downloadTemplate: async (format = 'xlsx') => {
        const token = getToken();
        const res = await fetch(`${API_BASE}/students/template?format=${format}`, {
            headers: {
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
        });
        if (!res.ok) throw new Error('Failed to download template');
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `students_template.${format}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    },
    update: (id, data) =>
        request(`/students/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        }),
    delete: (id) =>
        request(`/students/${id}`, { method: 'DELETE' }),
    deleteByBatch: (batchId) =>
        request(`/students/batch/${batchId}`, { method: 'DELETE' }),
};

// ============================================
// Interviewers API
// ============================================
export const interviewersAPI = {
    getAll: () => request('/interviewers'),
    getById: (id) => request(`/interviewers/${id}`),
    create: (data) =>
        request('/interviewers', {
            method: 'POST',
            body: JSON.stringify(data),
        }),
    update: (id, data) =>
        request(`/interviewers/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        }),
    delete: (id) =>
        request(`/interviewers/${id}`, { method: 'DELETE' }),
};

// ============================================
// Evaluations API
// ============================================
export const evaluationsAPI = {
    getAll: (filters = {}) => {
        const params = new URLSearchParams();
        if (filters.batch_id) params.append('batch_id', filters.batch_id);
        if (filters.recommendation) params.append('recommendation', filters.recommendation);
        if (filters.college_id) params.append('college_id', filters.college_id);
        if (filters.score_min) params.append('score_min', filters.score_min);
        if (filters.score_max) params.append('score_max', filters.score_max);
        const qs = params.toString() ? `?${params.toString()}` : '';
        return request(`/evaluations${qs}`);
    },
    getById: (id) => request(`/evaluations/${id}`),
    create: (data) =>
        request('/evaluations', {
            method: 'POST',
            body: JSON.stringify(data),
        }),
    sendEmail: (id) =>
        request(`/evaluations/${id}/send-email`, { method: 'POST' }),
    downloadReport: async ({ college_id, interviewer_id, batch_id } = {}) => {
        const token = getToken();
        const params = new URLSearchParams();
        if (college_id) params.append('college_id', college_id);
        if (interviewer_id) params.append('interviewer_id', interviewer_id);
        if (batch_id) params.append('batch_id', batch_id);
        const qs = params.toString() ? `?${params.toString()}` : '';

        const res = await fetch(`${API_BASE}/evaluations/download${qs}`, {
            headers: {
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
        });

        if (!res.ok) {
            const errData = await res.json().catch(() => ({}));
            throw new Error(errData.error || 'Failed to download report');
        }

        const blob = await res.blob();
        const disposition = res.headers.get('Content-Disposition') || '';
        const filenameMatch = disposition.match(/filename="?([^"]+)"?/);
        const filename = filenameMatch ? filenameMatch[1] : 'CRT_Evaluation_Report.xlsx';

        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    },
};

// ============================================
// Dashboard API
// ============================================
export const dashboardAPI = {
    getStats: () => request('/dashboard/stats'),
};

// ============================================
// Batches API
// ============================================
export const batchesAPI = {
    getAll: (collegeId) => {
        const qs = collegeId ? `?college_id=${collegeId}` : '';
        return request(`/batches${qs}`);
    },
    getById: (id) => request(`/batches/${id}`),
    create: (data) =>
        request('/batches', {
            method: 'POST',
            body: JSON.stringify(data),
        }),
    update: (id, data) =>
        request(`/batches/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        }),
    delete: (id) =>
        request(`/batches/${id}`, { method: 'DELETE' }),
};

// ============================================
// Analytics API
// ============================================
export const analyticsAPI = {
    getAdmin: () => request('/analytics/admin'),
    getCollege: (id) => request(`/analytics/college/${id}`),
    getStudent: (id) => request(`/analytics/student/${id}`),
};

// ============================================
// Compare Performance API
// ============================================
export const comparePerformanceAPI = {
    compare: (data) =>
        request('/compare-performance', {
            method: 'POST',
            body: JSON.stringify(data),
        }),
};

// ============================================
// Top Performers API
// ============================================
export const topPerformersAPI = {
    getTopPerformers: (data) =>
        request('/top-performers', {
            method: 'POST',
            body: JSON.stringify(data),
        }),
};
