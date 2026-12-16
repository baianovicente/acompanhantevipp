/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false,
  
  // 🔧 CONFIGURAÇÃO DO PROXY PARA O BACKEND - APENAS EM DESENVOLVIMENTO
  async rewrites() {
    // ✅ RETORNA VAZIO EM PRODUÇÃO
    if (process.env.NODE_ENV === 'production') {
      return [];
    }
    
    // ✅ APENAS EM DESENVOLVIMENTO
    return [
      {
        source: '/api/:path*',
        destination: 'http://localhost:5001/api/:path*'
      },
      {
        source: '/uploads/:path*',
        destination: 'http://localhost:5001/uploads/:path*'
      }
    ];
  },
  
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '5001',
        pathname: '/uploads/**',
      },
      {
        protocol: 'http',
        hostname: '127.0.0.1',
        port: '5001',
        pathname: '/uploads/**',
      },
      {
        protocol: 'https',
        hostname: 'acompanhantevipp.com',
        port: '',
        pathname: '/**',
      },
    ],
    unoptimized: true,
  },
  
  typescript: {
    ignoreBuildErrors: true,
  },
  
  // 🔧 HEADERS CORS (opcional - já que o backend já tem CORS)
  async headers() {
    return [
      {
        source: '/api/:path*',
        headers: [
          { key: 'Access-Control-Allow-Origin', value: 'https://acompanhantevipp.com' },
          { key: 'Access-Control-Allow-Methods', value: 'GET,POST,PUT,DELETE,OPTIONS' },
          { key: 'Access-Control-Allow-Headers', value: 'Content-Type, Authorization' },
        ],
      },
    ];
  },

  // 🔥 CORREÇÃO: Forçar o uso das variáveis de ambiente
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || 'https://acompanhantevipp.com',
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL || 'https://acompanhantevipp.com',
  },
}

module.exports = nextConfig