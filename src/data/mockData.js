// Re-export API functions for backward compatibility
// All data now comes from the backend database via API
export {
    collegesAPI,
    studentsAPI,
    interviewersAPI,
    evaluationsAPI,
    dashboardAPI,
} from '../services/api';
