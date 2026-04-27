import { createContext, useContext, useState, useEffect, useCallback } from 'react';

const FilterContext = createContext(null);

const STORAGE_KEY = 'crt_filter_state';

// Default filter values for each page
const defaultFilters = {
    students: { search: '', collegeFilter: '', batchFilter: '' },
    batches: { search: '', collegeFilter: '' },
    reports: { collegeFilter: '', batchFilter: '', recommendationFilter: '' },
    dashboard: { batchFilter: '', recommendationFilter: '' },
    evaluation: { collegeId: '', batchId: '', step: 0 },
    analytics: { collegeFilter: '' },
};

function loadFromStorage() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            // Merge with defaults to ensure all keys exist
            const merged = {};
            for (const page of Object.keys(defaultFilters)) {
                merged[page] = { ...defaultFilters[page], ...(parsed[page] || {}) };
            }
            return merged;
        }
    } catch {
        // ignore parse errors
    }
    return { ...defaultFilters };
}

function saveToStorage(state) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
        // ignore storage errors
    }
}

export function FilterProvider({ children }) {
    const [filters, setFilters] = useState(() => loadFromStorage());

    // Persist to localStorage whenever filters change
    useEffect(() => {
        saveToStorage(filters);
    }, [filters]);

    // Update a single page's filters
    const setPageFilter = useCallback((page, key, value) => {
        setFilters(prev => ({
            ...prev,
            [page]: { ...prev[page], [key]: value },
        }));
    }, []);

    // Update multiple keys at once for a page
    const setPageFilters = useCallback((page, updates) => {
        setFilters(prev => ({
            ...prev,
            [page]: { ...prev[page], ...updates },
        }));
    }, []);

    // Reset a single page's filters
    const resetPageFilters = useCallback((page) => {
        setFilters(prev => ({
            ...prev,
            [page]: { ...defaultFilters[page] },
        }));
    }, []);

    // Reset all filters (e.g. on logout)
    const resetAllFilters = useCallback(() => {
        const fresh = { ...defaultFilters };
        setFilters(fresh);
        localStorage.removeItem(STORAGE_KEY);
    }, []);

    return (
        <FilterContext.Provider value={{
            filters,
            setPageFilter,
            setPageFilters,
            resetPageFilters,
            resetAllFilters,
        }}>
            {children}
        </FilterContext.Provider>
    );
}

export function useFilters() {
    const context = useContext(FilterContext);
    if (!context) {
        throw new Error('useFilters must be used within a FilterProvider');
    }
    return context;
}
