import api from './axios';

export const signupUser = (data) => api.post('/api/auth/signup', data);
export const loginUser = (data) => api.post('/api/auth/login', data);
export const getCurrentUser = () => api.get('/api/auth/me');
export const logoutUser = () => api.post('/api/auth/logout');
