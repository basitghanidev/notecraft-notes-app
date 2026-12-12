import apiClient from './apiClient';

export const authApi = {
  async register(payload) {
    const { data } = await apiClient.post('/auth/register', payload);
    return data.data;
  },
  async login(payload) {
    const { data } = await apiClient.post('/auth/login', payload);
    return data.data;
  },
  async logout() {
    const { data } = await apiClient.post('/auth/logout');
    return data;
  },
  async getMe() {
    const { data } = await apiClient.get('/auth/me');
    return data.data;
  },
  async updateProfile(payload) {
    const { data } = await apiClient.patch('/auth/profile', payload);
    return data.data;
  },
};

export const notesApi = {
  async list(params = {}) {
    const { data } = await apiClient.get('/notes', { params });
    return data.data;
  },
  async getById(id) {
    const { data } = await apiClient.get(`/notes/${id}`);
    return data.data;
  },
  async create(payload) {
    const { data } = await apiClient.post('/notes', payload);
    return data.data;
  },
  async update(id, payload) {
    const { data } = await apiClient.put(`/notes/${id}`, payload);
    return data.data;
  },
  async remove(id) {
    const { data } = await apiClient.delete(`/notes/${id}`);
    return data;
  },
  async exportNotes(format = 'json') {
    const response = await apiClient.get('/notes/export', {
      params: { format },
      responseType: 'blob',
    });
    return response.data;
  },
  async importNotes(notes) {
    const { data } = await apiClient.post('/notes/import', { notes });
    return data;
  },
};
