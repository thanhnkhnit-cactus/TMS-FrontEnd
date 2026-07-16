import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:8080/api', // Đổi về localhost để test code mới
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
