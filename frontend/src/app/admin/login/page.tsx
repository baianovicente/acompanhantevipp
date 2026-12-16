'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { 
  FiMail, FiLock, FiEye, FiEyeOff, FiLogIn, 
  FiShield, FiLock as FiLockIcon, FiCheckSquare, FiSquare 
} from 'react-icons/fi'
import { adminAuth } from '@/lib/auth'

export default function AdminLoginPage() {
  const router = useRouter()
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [rememberLogin, setRememberLogin] = useState(false)
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  })

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://acompanhantevipp.com'

  useEffect(() => {
    const savedEmail = localStorage.getItem('adminEmail')
    const savedPassword = localStorage.getItem('adminPassword')
    const savedRemember = localStorage.getItem('adminRemember') === 'true'
    
    if (savedRemember && savedEmail) {
      setFormData({
        email: savedEmail,
        password: savedPassword || ''
      })
      setRememberLogin(true)
    }
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    // LOG: Ver o que está sendo enviado
    console.log('📤 [Admin Login] Enviando dados:', {
      email: formData.email,
      password: formData.password
    });

    try {
      const url = `${API_URL}/api/auth/login`;
      console.log('📤 [Admin Login] URL:', url);

      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          email: formData.email, 
          password: formData.password 
        })
      })

      console.log('📥 [Admin Login] Status:', response.status);

      const data = await response.json()
      console.log('📥 [Admin Login] Resposta:', data);

      if (!response.ok) {
        throw new Error(data.error || 'Credenciais inválidas')
      }

      const userType = data.user?.user_type || data.user?.type

      if (userType !== 'admin') {
        throw new Error('Acesso negado. Esta área é restrita para administradores.')
      }

      if (rememberLogin) {
        localStorage.setItem('adminEmail', formData.email)
        localStorage.setItem('adminPassword', formData.password)
        localStorage.setItem('adminRemember', 'true')
      } else {
        localStorage.removeItem('adminEmail')
        localStorage.removeItem('adminPassword')
        localStorage.removeItem('adminRemember')
      }

      adminAuth.setToken(data.token)
      localStorage.setItem('token', data.token)
      localStorage.setItem('adminToken', data.token)
      localStorage.setItem('adminUser', JSON.stringify(data.user))
      localStorage.setItem('adminUserType', userType)
      localStorage.setItem('userType', userType)

      console.log('✅ [Admin Login] Login bem sucedido! Redirecionando...');
      router.push('/admin/dashboard')
      
      setTimeout(() => {
        window.location.reload()
      }, 150)

    } catch (err: any) {
      console.error('❌ [Admin Login] Erro:', err)
      setError(err.message || 'Erro ao fazer login')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-dark flex items-center justify-center px-4">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-gold/5 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-gold/5 rounded-full blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative w-full max-w-md"
      >
        <div className="glass-effect rounded-2xl border border-gold/20 shadow-2xl shadow-gold/5 p-8 relative overflow-hidden">
          
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-gold to-transparent" />

          <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gold/10 border border-gold/30 px-6 py-1 rounded-full">
            <div className="flex items-center space-x-2">
              <FiShield size={12} className="text-gold" />
              <span className="text-gold text-[10px] font-bold tracking-widest uppercase">Área Restrita</span>
            </div>
          </div>

          <div className="text-center mb-8 mt-2">
            <div className="relative inline-block">
              <div className="absolute -inset-4 bg-gold/10 rounded-full blur-2xl" />
              <div className="relative w-20 h-20 mx-auto bg-dark-light rounded-2xl border border-gold/30 flex items-center justify-center shadow-lg shadow-gold/10">
                <FiShield className="text-gold text-4xl" />
              </div>
            </div>
            <h1 className="text-2xl font-bold text-white mt-4">Administrador</h1>
            <p className="text-gold/60 text-sm mt-1">Painel de controle exclusivo</p>
            
            <div className="flex items-center justify-center space-x-4 mt-4">
              <div className="flex items-center space-x-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                <span className="text-[10px] text-green-400">SSL Seguro</span>
              </div>
              <div className="w-px h-4 bg-gold/20" />
              <div className="flex items-center space-x-1.5">
                <FiLockIcon size={10} className="text-gold" />
                <span className="text-[10px] text-gold/60">Criptografado</span>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-xs font-medium text-gold/60 uppercase tracking-wider mb-1.5">
                Email Administrativo
              </label>
              <div className="relative group">
                <FiMail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gold/40 group-focus-within:text-gold transition-colors" size={16} />
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full bg-dark-light/50 border border-gold/20 focus:border-gold/50 rounded-xl px-4 py-3 pl-11 text-white placeholder-gold/30 outline-none transition-all duration-300 focus:ring-2 focus:ring-gold/20"
                  placeholder="Digite seu email"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gold/60 uppercase tracking-wider mb-1.5">
                Senha de Acesso
              </label>
              <div className="relative group">
                <FiLock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gold/40 group-focus-within:text-gold transition-colors" size={16} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full bg-dark-light/50 border border-gold/20 focus:border-gold/50 rounded-xl px-4 py-3 pl-11 pr-12 text-white placeholder-gold/30 outline-none transition-all duration-300 focus:ring-2 focus:ring-gold/20"
                  placeholder="Digite sua senha"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gold/40 hover:text-gold transition-colors"
                >
                  {showPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setRememberLogin(!rememberLogin)}
                className="flex items-center space-x-2 text-gold/60 hover:text-gold transition-colors group"
              >
                <div className="relative">
                  {rememberLogin ? (
                    <FiCheckSquare size={18} className="text-gold" />
                  ) : (
                    <FiSquare size={18} className="text-gold/40 group-hover:text-gold/60 transition-colors" />
                  )}
                </div>
                <span className="text-sm">Lembrar meus dados</span>
              </button>
              
              <Link 
                href="/forgot-password" 
                className="text-sm text-gold/40 hover:text-gold/70 transition-colors"
              >
                Esqueceu a senha?
              </Link>
            </div>

            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center space-x-2 text-red-400 text-sm bg-red-500/10 p-3 rounded-xl border border-red-500/20"
              >
                <FiLockIcon size={16} className="flex-shrink-0" />
                <span>{error}</span>
              </motion.div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full relative overflow-hidden group bg-gradient-to-r from-gold to-gold-dark hover:from-gold-dark hover:to-gold text-dark font-semibold py-3.5 rounded-xl transition-all duration-300 disabled:opacity-50 shadow-lg shadow-gold/20"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
              <div className="flex items-center justify-center space-x-2 relative z-10">
                <FiLogIn size={18} />
                <span>{loading ? 'Autenticando...' : 'Acessar Painel Admin'}</span>
              </div>
            </button>

            <div className="relative my-4">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gold/10" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="px-3 bg-dark text-gold/40">Acesso restrito</span>
              </div>
            </div>

            <Link 
              href="/login" 
              className="flex items-center justify-center space-x-2 text-sm text-gold/40 hover:text-gold/70 transition-colors group"
            >
              <span className="group-hover:-translate-x-1 transition-transform">←</span>
              <span>Voltar para login de usuário</span>
            </Link>
          </form>

          <div className="mt-6 pt-4 border-t border-gold/10">
            <p className="text-center text-[10px] text-gold/30">
              <span className="text-gold/50">◆</span> Todos os acessos são registrados <span className="text-gold/50">◆</span>
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  )
}