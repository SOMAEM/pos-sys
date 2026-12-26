// LESSON 3 - STEP 4: Formatting helpers
// PURPOSE: show money and dates in the same friendly way on every page

// 1. Show an amount with two decimals and a dollar sign
export const formatMoney = (value) => {
 return `$${Number(value || 0).toFixed(2)}`;
};

// 2. Show a full date and time, for example 11/4/2026, 2:32 PM
export const formatDateTime = (value) => {
 if (!value) return '-';
return new Date(value).toLocaleString();
};

// 3. Show only the date part of a timestamp
export const formatDate = (value) => {
 if (!value) return '-';
 return new Date(value).toLocaleDateString();
};

// 4. Turn a saved /uploads path into a full URL the browser can open
const API_ORIGIN = (import.meta.env.VITE_API_URL || '').replace(/\/api\/v1\/?$/, '');

export const resolveImageUrl = (value) => {
 if (!value) return '';
 if (/^https?:\/\//i.test(value)) return value;
 return `${API_ORIGIN}${value.startsWith('/') ? value : `/${value}`}`;
};