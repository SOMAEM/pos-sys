// 1. Read the best message we can find from an error
export const getErrorMessage = (
  error,
  fallback = 'Something went wrong. Please try again.'
) => {
  // 1.1 Nothing was thrown
  if (!error) return fallback;

  // 1.2 The backend sent a message
  const data = error.response?.data;
  if (data?.message) return data.message;

  // 1.3 The backend sent a list of validation errors
  if (Array.isArray(data?.errors) && data.errors.length > 0) {
    return data.errors
      .map((item) => item?.message || String(item))
      .join('\n');
  }

  // 1.4 The request timed out
  if (error.code === 'ECONNABORTED') {
    return 'The server took too long to respond. Please try again.';
  }

  // 1.5 The server could not be reached at all
  if (!error.response) {
    return 'Cannot reach the server. Check your connection and try again.';
  }

  // 1.6 Common HTTP status codes
  if (error.response.status === 401) {
    return 'Your session has expired. Please sign in again.';
  }
  if (error.response.status === 403) {
    return 'You do not have permission to do that.';
  }
  
  if (error.response.status >= 500) {
    return 'The server had a problem. Please try again later.';
  }
  

  // 1.7 Use the plain error message or the fallback
  return error.message || fallback;
};