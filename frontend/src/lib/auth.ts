// frontend/src/lib/auth.ts

const ADMIN_TOKEN_KEY = 'adminToken';
const USER_TOKEN_KEY = 'userToken';

// Tipos para facilitar o uso
export type UserType = 'admin' | 'user' | null;

// Gerenciador de autenticação do Admin
export const adminAuth = {
  setToken: (token: string) => {
    localStorage.setItem(ADMIN_TOKEN_KEY, token);
    localStorage.setItem('token', token); // Também salvar no token padrão
    localStorage.setItem('userType', 'admin');
  },
  getToken: () => {
    return localStorage.getItem(ADMIN_TOKEN_KEY) || localStorage.getItem('token');
  },
  removeToken: () => {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
    localStorage.removeItem('token');
    localStorage.removeItem('userType');
    localStorage.removeItem('adminUser');
    localStorage.removeItem('adminUserType');
  },
  isAuthenticated: () => {
    const token = localStorage.getItem(ADMIN_TOKEN_KEY) || localStorage.getItem('token');
    const userType = localStorage.getItem('userType');
    return !!token && userType === 'admin';
  },
  logout: () => {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
    localStorage.removeItem('token');
    localStorage.removeItem('userType');
    localStorage.removeItem('adminUser');
    localStorage.removeItem('adminUserType');
    window.location.href = '/admin/login';
  }
};

// Gerenciador de autenticação do Usuário
export const userAuth = {
  setToken: (token: string) => {
    localStorage.setItem(USER_TOKEN_KEY, token);
    localStorage.setItem('token', token);
    localStorage.setItem('userType', 'user');
  },
  getToken: () => {
    return localStorage.getItem(USER_TOKEN_KEY) || localStorage.getItem('token');
  },
  removeToken: () => {
    localStorage.removeItem(USER_TOKEN_KEY);
    localStorage.removeItem('token');
    localStorage.removeItem('userType');
  },
  isAuthenticated: () => {
    const token = localStorage.getItem(USER_TOKEN_KEY) || localStorage.getItem('token');
    const userType = localStorage.getItem('userType');
    return !!token && userType === 'user';
  },
  logout: () => {
    localStorage.removeItem(USER_TOKEN_KEY);
    localStorage.removeItem('token');
    localStorage.removeItem('userType');
    localStorage.removeItem('user');
    window.location.href = '/login';
  }
};

// Função para obter o tipo de usuário atual
export const getCurrentUserType = (): UserType => {
  if (adminAuth.isAuthenticated()) return 'admin';
  if (userAuth.isAuthenticated()) return 'user';
  return null;
};

// Função para fazer logout de todos os usuários (útil para debug)
export const logoutAll = () => {
  adminAuth.removeToken();
  userAuth.removeToken();
  localStorage.removeItem('token');
  localStorage.removeItem('userType');
  localStorage.removeItem('user');
  localStorage.removeItem('adminUser');
};

// Função auxiliar para pegar o token correto baseado no tipo
export const getTokenByType = (type: UserType) => {
  if (type === 'admin') return adminAuth.getToken();
  if (type === 'user') return userAuth.getToken();
  return null;
};

// Função para verificar se há algum usuário logado
export const isAnyUserLogged = () => {
  return adminAuth.isAuthenticated() || userAuth.isAuthenticated();
};