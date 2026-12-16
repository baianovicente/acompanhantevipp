/**
 * CONFIGURAÇÃO CENTRALIZADA DA API
 * TUDO VEM DO .env - NUNCA MAIS VAI PRECISAR CORRIGIR!
 */

// ✅ URL BASE SEM /api (vem do .env)
export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://acompanhantevipp.com';

// ✅ URL BASE COM /api (para chamadas fetch)
export const API_BASE_URL = `${API_URL}/api`;

// ✅ URL DO FRONTEND
export const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://acompanhantevipp.com';

// ✅ AMBIENTES
export const IS_PRODUCTION = process.env.NODE_ENV === 'production';
export const IS_DEVELOPMENT = process.env.NODE_ENV === 'development';

// ✅ FUNÇÃO PARA OBTER URL COMPLETA DA API
export const getApiUrl = (endpoint: string): string => {
  const cleanEndpoint = endpoint.startsWith('/api/') ? endpoint.replace('/api/', '/') : endpoint;
  const path = cleanEndpoint.startsWith('/') ? cleanEndpoint : `/${cleanEndpoint}`;
  return `${API_BASE_URL}${path}`;
};

// ✅ FUNÇÃO PARA CORRIGIR URLS DE IMAGENS
export const getImageUrl = (url: string | null | undefined): string => {
  if (!url) return '/images/avatars/default-avatar.svg';
  
  if (url.startsWith('http://') || url.startsWith('https://')) {
    if (url.includes('localhost:5001') || url.includes('127.0.0.1:5001')) {
      const path = url.replace(/^https?:\/\/[^\/]+/, '');
      return `${API_URL}${path}`;
    }
    if (/^https?:\/\//i.test(url)) return url;
    return url;
  }
  
  if (url.startsWith('/')) return `${API_URL}${url}`;
  return `${API_URL}/${url}`;
};

export default {
  API_URL,
  API_BASE_URL,
  APP_URL,
  IS_PRODUCTION,
  IS_DEVELOPMENT,
  getApiUrl,
  getImageUrl,
};