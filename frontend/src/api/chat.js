import api from './axios';

export const getUsers = () => api.get('/api/chat/users');
export const getMessages = (userId, page = 1, limit = 50) =>
  api.get(`/api/chat/messages/${userId}`, { params: { page, limit } });
export const sendMessage = (data) => api.post('/api/chat/messages', data);
