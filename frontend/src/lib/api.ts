import axios from 'axios';

export type SessionUser = {
  id: string;
  name: string | null;
  email: string;
  role: 'CUSTOMER' | 'SELLER' | 'ADMIN';
  createdAt: string;
};

export const apiBaseUrl =
  process.env.NEXT_PUBLIC_API_URL ??
  process.env.VITE_API_URL ??
  'http://localhost:3001';

export const api = axios.create({
  baseURL: apiBaseUrl,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' }
});
