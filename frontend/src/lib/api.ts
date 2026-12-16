import axios from 'axios';

// 🔥 CORREÇÃO: URL FIXA para produção
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://acompanhantevipp.com';

console.log('🔧 [API] API_URL:', API_URL);

const getAuthToken = (): string | null => {
  try {
    const userToken = localStorage.getItem('userToken');
    if (userToken) return userToken;
    const token = localStorage.getItem('token');
    if (token) return token;
    const userType = localStorage.getItem('userType');
    const adminToken = localStorage.getItem('adminToken');
    if (userType === 'admin' && adminToken) return adminToken;
    return null;
  } catch (error) {
    console.error('❌ [API] Erro ao obter token:', error);
    return null;
  }
};

const api = axios.create({
  baseURL: `${API_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
  timeout: 30000,
  withCredentials: true,
});

// 🔥 INTERCEPTOR DE REQUISIÇÃO
api.interceptors.request.use(
  (config) => {
    const token = getAuthToken();
    console.log('📤 [API] Requisição:', config.method?.toUpperCase(), config.url);
    console.log('📤 [API] URL completa:', `${API_URL}/api${config.url}`);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    } else {
      console.warn('⚠️ [API] Nenhum token encontrado!');
    }
    return config;
  },
  (error) => {
    console.error('❌ [API] Erro na requisição:', error);
    return Promise.reject(error);
  }
);

// 🔥 INTERCEPTOR DE RESPOSTA
api.interceptors.response.use(
  (response) => {
    console.log('✅ [API] Resposta:', response.status, response.config.url);
    return response;
  },
  (error) => {
    console.error('❌ [API] Erro na resposta:', error.response?.status, error.response?.data);
    if (error.response?.status === 401) {
      console.warn('⚠️ [API] Token expirado, redirecionando para login...');
      localStorage.removeItem('userToken');
      localStorage.removeItem('token');
      localStorage.removeItem('adminToken');
      localStorage.removeItem('userType');
      if (typeof window !== 'undefined') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export const setUserSession = (data: { token: string; user: any }) => {
  const { token, user } = data;
  const userType = user.user_type || user.role || 'user';
  localStorage.setItem('userToken', token);
  localStorage.setItem('token', token);
  localStorage.setItem('userType', userType);
  localStorage.setItem('userData', JSON.stringify(user));
  localStorage.setItem('userId', user.id);
  console.log('✅ [API] Sessão do usuário configurada:', { userType, userId: user.id });
};

export const clearUserSession = () => {
  localStorage.removeItem('userToken');
  localStorage.removeItem('token');
  localStorage.removeItem('adminToken');
  localStorage.removeItem('userType');
  localStorage.removeItem('userData');
  localStorage.removeItem('userId');
  console.log('✅ [API] Sessão do usuário limpa');
};

// 🔥 FUNÇÃO PARA URL DE IMAGENS
export const getImageUrl = (path: string | null | undefined): string => {
  if (!path) {
    return '/placeholder.jpg';
  }
  
  // Se já for uma URL completa, retorna ela
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  
  // Se for um caminho relativo, adiciona o domínio
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${API_URL}${cleanPath}`;
};

export default api;
