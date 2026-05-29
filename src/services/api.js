import axios from 'axios';

const api = axios.create({
  baseURL: 'https://tms-backend-6zem.onrender.com/api', // Tùy chỉnh baseURL của backend ở đây
  headers: {
    'Content-Type': 'application/json',
  },
});

let activeRequests = 0;

const handleLoading = (isLoading) => {
  window.dispatchEvent(new CustomEvent('api_loading', { detail: { loading: isLoading } }));
};

api.interceptors.request.use(config => {
  if (!config.skipLoading) {
    activeRequests++;
    handleLoading(true);
  }
  return config;
}, error => {
  if (error.config && !error.config.skipLoading) {
    activeRequests--;
    if (activeRequests <= 0) {
      activeRequests = 0;
      handleLoading(false);
    }
  }
  return Promise.reject(error);
});

api.interceptors.response.use(response => {
  if (!response.config.skipLoading) {
    activeRequests--;
    if (activeRequests <= 0) {
      activeRequests = 0;
      handleLoading(false);
    }
  }
  return response;
}, error => {
  if (error.config && !error.config.skipLoading) {
    activeRequests--;
    if (activeRequests <= 0) {
      activeRequests = 0;
      handleLoading(false);
    }
  }
  return Promise.reject(error);
});

export default api;
