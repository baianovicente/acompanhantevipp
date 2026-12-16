'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  FiCamera, FiUpload, FiX, FiTrash2, FiPlus, 
  FiClock, FiEye, FiArrowLeft, FiImage, FiVideo
} from 'react-icons/fi'
import Header from '@/components/common/Header'
import Footer from '@/components/common/Footer'
import api from '@/lib/api'

export default function StoriesPage() {
  const router = useRouter()
  const [stories, setStories] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [caption, setCaption] = useState('')
  const [preview, setPreview] = useState<string | null>(null)
  const [mediaType, setMediaType] = useState<'image' | 'video'>('image')
  const [showUpload, setShowUpload] = useState(false)
  const [userPlan, setUserPlan] = useState('free')

  useEffect(() => {
    loadStories()
    loadUserPlan()
  }, [])

  const loadUserPlan = async () => {
    try {
      const response = await api.get('/subscriptions/current')
      if (response.data.success) {
        setUserPlan(response.data.data.plan || 'free')
      }
    } catch (error) {
      console.error('Erro ao carregar plano:', error)
    }
  }

  const loadStories = async () => {
    try {
      setLoading(true)
      const response = await api.get('/stories/my')
      if (response.data.success) {
        setStories(response.data.data)
      }
    } catch (error) {
      console.error('Erro ao carregar stories:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.type.startsWith('image/')) {
      setMediaType('image')
    } else if (file.type.startsWith('video/')) {
      setMediaType('video')
    } else {
      alert('Por favor, selecione uma imagem ou vídeo')
      return
    }

    if (file.size > 10 * 1024 * 1024) {
      alert('Arquivo muito grande. Máximo 10MB.')
      return
    }

    setSelectedFile(file)
    const reader = new FileReader()
    reader.onloadend = () => {
      setPreview(reader.result as string)
    }
    reader.readAsDataURL(file)
    setShowUpload(true)
  }

  // ✅ CORREÇÃO: Função de upload melhorada para permitir múltiplos stories
  const handleUpload = async () => {
    if (!selectedFile) return

    // Verifica limite diário
    const todayStories = stories.filter(s => {
      const storyDate = new Date(s.created_at)
      const today = new Date()
      return storyDate.toDateString() === today.toDateString()
    })

    const maxStories = userPlan === 'premium' ? 10 : userPlan === 'vip' ? 5 : 0
    if (todayStories.length >= maxStories && maxStories > 0) {
      alert(`Limite de ${maxStories} stories por dia atingido!`)
      return
    }

    if (userPlan === 'free') {
      alert('Stories disponíveis apenas para planos VIP e Premium!')
      return
    }

    setUploading(true)
    try {
      // Upload da mídia
      const formData = new FormData()
      formData.append('media', selectedFile)
      
      const uploadRes = await api.post('/media/story/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })

      if (!uploadRes.data.success) {
        throw new Error('Erro ao fazer upload da mídia')
      }

      // ✅ CORREÇÃO: Cria o story com dados completos
      const storyRes = await api.post('/stories/create', {
        media_url: uploadRes.data.url,
        media_type: mediaType,
        caption: caption.trim() || '📸 Novo story!'
      })

      if (storyRes.data.success) {
        // ✅ Recarrega a lista de stories
        await loadStories()
        
        // ✅ Limpa o formulário e mantém na página para postar mais
        setShowUpload(false)
        setSelectedFile(null)
        setPreview(null)
        setCaption('')
        
        // ✅ Mostra mensagem de sucesso
        alert(`✅ Story publicado com sucesso! Você tem ${stories.length + 1} stories.`)
      }
    } catch (error: any) {
      console.error('Erro ao publicar story:', error)
      alert(error.response?.data?.error || 'Erro ao publicar story')
    } finally {
      setUploading(false)
    }
  }

  const handleDelete = async (storyId: string) => {
    if (!confirm('Tem certeza que deseja excluir este story?')) return

    try {
      await api.delete(`/stories/${storyId}`)
      await loadStories()
      alert('✅ Story excluído com sucesso!')
    } catch (error) {
      console.error('Erro ao excluir story:', error)
      alert('Erro ao excluir story')
    }
  }

  const isExpired = (expiresAt: string) => {
    return new Date(expiresAt) < new Date()
  }

  // ✅ Função para voltar corretamente
  const handleGoBack = () => {
    const fromProfile = localStorage.getItem('returnFrom')
    const profileId = localStorage.getItem('profileId')
    
    if (fromProfile === 'profile' && profileId) {
      // Volta para o perfil
      localStorage.removeItem('returnFrom')
      router.push(`/profile/${profileId}`)
    } else {
      // Volta para o dashboard
      router.push('/dashboard')
    }
  }

  const canPostStories = userPlan === 'vip' || userPlan === 'premium'

  if (loading) {
    return (
      <div className="min-h-screen bg-dark">
        <Header />
        <div className="pt-20 flex items-center justify-center h-screen">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-gold border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <div className="text-gold text-lg">Carregando stories...</div>
          </div>
        </div>
        <Footer />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-dark">
      <Header />
      
      <div className="container mx-auto px-4 pt-24 pb-12 max-w-4xl">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <button
              onClick={handleGoBack}
              className="text-gray-400 hover:text-white transition-colors"
            >
              <FiArrowLeft size={24} />
            </button>
            <h1 className="text-2xl font-bold text-white">📸 Meus Stories</h1>
          </div>
          <div className="text-sm text-gray-400">
            {userPlan === 'free' ? (
              <span className="text-yellow-400">💎 Faça upgrade para postar stories</span>
            ) : (
              <span>
                {stories.filter(s => !isExpired(s.expires_at)).length} / {userPlan === 'premium' ? 10 : 5} hoje
              </span>
            )}
          </div>
        </div>

        {userPlan === 'free' && (
          <div className="mb-6 p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-xl">
            <p className="text-yellow-400 text-sm">
              📢 Stories disponíveis apenas para planos VIP e Premium. 
              <button 
                onClick={() => router.push('/dashboard/planos')}
                className="ml-2 text-gold hover:underline font-medium"
              >
                Fazer upgrade agora →
              </button>
            </p>
          </div>
        )}

        <div className="mb-8">
          <button
            onClick={() => setShowUpload(true)}
            disabled={!canPostStories}
            className={`w-full py-4 rounded-2xl border-2 border-dashed transition-all flex items-center justify-center gap-2 ${
              canPostStories
                ? 'border-gold/30 hover:border-gold/60 bg-dark-light/50 text-gold hover:scale-[1.02]'
                : 'border-gray-600/30 bg-dark/30 text-gray-500 cursor-not-allowed'
            }`}
          >
            <FiPlus size={24} />
            <span>{canPostStories ? 'Publicar novo story' : 'Faça upgrade para publicar stories'}</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {stories.length === 0 ? (
            <div className="col-span-full text-center py-12">
              <div className="text-6xl mb-4">📸</div>
              <h3 className="text-xl text-white font-semibold mb-2">Nenhum story ainda</h3>
              <p className="text-gray-400">
                {canPostStories 
                  ? 'Publique seu primeiro story para aparecer na Home!'
                  : 'Assine um plano VIP ou Premium para começar a postar stories'
                }
              </p>
              {canPostStories && (
                <button
                  onClick={() => setShowUpload(true)}
                  className="mt-4 px-6 py-2 bg-gold text-dark rounded-xl font-medium hover:scale-105 transition-all"
                >
                  Publicar primeiro story
                </button>
              )}
            </div>
          ) : (
            stories.map((story) => {
              const expired = isExpired(story.expires_at)
              return (
                <motion.div
                  key={story.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className={`relative group rounded-xl overflow-hidden aspect-square ${
                    expired ? 'opacity-50' : ''
                  }`}
                >
                  <img
                    src={story.media_url}
                    alt="Story"
                    className="w-full h-full object-cover"
                    onError={(e) => e.currentTarget.src = '/images/avatars/default-avatar.svg'}
                  />
                  
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="absolute bottom-2 left-2 right-2">
                      <p className="text-white text-xs line-clamp-2">{story.caption}</p>
                      <div className="flex items-center justify-between mt-1">
                        <span className="text-[10px] text-gray-300 flex items-center gap-1">
                          <FiClock size={10} />
                          {expired ? 'Expirado' : story.formatted_date}
                        </span>
                        <button
                          onClick={() => handleDelete(story.id)}
                          className="p-1.5 bg-red-500/80 rounded-full hover:bg-red-500 transition-colors"
                        >
                          <FiTrash2 size={12} className="text-white" />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="absolute top-2 right-2">
                    {expired ? (
                      <span className="text-[10px] bg-red-500/80 text-white px-2 py-0.5 rounded-full">
                        Expirado
                      </span>
                    ) : (
                      <span className="text-[10px] bg-green-500/80 text-white px-2 py-0.5 rounded-full">
                        Ativo
                      </span>
                    )}
                  </div>

                  <div className="absolute bottom-2 right-2 text-white/70 text-xs flex items-center gap-1">
                    <FiEye size={12} />
                    {story.views || 0}
                  </div>
                </motion.div>
              )
            })
          )}
        </div>
      </div>

      <AnimatePresence>
        {showUpload && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/90 backdrop-blur-xl flex items-center justify-center p-4"
            onClick={() => !uploading && setShowUpload(false)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-dark-light rounded-2xl max-w-md w-full border border-white/10 p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold text-white">📸 Publicar Story</h3>
                <button
                  onClick={() => setShowUpload(false)}
                  className="text-gray-400 hover:text-white transition-colors"
                  disabled={uploading}
                >
                  <FiX size={24} />
                </button>
              </div>

              {!preview ? (
                <div
                  className="border-2 border-dashed border-gold/30 rounded-xl p-8 text-center cursor-pointer hover:border-gold/60 transition-all"
                  onClick={() => document.getElementById('storyFileInput')?.click()}
                >
                  <div className="text-6xl mb-4">📤</div>
                  <p className="text-white font-medium">Clique para selecionar</p>
                  <p className="text-gray-400 text-sm mt-1">Imagem ou vídeo (máx. 10MB)</p>
                  <input
                    id="storyFileInput"
                    type="file"
                    accept="image/*,video/*"
                    className="hidden"
                    onChange={handleFileSelect}
                    disabled={uploading}
                  />
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="relative rounded-xl overflow-hidden aspect-square bg-dark">
                    {mediaType === 'image' ? (
                      <img src={preview} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                      <video src={preview} className="w-full h-full object-cover" controls />
                    )}
                    <button
                      onClick={() => {
                        setPreview(null)
                        setSelectedFile(null)
                      }}
                      className="absolute top-2 right-2 p-1 bg-black/50 rounded-full hover:bg-black/70 transition-colors"
                      disabled={uploading}
                    >
                      <FiX size={16} className="text-white" />
                    </button>
                  </div>

                  <div>
                    <label className="text-sm text-gray-400 block mb-1">Legenda</label>
                    <input
                      type="text"
                      value={caption}
                      onChange={(e) => setCaption(e.target.value)}
                      placeholder="Digite uma legenda..."
                      className="w-full bg-dark/50 border border-white/10 rounded-lg px-4 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-gold/50"
                      disabled={uploading}
                      maxLength={100}
                    />
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button
                      onClick={() => setShowUpload(false)}
                      className="flex-1 py-3 rounded-xl bg-white/10 text-white font-medium hover:bg-white/20 transition-all"
                      disabled={uploading}
                    >
                      Cancelar
                    </button>
                    <button
                      onClick={handleUpload}
                      disabled={uploading || !selectedFile}
                      className="flex-1 py-3 rounded-xl bg-gold text-dark font-bold hover:scale-105 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                      {uploading ? (
                        <>
                          <div className="w-4 h-4 border-2 border-dark border-t-transparent rounded-full animate-spin" />
                          Publicando...
                        </>
                      ) : (
                        'Publicar'
                      )}
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <Footer />
    </div>
  )
}