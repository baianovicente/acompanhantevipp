'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import Header from '@/components/common/Header'
import Footer from '@/components/common/Footer'
import api from '@/lib/api' // ✅ USANDO O api CONFIGURADO
import { 
  FiUpload, FiStar, FiRefreshCw, FiInfo, 
  FiArrowLeft, FiAlertCircle, FiCheck, FiX,
  FiImage, FiClock, FiDollarSign
} from 'react-icons/fi'

interface HighlightBanner {
  id: string
  profile_id: string
  image_url: string
  title: string
  description: string
  is_active: boolean
  start_date: string | null
  end_date: string | null
  price: number
  status: 'active' | 'pending' | 'expired' | 'inactive'
}

export default function HighlightPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [banner, setBanner] = useState<any>(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [uploading, setUploading] = useState(false)
  const [isActive, setIsActive] = useState(false)

  useEffect(() => {
    const token = localStorage.getItem('userToken') || 
                  localStorage.getItem('token') || 
                  localStorage.getItem('adminToken')
    
    
    if (!token) {
      router.push('/login')
      return
    }
    fetchBanner()
  }, [router])

  const fetchBanner = async () => {
    try {
      setLoading(true)
      setError('')
      
      const token = localStorage.getItem('userToken') || 
                    localStorage.getItem('token') || 
                    localStorage.getItem('adminToken')
      
      if (!token) {
        throw new Error('Token não encontrado')
      }


      // ✅ CORRIGIDO: /profiles/me em vez de /profiles/my
      const response = await api.get('/profiles/me')


      if (response.data.success && response.data.profile) {
        const profile = response.data.profile
        setBanner(profile)
        setIsActive(profile.banner_active || false)
      }

    } catch (error: any) {
      console.error('❌ [Highlight] Erro:', error)
      setError(error.response?.data?.error || error.message || 'Erro ao carregar banner')
    } finally {
      setLoading(false)
    }
  }

  const handleUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    if (file.size > 5 * 1024 * 1024) {
      setError('A imagem deve ter no máximo 5MB')
      setTimeout(() => setError(''), 3000)
      return
    }

    if (!file.type.startsWith('image/')) {
      setError('Selecione uma imagem válida')
      setTimeout(() => setError(''), 3000)
      return
    }

    setUploading(true)
    setError('')
    setSuccess('')

    try {
      const token = localStorage.getItem('userToken') || 
                    localStorage.getItem('token') || 
                    localStorage.getItem('adminToken')
      
      if (!token) {
        throw new Error('Token não encontrado')
      }

      const formData = new FormData()
      formData.append('banner', file)


      // ✅ CORRIGIDO: Usando api (já tem /api)
      const response = await api.post('/media/upload-banner', formData, {
        headers: { 
          'Content-Type': 'multipart/form-data'
        }
      })


      setSuccess('✅ Banner atualizado com sucesso!')
      setTimeout(() => setSuccess(''), 3000)
      
      setTimeout(fetchBanner, 1000)

    } catch (error: any) {
      console.error('❌ [Highlight] Erro:', error)
      setError(error.response?.data?.error || error.message || 'Erro ao fazer upload')
      setTimeout(() => setError(''), 3000)
    } finally {
      setUploading(false)
      event.target.value = ''
    }
  }

  const toggleActive = async () => {
    try {
      const token = localStorage.getItem('userToken') || 
                    localStorage.getItem('token') || 
                    localStorage.getItem('adminToken')
      
      if (!token) {
        throw new Error('Token não encontrado')
      }

      const newStatus = !isActive
      setError('')
      setSuccess('')


      // ✅ CORRIGIDO: /profiles/me/banner em vez de /profiles/my/banner
      const response = await api.patch('/profiles/me/banner', { active: newStatus })


      setIsActive(newStatus)
      setSuccess(newStatus ? '✅ Banner ativado!' : '✅ Banner desativado!')
      setTimeout(() => setSuccess(''), 3000)

      setTimeout(fetchBanner, 500)

    } catch (error: any) {
      console.error('❌ [Highlight] Erro:', error)
      setError(error.response?.data?.error || error.message || 'Erro ao alterar status')
      setTimeout(() => setError(''), 3000)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-dark">
        <Header />
        <div className="pt-20 flex items-center justify-center h-screen">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-gold border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <div className="text-gold text-xl">Carregando...</div>
          </div>
        </div>
        <Footer />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-dark">
      <Header />
      
      <div className="pt-20 container mx-auto px-4 py-8 max-w-4xl">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => router.back()}
              className="text-gold/60 hover:text-gold transition-colors"
            >
              <FiArrowLeft size={24} />
            </button>
            <div>
              <h1 className="text-3xl font-display gold-text font-bold flex items-center space-x-3">
                <FiStar className="text-gold" />
                <span>Banner Destaque</span>
              </h1>
              <p className="text-gray-400 text-sm mt-1">
                Faça seu perfil se destacar na vitrine da Home
              </p>
            </div>
          </div>
          <button
            onClick={fetchBanner}
            className="text-gold/60 hover:text-gold transition-colors p-2"
            title="Recarregar"
          >
            <FiRefreshCw size={20} />
          </button>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 px-4 py-3 rounded-lg mb-4 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <FiAlertCircle />
              <span>{error}</span>
            </div>
            <button onClick={() => setError('')} className="text-red-400/60 hover:text-red-400">
              <FiX size={18} />
            </button>
          </div>
        )}
        
        {success && (
          <div className="bg-green-500/10 border border-green-500/20 text-green-400 px-4 py-3 rounded-lg mb-4 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <FiCheck />
              <span>{success}</span>
            </div>
            <button onClick={() => setSuccess('')} className="text-green-400/60 hover:text-green-400">
              <FiX size={18} />
            </button>
          </div>
        )}

        <div className="glass-effect rounded-2xl p-6 border border-gold/10">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <FiStar className="text-gold" size={24} />
              <h2 className="text-xl font-semibold text-white">Banner em Destaque</h2>
            </div>
            {banner?.banner_image && (
              <div className="flex items-center space-x-2">
                <button
                  onClick={toggleActive}
                  className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-green-500/20 text-green-400 hover:bg-green-500/30'
                      : 'bg-gray-500/20 text-gray-400 hover:bg-gray-500/30'
                  }`}
                >
                  {isActive ? '🟢 Ativo' : '🔴 Inativo'}
                </button>
                <span className={`text-xs px-2 py-1 rounded-full ${
                  isActive 
                    ? 'bg-green-500/20 text-green-400' 
                    : 'bg-red-500/20 text-red-400'
                }`}>
                  {isActive ? 'Exibindo' : 'Oculto'}
                </span>
              </div>
            )}
          </div>

          {banner?.banner_image ? (
            <div className="relative rounded-xl overflow-hidden">
              <img
                src={banner.banner_image}
                alt="Banner Destaque"
                className="w-full h-48 object-cover"
                onError={(e) => {
                  e.currentTarget.src = '/images/placeholder-banner.jpg'
                }}
              />
              <div className="absolute top-2 left-2 bg-gold text-dark text-xs font-bold px-2 py-1 rounded-full flex items-center space-x-1">
                <FiStar size={12} className="fill-current" />
                <span>DESTAQUE</span>
              </div>
              {isActive && (
                <div className="absolute top-2 right-2 bg-green-500 text-white text-xs font-bold px-2 py-1 rounded-full">
                  ● ATIVO
                </div>
              )}
            </div>
          ) : (
            <div className="border-2 border-dashed border-gold/30 rounded-xl p-12 text-center">
              <div className="text-6xl mb-4">📸</div>
              <p className="text-gray-400">Nenhum banner definido</p>
              <p className="text-xs text-gray-500 mt-1">
                Faça upload de uma imagem para aparecer em destaque
              </p>
            </div>
          )}

          <div className="mt-6">
            <label className={`btn-gold inline-block px-6 py-2 cursor-pointer hover:opacity-90 transition-opacity ${uploading ? 'opacity-50 cursor-not-allowed' : ''}`}>
              <FiUpload className="inline mr-2" />
              {uploading ? 'Enviando...' : 'Enviar Banner'}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleUpload}
                disabled={uploading}
              />
            </label>
            <p className="text-xs text-gray-500 mt-2 flex items-center space-x-1">
              <FiInfo className="inline" />
              <span>Formatos: JPG, PNG, WEBP. Tamanho máximo: 5MB</span>
            </p>
            {banner?.banner_image && (
              <p className="text-xs text-gray-500 mt-1 flex items-center space-x-1">
                <FiImage className="inline" />
                <span>Imagem atual: {banner.banner_image.split('/').pop()}</span>
              </p>
            )}
          </div>

          <div className="mt-6 p-4 bg-gold/5 border border-gold/10 rounded-lg">
            <h3 className="text-sm font-semibold text-gold mb-2 flex items-center space-x-2">
              <FiInfo size={16} />
              <span>Benefícios do Banner Destaque</span>
            </h3>
            <ul className="text-xs text-gray-400 space-y-1">
              <li>⭐ • Maior visibilidade na página inicial</li>
              <li>👁️ • Atrai mais visualizações para seu perfil</li>
              <li>📈 • Aumenta suas chances de contato</li>
              <li>✨ • Diferencia seu perfil dos demais</li>
            </ul>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  )
}