import api from './api';

export const listRequests = (status) => api.get('/requests', { params: status ? { status } : {} }).then((r) => r.data);
export const getRequest = (id) => api.get(`/requests/${id}`).then((r) => r.data);
export const createRequest = (formData) => api.post('/requests', formData).then((r) => r.data);
export const getStats = () => api.get('/requests/stats').then((r) => r.data);
export const getTechnicians = () => api.get('/requests/technicians').then((r) => r.data);
export const assignRequest = (id, technicianId) => api.patch(`/requests/${id}/assign`, { technicianId }).then((r) => r.data);
export const changeStatus = (id, status, note) => api.patch(`/requests/${id}/status`, { status, note }).then((r) => r.data);
export const reviewCompletion = (id, decision, completionId, note) =>
  api.patch(`/requests/${id}/review`, { decision, completionId, note }).then((r) => r.data);
export const getNotifications = () => api.get('/notifications').then((r) => r.data);
export const markAllRead = () => api.patch('/notifications/read-all').then((r) => r.data);
export const markNotificationRead = (id) => api.patch(`/notifications/${id}/read`).then((r) => r.data);
