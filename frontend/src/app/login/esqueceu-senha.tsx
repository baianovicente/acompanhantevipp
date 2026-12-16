'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { FiMail, FiArrowLeft, FiCheckCircle, FiAlertCircle } from 'react-icons/fi'
import Header from '@/components/common/Header'

export default function ForgotPasswordPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setSuccess(false)

    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || '${process.env.NEXT_PUBLIC_API_URL}'
      const response = await fetch(`${API_URL}/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Erro ao enviar email')
      }

      setSuccess(true)
    } catch (err: any) {
      setError(err.message || 'Erro ao processar solicitação')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-dark relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-gold/5 via-transparent to-transparent pointer-events-none" />
      
      <Header />
      
      <div className="flex items-center justify-center min-h-screen px-4 pt-20 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="glass-effect rounded-2xl p-8 max-w-md w-full border border-gold/10 shadow-2xl shadow-gold/5 relative"
        >
          <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-gold to-transparent" />

          <button
            onClick={() => router.push('/login')}
            className="flex items-center space-x-2 text-gold/60 hover:text-gold transition-colors mb-6"
          >
            <FiArrowLeft size={18} />
            <span className="text-sm">Voltar ao login</span>
          </button>

          <div className="text-center mb-6">
            <div className="relative inline-block">
              <div className="absolute -inset-4 bg-gold/10 rounded-full blur-2xl" />
              <div className="relative w-20 h-20 mx-auto bg-dark-light rounded-2xl border border-gold/30 flex items-center justify-center shadow-lg shadow-gold/10">
                <FiMail className="text-gold text-3xl" />
              </div>
            </div>
            <h1 className="text-2xl font-display gold-text font-bold mt-4">Recuperar Senha</h1>
            <p className="text-gray-400 text-sm mt-1">
              Enviaremos um link para redefinir sua senha
            </p>
          </div>

          {success ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center py-4"
            >
              <div className="w-16 h-16 mx-auto bg-green-500/20 rounded-full flex items-center justify-center mb-4">
                <FiCheckCircle size={32} className="text-green-400" />
              </div>
              <h3 className="text-white font-semibold text-lg">Email Enviado!</h3>
              <p className="text-gray-400 text-sm mt-2">
                Verifique sua caixa de entrada e siga as instruções para redefinir sua senha.
              </p>
              <Link
                href="/login"
                className="inline-block mt-6 text-gold hover:text-gold-light transition-colors"
              >
                Voltar para o login
              </Link>
            </motion.div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-xs font-medium text-gold/60 uppercase tracking-wider mb-1.5">
                  Email
                </label>
                <div className="relative group">
                  <FiMail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gold/40 group-focus-within:text-gold transition-colors" size={16} />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-dark-light/50 border border-gold/20 focus:border-gold/50 rounded-xl px-4 py-3 pl-11 text-white placeholder-gold/30 outline-none transition-all duration-300 focus:ring-2 focus:ring-gold/20"
                    placeholder="seu@email.com"
                    required
                  />
                </div>
              </div>

              {error && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="flex items-center space-x-2 text-red-400 text-sm bg-red-500/10 border border-red-500/20 p-3 rounded-xl"
                >
                  <FiAlertCircle size={16} />
                  <span>{error}</span>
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
                <span className="relative z-10">{loading ? 'Enviando...' : 'Enviar Link'}</span>
              </motion.button>

              <div className="text-center">
                <Link
                  href="/login"
                  className="text-sm text-gold/60 hover:text-gold transition-colors"
                >
                  Lembrou sua senha? Faça login
                </Link>
              </div>
            </form>
          )}
        </motion.div>
      </div>
    </div>
  )
}