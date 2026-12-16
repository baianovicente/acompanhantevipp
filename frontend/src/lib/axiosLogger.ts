import axios from 'axios';

// ✅ INTERCEPTOR GLOBAL PARA LOGAR TODAS AS REQUISIÇÕES
const originalRequest = axios.request;

axios.interceptors.request.use((config) => {
  console.log(`🟡 [AXIOS] REQUISIÇÃO: ${config.method?.toUpperCase()} ${config.url}`);
  console.log(`🟡 [AXIOS] Headers:`, config.headers);
  console.log(`🟡 [AXIOS] Data:`, config.data);
  console.trace(`🟡 [AXIOS] Stack trace da requisição:`);
  return config;
});

axios.interceptors.response.use(
  (response) => {
    console.log(`🟢 [AXIOS] RESPOSTA: ${response.config.url} - Status: ${response.status}`);
    return response;
  },
  (error) => {
    console.log(`🔴 [AXIOS] ERRO: ${error.config?.url} - ${error.message}`);
    return Promise.reject(error);
  }
);

export default axios;
