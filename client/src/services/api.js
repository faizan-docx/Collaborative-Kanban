import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor
api.interceptors.request.use(
  (config) => {
    // Add auth token if available
    const user = localStorage.getItem('kanban_user')
    if (user) {
      const userData = JSON.parse(user)
      config.headers.Authorization = `Bearer ${userData.id}` // Simple token for demo
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Response interceptor
api.interceptors.response.use(
  (response) => {
    return response
  },
  (error) => {
    if (error.response?.status === 401) {
      // Handle unauthorized access
      localStorage.removeItem('kanban_user')
      window.location.href = '/'
    }
    return Promise.reject(error)
  }
)

// API endpoints
export const boardsApi = {
  getAll: () => api.get('/boards'),
  getById: (id) => api.get(`/boards/${id}`),
  create: (data) => api.post('/boards', data),
  update: (id, data) => api.put(`/boards/${id}`, data),
  delete: (id) => api.delete(`/boards/${id}`),
}

export const columnsApi = {
  getByBoard: (boardId) => api.get(`/columns/board/${boardId}`),
  getById: (id) => api.get(`/columns/${id}`),
  create: (data) => api.post('/columns', data),
  update: (id, data) => api.put(`/columns/${id}`, data),
  reorder: (id, data) => api.put(`/columns/${id}/reorder`, data),
  delete: (id) => api.delete(`/columns/${id}`),
}

export const cardsApi = {
  getByColumn: (columnId) => api.get(`/cards/column/${columnId}`),
  getById: (id) => api.get(`/cards/${id}`),
  create: (data) => api.post('/cards', data),
  update: (id, data) => api.put(`/cards/${id}`, data),
  move: (id, data) => api.put(`/cards/${id}/move`, data),
  delete: (id) => api.delete(`/cards/${id}`),
}

export const usersApi = {
  getAll: () => api.get('/users'),
  getById: (id) => api.get(`/users/${id}`),
  create: (data) => api.post('/users', data),
  update: (id, data) => api.put(`/users/${id}`, data),
  updateStatus: (id, data) => api.put(`/users/${id}/status`, data),
  getAuditLogs: (id, params) => api.get(`/users/${id}/audit-logs`, { params }),
}

export default api
