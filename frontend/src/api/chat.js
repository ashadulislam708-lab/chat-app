import api from './axios';

export const getUsers = () => api.get('/api/chat/users');
export const getMessages = (userId, page = 1, limit = 50) =>
  api.get(`/api/chat/messages/${userId}`, { params: { page, limit } });
export const sendMessage = (data) => api.post('/api/chat/messages', data);

// Group API
export const createGroup = (data) => api.post('/api/chat/groups', data);
export const getGroups = () => api.get('/api/chat/groups');
export const getGroupMessages = (groupId, page = 1, limit = 50) =>
  api.get(`/api/chat/groups/${groupId}/messages`, { params: { page, limit } });
export const leaveGroup = (groupId) => api.post(`/api/chat/groups/${groupId}/leave`);
