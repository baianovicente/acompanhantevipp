'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { 
  FiArrowLeft, FiUpload, FiStar, FiTrash2, 
  FiCheck, FiCamera, FiAlertCircle, FiRefreshCw,
  FiPlus, FiInfo, FiX
} from 'react-icons/fi'
import api from '@/lib/api'
import { getLocalImageUrl, getLocalImageUrls } from '@/lib/imageUtils'
import Header from '@/components/common/Header'
import Footer from '@/components/common/Footer'

interface Photo {
  id: string
  url: string
  preview: string
  isCover: boolean
  isUploading?: boolean
  progress?: number
  isNew?: boolean
}

export default function PhotosPage() {
  const router = useRouter()
  const [photos, setPhotos] = useState<Photo[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [profileId, setProfileId] = useState<string>('')
  const [isDeleting, setIsDeleting] = useState(false)
  const [coverLoading, setCoverLoading] = useState<string | null>(null)

  useEffect(() => {
    
    const token = localStorage.getItem('userToken') || 
                  localStorage.getItem('token') || 
                  localStorage.getItem('adminToken')
    
    
    if (!token) {
      router.push('/login')
      return
    }

    // ✅ SEMPRE BUSCAR O PERFIL DO USUÁRIO LOGADO
    fetchMyProfile()
  }, [router])

  const fetchMyProfile = async () => {
    try {
      setLoading(true)
      setError('')

      const token = localStorage.getItem('userToken') || 
                    localStorage.getItem('token') || 
                    localStorage.getItem('adminToken')
      
      if (!token) {
        throw new Error('Token não encontrado')
      }

      const response = await api.get('/profiles/me')
      

      if (response.data.success && response.data.profile) {
        const profile = response.data.profile
        const id = profile.id
        
        
        // ✅ SALVAR O ID DO PERFIL DO USUÁRIO LOGADO
        setProfileId(id)
        localStorage.setItem('myProfileId', id)
        
        // ✅ CARREGAR AS FOTOS DO PERFIL LOGADO
        await fetchPhotos(id)
      } else {
        setError('Perfil não encontrado')
      }
    } catch (error) {
      console.error('❌ [PhotosPage] Erro ao buscar perfil:', error)
      setError('Erro ao carregar seu perfil')
    } finally {
      setLoading(false)
    }
  }

  const fetchPhotos = async (id: string) => {
    
    try {
      setLoading(true)
      
      const token = localStorage.getItem('userToken') || 
                    localStorage.getItem('token') || 
                    localStorage.getItem('adminToken')
      
      if (!token) {
        setPhotos([])
        setLoading(false)
        return
      }

      // ✅ VERIFICAR SE O ID É DO USUÁRIO LOGADO
      const myId = localStorage.getItem('myProfileId')
      
      if (id !== myId) {
        setError('Você não tem permissão para acessar estas fotos')
        setPhotos([])
        setLoading(false)
        return
      }

      const response = await api.get(`/media/profile/${id}`)
      
      
      if (response.data && response.data.photos && response.data.photos.length > 0) {
        const photoUrls = getLocalImageUrls(response.data.photos)
        
        const photoList = photoUrls.map((url: string, index: number) => {
          return {
            id: `photo-${Date.now()}-${index}`,
            url: url,
            preview: url,
            isCover: url === getLocalImageUrl(response.data.cover_photo),
            isUploading: false,
            progress: 100
          }
        })
        setPhotos(photoList)
      } else {
        setPhotos([])
      }
    } catch (error) {
      console.error('❌ Erro ao buscar fotos:', error)
      setPhotos([])
    } finally {
      setLoading(false)
    }
  }

  const handleFileSelect = async (files: FileList | null) => {
    if (!files) return
    setError('')
    setSuccess('')

    // ✅ VERIFICAR PERMISSÃO USANDO O ID DO USUÁRIO LOGADO
    const myId = localStorage.getItem('myProfileId')
    if (profileId !== myId) {
      setError('Você não tem permissão para enviar fotos para este perfil')
      return
    }

    const maxPhotos = 10 - photos.filter(p => !p.isUploading).length
    if (files.length > maxPhotos) {
      setError(`Você só pode adicionar mais ${maxPhotos} foto(s)`)
      return
    }

    const token = localStorage.getItem('userToken') || 
                  localStorage.getItem('token') || 
                  localStorage.getItem('adminToken')
    
    if (!token) {
      setError('Você precisa estar logado')
      router.push('/login')
      return
    }

    setUploading(true)

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i]
        if (!file.type.startsWith('image/')) {
          setError('Apenas imagens são permitidas')
          continue
        }

        const tempId = `temp-${Date.now()}-${i}`
        const preview = URL.createObjectURL(file)
        
        setPhotos(prev => [...prev, {
          id: tempId,
          url: preview,
          preview: preview,
          isCover: false,
          isUploading: true,
          progress: 0,
          isNew: true
        }])

        const formData = new FormData()
        formData.append('photo', file)

        const progressInterval = setInterval(() => {
          setPhotos(prev => 
            prev.map(p => 
              p.id === tempId && p.progress !== undefined && p.progress < 100
                ? { ...p, progress: (p.progress || 0) + 10 }
                : p
            )
          )
        }, 200)

        const response = await api.post('/media/upload', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        })

        clearInterval(progressInterval)

        if (response.status === 401) {
          localStorage.removeItem('token')
          localStorage.removeItem('userToken')
          localStorage.removeItem('adminToken')
          localStorage.removeItem('user')
          localStorage.removeItem('profileId')
          router.push('/login')
          throw new Error('Sessão expirada')
        }

        if (!response.data.success) {
          throw new Error(response.data.error || 'Erro no upload')
        }

        const result = response.data
        const API_URL = (process.env.NEXT_PUBLIC_API_URL || 'https://acompanhantevipp.com/api').replace(/\/api$/, '')
        const imageUrl = result.url.startsWith('http') ? result.url : `${API_URL}${result.url}`

        setPhotos(prev => 
          prev.map(p => 
            p.id === tempId 
              ? { 
                  ...p, 
                  url: imageUrl,
                  preview: imageUrl,
                  isUploading: false,
                  isCover: false,
                  progress: 100,
                  isNew: false
                }
              : p
          )
        )

        setSuccess(`Foto ${i + 1} de ${files.length} enviada!`)
      }

      setTimeout(() => {
        fetchPhotos(profileId)
      }, 1000)

    } catch (error: any) {
      console.error('❌ Erro no upload:', error)
      setError(error.message || 'Erro ao fazer upload')
      setPhotos(prev => prev.filter(p => !p.isNew))
    } finally {
      setUploading(false)
    }
  }

  const setAsCover = async (photoId: string) => {
    // ✅ VERIFICAR PERMISSÃO
    const myId = localStorage.getItem('myProfileId')
    if (profileId !== myId) {
      setError('Você não tem permissão para alterar este perfil')
      return
    }

    try {
      const token = localStorage.getItem('userToken') || 
                    localStorage.getItem('token') || 
                    localStorage.getItem('adminToken')
      
      if (!token) {
        setError('Você precisa estar logado')
        return
      }

      const photoIndex = photos.findIndex(p => p.id === photoId)
      if (photoIndex === -1) {
        setError('Foto não encontrada')
        return
      }

      setCoverLoading(photoId)
      setError('')

      const photo = photos[photoIndex]
      
      let relativePath = photo.url
      if (photo.url.includes('/uploads/')) {
        relativePath = '/uploads/' + photo.url.split('/uploads/')[1]
      } else if (photo.url.includes('uploads/')) {
        relativePath = '/uploads/' + photo.url.split('uploads/')[1]
      }

      const response = await api.post(`/media/cover/${profileId}`, { photoUrl: relativePath })

      if (!response.data.success) {
        throw new Error(response.data.error || 'Erro ao definir capa')
      }

      setPhotos(prev => 
        prev.map((p, index) => ({
          ...p,
          isCover: index === photoIndex
        }))
      )

      setSuccess('⭐ Foto de capa atualizada com sucesso!')
      
      setTimeout(() => {
        fetchPhotos(profileId)
      }, 1500)

    } catch (error: any) {
      console.error('❌ Erro ao definir capa:', error)
      setError(error.message || 'Erro ao definir foto de capa')
    } finally {
      setCoverLoading(null)
    }
  }

  const deletePhoto = async (photoId: string) => {
    // ✅ VERIFICAR PERMISSÃO
    const myId = localStorage.getItem('myProfileId')
    if (profileId !== myId) {
      setError('Você não tem permissão para deletar fotos deste perfil')
      return
    }

    const photoToDelete = photos.find(p => p.id === photoId)
    if (!photoToDelete) return
    
    if (!confirm('Tem certeza que deseja remover esta foto?')) return

    setIsDeleting(true)
    setError('')

    try {
      const token = localStorage.getItem('userToken') || 
                    localStorage.getItem('token') || 
                    localStorage.getItem('adminToken')
      
      const index = photos.findIndex(p => p.id === photoId)
      
      const response = await api.delete(`/media/${profileId}/${index}`)

      if (response.data.success) {
        setPhotos(prev => prev.filter(p => p.id !== photoId))
        setSuccess('Foto removida com sucesso!')
        setTimeout(() => {
          fetchPhotos(profileId)
        }, 500)
      } else {
        setError(response.data.error || 'Erro ao remover foto')
      }
    } catch (error) {
      console.error('Erro ao remover foto:', error)
      setError('Erro ao remover foto')
    } finally {
      setIsDeleting(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    handleFileSelect(e.dataTransfer.files)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-dark">
        <Header />
        <div className="pt-20 flex items-center justify-center h-screen">
          <div className="text-gold text-xl">Carregando...</div>
        </div>
      </div>
    )
  }

  const completedPhotos = photos.filter(p => !p.isUploading)

  return (
    <div className="min-h-screen bg-dark">
      <Header />
      
      <div className="pt-20 container mx-auto px-4 py-8 max-w-6xl">
        <div className="flex items-center space-x-4 mb-8">
          <button
            onClick={() => router.back()}
            className="text-gold/60 hover:text-gold transition-colors"
          >
            <FiArrowLeft size={24} />
          </button>
          <div className="flex-1">
            <h1 className="text-3xl font-display gold-text font-bold">Minhas Fotos</h1>
            <p className="text-gray-400 text-sm mt-1">
              Gerencie as fotos do seu perfil. Clique na ⭐ para definir a foto de capa.
            </p>
          </div>
          <button
            onClick={() => fetchPhotos(profileId)}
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

        <div
          className="border-2 border-dashed rounded-2xl p-12 text-center transition-all duration-300 mb-8 hover:border-gold/60 border-gold/30"
          onDrop={handleDrop}
          onDragOver={(e) => e.preventDefault()}
        >
          <div className="flex justify-center mb-4">
            <div className="p-4 rounded-full bg-gold/10 text-gold">
              <FiUpload size={32} />
            </div>
          </div>
          <h3 className="text-white font-semibold text-lg mb-2">
            Arraste suas fotos aqui
          </h3>
          <p className="text-gray-400 text-sm mb-2">
            ou clique para selecionar arquivos
          </p>
          <p className="text-xs text-gray-500">
            {completedPhotos.length} de 10 fotos adicionadas
          </p>
          <input
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            id="photo-upload"
            onChange={(e) => handleFileSelect(e.target.files)}
            disabled={uploading || photos.length >= 10}
          />
          <label
            htmlFor="photo-upload"
            className={`inline-block mt-4 btn-gold text-sm px-6 py-2 cursor-pointer ${
              (uploading || photos.length >= 10) ? 'opacity-50 cursor-not-allowed' : ''
            }`}
          >
            <FiCamera className="inline mr-2" />
            Selecionar Fotos
          </label>
        </div>

        {photos.length > 0 ? (
          <div className="glass-effect rounded-2xl p-6 border border-gold/10">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold text-gold">
                Minhas Fotos ({completedPhotos.length})
              </h2>
              <span className="text-xs text-gray-400">
                ⭐ = Foto de capa
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {photos.map((photo, index) => (
                <motion.div
                  key={photo.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: index * 0.05 }}
                  className="relative group bg-dark-light rounded-xl overflow-hidden border border-gold/10 aspect-square"
                >
                  {photo.isUploading ? (
                    <div className="absolute inset-0 bg-dark/70 flex flex-col items-center justify-center">
                      <div className="text-gold text-sm">{photo.progress || 0}%</div>
                      <div className="w-20 h-1 bg-dark-light rounded-full overflow-hidden mt-1">
                        <div 
                          className="h-full bg-gold transition-all duration-300"
                          style={{ width: `${photo.progress || 0}%` }}
                        />
                      </div>
                    </div>
                  ) : (
                    <>
                      <img
                        src={photo.url}
                        alt={`Foto ${index + 1}`}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          console.warn('⚠️ Erro ao carregar imagem:', photo.url)
                          e.currentTarget.src = '/images/avatars/default-avatar.svg'
                        }}
                      />
                      
                      {photo.isCover && (
                        <div className="absolute top-2 left-2 bg-gold text-dark text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center space-x-1 shadow-lg z-10">
                          <FiStar size={10} className="fill-current" />
                          <span>CAPA</span>
                        </div>
                      )}

                      <div className="absolute inset-0 bg-dark/60 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center space-x-2">
                        <button
                          onClick={() => setAsCover(photo.id)}
                          disabled={coverLoading === photo.id || photo.isCover}
                          className={`p-2 rounded-full transition-colors ${
                            photo.isCover 
                              ? 'bg-gold text-dark cursor-default' 
                              : 'bg-gold/20 text-gold hover:bg-gold/30'
                          } disabled:opacity-50 disabled:cursor-not-allowed`}
                          title={photo.isCover ? '⭐ Foto de capa atual' : 'Definir como capa'}
                        >
                          {coverLoading === photo.id ? (
                            <div className="w-4 h-4 border-2 border-gold border-t-transparent rounded-full animate-spin" />
                          ) : (
                            <FiStar size={16} className={photo.isCover ? 'fill-current' : ''} />
                          )}
                        </button>
                        <button
                          onClick={() => deletePhoto(photo.id)}
                          disabled={isDeleting}
                          className="p-2 rounded-full bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors disabled:opacity-50"
                          title="Remover"
                        >
                          <FiTrash2 size={16} />
                        </button>
                      </div>

                      <div className="absolute bottom-0 left-0 right-0 p-1 bg-dark/80">
                        <p className="text-[10px] text-gray-400 truncate text-center">
                          {photo.isCover ? '⭐ Foto de capa' : `Foto ${index + 1}`}
                        </p>
                      </div>
                    </>
                  )}
                </motion.div>
              ))}

              {photos.length < 10 && !uploading && (
                <label
                  htmlFor="photo-upload"
                  className="relative bg-dark-light rounded-xl border-2 border-dashed border-gold/20 hover:border-gold/40 transition-all duration-300 aspect-square flex items-center justify-center cursor-pointer group"
                >
                  <div className="text-center">
                    <div className="text-3xl text-gold/40 group-hover:text-gold/60 transition-colors mb-2">
                      <FiPlus />
                    </div>
                    <p className="text-xs text-gray-500">Adicionar foto</p>
                  </div>
                </label>
              )}
            </div>
          </div>
        ) : (
          <div className="text-center py-12 text-gray-400">
            <div className="text-6xl mb-4">📸</div>
            <p className="text-xl">Nenhuma foto disponível</p>
            <p className="text-sm mt-2">Clique em "Selecionar Fotos" para adicionar suas fotos.</p>
          </div>
        )}

        <div className="mt-6 glass-effect rounded-2xl p-4 border border-gold/10">
          <h3 className="text-sm font-semibold text-gold mb-2 flex items-center space-x-2">
            <FiInfo size={16} />
            <span>Dicas para suas fotos</span>
          </h3>
          <ul className="text-xs text-gray-400 space-y-1">
            <li>📸 • Use fotos de boa qualidade (mínimo 800x800px)</li>
            <li>⭐ • Clique na ⭐ para definir a foto de capa</li>
            <li>🗑️ • Clique no 🗑️ para remover uma foto</li>
            <li>📱 • As fotos devem estar no formato JPG ou PNG</li>
            <li>💡 • Fotos com boa iluminação têm mais visualizações</li>
          </ul>
        </div>
      </div>

      <Footer />
    </div>
  )
}