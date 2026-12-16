'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { 
  FiMail, FiLock, FiEye, FiEyeOff, FiLogIn, 
  FiUser, FiHeart, FiStar, FiShield, FiCheckCircle
} from 'react-icons/fi'
import Header from '@/components/common/Header'
import { adminAuth, userAuth } from '@/lib/auth'

export default function LoginPage() {
  const router = useRouter()
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [rememberMe, setRememberMe] = useState(false)
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  })

  // URL base sem /api no final (o /api será adicionado na requisição)
  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://acompanhantevipp.com'

  useEffect(() => {
    const savedEmail = localStorage.getItem('savedEmail')
    const savedPassword = localStorage.getItem('savedPassword')
    const savedRemember = localStorage.getItem('rememberMe')
    
    if (savedRemember === 'true' && savedEmail) {
      setFormData({
        email: savedEmail,
        password: savedPassword || ''
      })
      setRememberMe(true)
    }
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: formData.email,
          password: formData.password
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Credenciais inválidas')
      }

      const isAdmin = data.user?.user_type === 'admin' || data.user?.is_admin === true

      if (isAdmin) {
        adminAuth.setToken(data.token)
      } else {
        userAuth.setToken(data.token)
      }

      localStorage.setItem('user', JSON.stringify(data.user))
      localStorage.setItem('userType', data.user?.user_type || data.user?.type || 'companion')
      
      if (data.user?.profile?.id) {
        localStorage.setItem('profileId', data.user.profile.id)
      } else if (data.user?.profileId) {
        localStorage.setItem('profileId', data.user.profileId)
      }

      if (rememberMe) {
        localStorage.setItem('savedEmail', formData.email)
        localStorage.setItem('savedPassword', formData.password)
        localStorage.setItem('rememberMe', 'true')
      } else {
        localStorage.removeItem('savedEmail')
        localStorage.removeItem('savedPassword')
        localStorage.removeItem('rememberMe')
      }

      if (isAdmin) {
        router.push('/admin/dashboard')
      } else {
        router.push('/')
      }
      
      setTimeout(() => {
        window.location.reload()
      }, 150)
      
    } catch (err: any) {
      setError(err.message || 'Erro ao fazer login')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-dark relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-gold/5 via-transparent to-transparent pointer-events-none" />
      <div className="absolute top-20 right-10 w-64 h-64 bg-gold/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-20 left-10 w-48 h-48 bg-gold/5 rounded-full blur-3xl pointer-events-none" />
      
      <Header />
      
      <div className="flex items-center justify-center min-h-screen px-4 pt-20 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="glass-effect rounded-2xl p-8 max-w-md w-full border border-gold/10 shadow-2xl shadow-gold/5 relative"
        >
          <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-gold to-transparent" />

          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
            className="text-center mb-6"
          >
            <div className="relative inline-block">
              <div className="absolute -inset-4 bg-gold/10 rounded-full blur-2xl" />
              <div className="relative w-20 h-20 mx-auto bg-dark-light rounded-2xl border border-gold/30 flex items-center justify-center shadow-lg shadow-gold/10">
                <FiUser className="text-gold text-4xl" />
              </div>
            </div>
            <div className="text-3xl font-display gold-text font-bold tracking-tight mt-3">
              AcompanhanteVip
            </div>
            <div className="flex items-center justify-center space-x-2 mt-1.5">
              <FiHeart className="text-gold/30 text-xs" />
              <p className="text-gray-400 text-sm">Plataforma de acompanhantes de luxo</p>
              <FiHeart className="text-gold/30 text-xs" />
            </div>
            
            <div className="flex items-center justify-center space-x-4 mt-3">
              <div className="flex items-center space-x-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-green-500" />
                <span className="text-[10px] text-green-400/60">Conexão segura</span>
              </div>
              <div className="w-px h-3 bg-gold/20" />
              <div className="flex items-center space-x-1.5">
                <FiLock size={10} className="text-gold/40" />
                <span className="text-[10px] text-gold/40">SSL</span>
              </div>
            </div>
          </motion.div>

          <form onSubmit={handleSubmit} className="space-y-5 mt-4">
            <div>
              <label className="block text-xs font-medium text-gold/60 uppercase tracking-wider mb-1.5">
                Email
              </label>
              <div className="relative group">
                <FiMail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gold/40 group-focus-within:text-gold transition-colors" size={16} />
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full bg-dark-light/50 border border-gold/20 focus:border-gold/50 rounded-xl px-4 py-3 pl-11 text-white placeholder-gold/30 outline-none transition-all duration-300 focus:ring-2 focus:ring-gold/20"
                  placeholder="seu@email.com"
                  required
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="block text-xs font-medium text-gold/60 uppercase tracking-wider">
                  Senha
                </label>
                <Link 
                  href="/forgot-password" 
                  className="text-xs text-gold/40 hover:text-gold transition-colors"
                >
                  Esqueceu?
                </Link>
              </div>
              <div className="relative group">
                <FiLock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gold/40 group-focus-within:text-gold transition-colors" size={16} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full bg-dark-light/50 border border-gold/20 focus:border-gold/50 rounded-xl px-4 py-3 pl-11 pr-12 text-white placeholder-gold/30 outline-none transition-all duration-300 focus:ring-2 focus:ring-gold/20"
                  placeholder="••••••••"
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
              <label className="flex items-center space-x-2 cursor-pointer group">
                <div className="relative">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="sr-only"
                  />
                  <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-all duration-300 ${
                    rememberMe 
                      ? 'bg-gold border-gold shadow-lg shadow-gold/20' 
                      : 'border-gold/30 group-hover:border-gold/60 bg-dark-light/50'
                  }`}>
                    {rememberMe && <FiCheckCircle size={14} className="text-dark" />}
                  </div>
                </div>
                <span className="text-sm text-gray-400 group-hover:text-gold/70 transition-colors">
                  Lembrar-me
                </span>
              </label>
            </div>

            {error && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="text-red-400 text-sm text-center bg-red-500/10 border border-red-500/20 p-3 rounded-xl"
              >
                {error}
              </motion.div>
            )}

            <motion.button
              type="submit"
              disabled={loading}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="w-full relative overflow-hidden group bg-gradient-to-r from-gold to-gold-dark hover:from-gold-dark hover:to-gold text-dark font-semibold py-3.5 rounded-xl transition-all duration-300 disabled:opacity-50 shadow-lg shadow-gold/20"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
              <div className="flex items-center justify-center space-x-2 relative z-10">
                <FiLogIn size={18} />
                <span>{loading ? 'Entrando...' : 'Entrar'}</span>
              </div>
            </motion.button>
          </form>

          <div className="mt-6 space-y-4">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gold/10" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="px-4 bg-dark text-gold/40">ou</span>
              </div>
            </div>

            <div className="text-center">
              <p className="text-gray-400 text-sm">
                Não tem conta?{' '}
                <Link 
                  href="/register" 
                  className="text-gold hover:text-gold-light transition-colors font-medium hover:underline"
                >
                  Criar Conta
                </Link>
              </p>
            </div>

            <div className="pt-3 border-t border-gold/10">
              <Link 
                href="/admin/login" 
                className="text-xs text-gold/40 hover:text-gold/70 transition-colors flex items-center justify-center space-x-2 group"
              >
                <FiShield size={14} className="group-hover:text-gold transition-colors" />
                <span>Acessar área administrativa</span>
                <FiStar size={12} className="group-hover:text-gold transition-colors" />
              </Link>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-gold/10">
            <p className="text-center text-[10px] text-gold/30">
              <span className="text-gold/50">✦</span> Ambiente seguro e confiável <span className="text-gold/50">✦</span>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  )
}