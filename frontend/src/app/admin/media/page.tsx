'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { FiImage, FiUpload, FiTrash2, FiCheckCircle, FiXCircle } from 'react-icons/fi'
import { adminAuth } from '@/lib/auth'

interface MediaItem {
  id: string
  url: string
  type: string
  status: 'pending' | 'approved' | 'rejected'
  created_at: string
}

export default function AdminMediaPage() {
  const [media, setMedia] = useState<MediaItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // ✅ CORRIGIDO: URL sem /api no final
  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://acompanhantevipp.com/api'

  const loadMedia = async () => {
    try {
      setLoading(true)
      setError('')

      const token = adminAuth.getToken()
      if (!token) {
        setError('Token não encontrado. Faça login novamente.')
        return
      }

      // ✅ CORRIGIDO: Adicionar /api/ na URL
      const response = await fetch(`${API_URL}/admin/media`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      })

      if (response.ok) {
        const data = await response.json()
        setMedia(data.media || [])
      } else if (response.status === 401) {
        setError('Sessão expirada. Faça login novamente.')
        adminAuth.removeToken()
      } else {
        const errorData = await response.json()
        setError(errorData.error || 'Erro ao carregar mídia')
      }
    } catch (error) {
      console.error('Erro ao carregar mídia:', error)
      setError('Erro ao carregar mídia. Verifique a conexão.')
    } finally {
      setLoading(false)
    }
  }

  const handleApprove = async (id: string) => {
    try {
      const token = adminAuth.getToken()
      if (!token) return

      // ✅ CORRIGIDO: Adicionar /api/ na URL
      const response = await fetch(`${API_URL}/admin/media/${id}/approve`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      })

      if (response.ok) {
        setSuccess('✅ Mídia aprovada!')
        setTimeout(() => setSuccess(''), 3000)
        await loadMedia()
      } else {
        const errorData = await response.json()
        setError(errorData.error || 'Erro ao aprovar mídia')
      }
    } catch (error) {
      console.error('Erro ao aprovar mídia:', error)
      setError('Erro ao aprovar mídia')
    }
  }

  const handleReject = async (id: string) => {
    try {
      const token = adminAuth.getToken()
      if (!token) return

      // ✅ CORRIGIDO: Adicionar /api/ na URL
      const response = await fetch(`${API_URL}/admin/media/${id}/reject`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      })

      if (response.ok) {
        setSuccess('❌ Mídia rejeitada!')
        setTimeout(() => setSuccess(''), 3000)
        await loadMedia()
      } else {
        const errorData = await response.json()
        setError(errorData.error || 'Erro ao rejeitar mídia')
      }
    } catch (error) {
      console.error('Erro ao rejeitar mídia:', error)
      setError('Erro ao rejeitar mídia')
    }
  }

  useEffect(() => {
    loadMedia()
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-gold border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <div className="text-gold text-xl">Carregando mídia...</div>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8">
        <div>
          <h1 className="text-3xl font-display gold-text font-bold">Moderação de Mídia</h1>
          <p className="text-gray-400 text-sm mt-1">Gerencie e modere o conteúdo de mídia da plataforma</p>
        </div>
        <div className="flex space-x-3 mt-4 md:mt-0">
          <button
            onClick={loadMedia}
            className="btn-outline-gold flex items-center space-x-2 text-sm px-4 py-2.5"
          >
            <FiUpload size={18} />
            <span>Recarregar</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 px-4 py-3 rounded-lg mb-4 flex items-center space-x-2">
          <FiXCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="bg-green-500/10 border border-green-500/20 text-green-400 px-4 py-3 rounded-lg mb-4 flex items-center space-x-2">
          <FiCheckCircle size={18} />
          <span>{success}</span>
        </div>
      )}

      {media.length === 0 ? (
        <div className="text-center py-12">
          <div className="text-6xl mb-4">📸</div>
          <h3 className="text-xl text-white font-semibold mb-2">Nenhuma mídia encontrada</h3>
          <p className="text-gray-400">Não há mídia pendente de moderação no momento.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {media.map((item) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-effect rounded-2xl p-4 border border-gold/10 hover:border-gold/30 transition-all duration-300"
            >
              <div className="aspect-square rounded-xl overflow-hidden bg-dark-light mb-4">
                {item.type === 'image' ? (
                  <img
                    src={item.url}
                    alt="Mídia"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.src = '/images/placeholder-image.svg'
                    }}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-4xl">
                    🎬
                  </div>
                )}
              </div>
              <div className="flex justify-between items-center">
                <div>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                    item.status === 'approved' ? 'bg-green-500/20 text-green-400' :
                    item.status === 'rejected' ? 'bg-red-500/20 text-red-400' :
                    'bg-yellow-500/20 text-yellow-400'
                  }`}>
                    {item.status === 'approved' ? 'Aprovado' :
                     item.status === 'rejected' ? 'Rejeitado' :
                     'Pendente'}
                  </span>
                  <p className="text-xs text-gray-500 mt-1">
                    {new Date(item.created_at).toLocaleDateString('pt-BR')}
                  </p>
                </div>
                {item.status === 'pending' && (
                  <div className="flex space-x-2">
                    <button
                      onClick={() => handleApprove(item.id)}
                      className="p-2 bg-green-500/20 hover:bg-green-500/30 rounded-lg text-green-400 transition-colors"
                      title="Aprovar"
                    >
                      <FiCheckCircle size={18} />
                    </button>
                    <button
                      onClick={() => handleReject(item.id)}
                      className="p-2 bg-red-500/20 hover:bg-red-500/30 rounded-lg text-red-400 transition-colors"
                      title="Rejeitar"
                    >
                      <FiXCircle size={18} />
                    </button>
                  </div>
                )}
                {item.status === 'approved' && (
                  <div className="text-green-400 text-sm font-medium">✅ Aprovado</div>
                )}
                {item.status === 'rejected' && (
                  <div className="text-red-400 text-sm font-medium">❌ Rejeitado</div>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  )
}