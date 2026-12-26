// LESSON 3 - STEP 4: Axios API client
// PURPOSE: send every request to the backend with the saved login token

// 1. Load axios
import axios from 'axios';

// 2. Create one shared instance for the whole app
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

// 3. Before every request, attach the token from localStorage
api.interceptors.request.use((config) => {
  // 3.1 Read the token saved after sign in
  const token = localStorage.getItem('token');

  // 3.2 Add the standard Authorization header
  if (token) {
    config.headers.Authorization = ` Bearer ${token} `;
  }

  // 3.3 Continue the request
  return config;
});

// 4. Export the shared instance
export default api;
