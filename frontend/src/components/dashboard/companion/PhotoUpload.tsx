'use client'

import { useState, useRef, useEffect } from 'react'
import { motion } from 'framer-motion'
import { 
  FiUpload, FiStar, FiTrash2, FiCheck, 
  FiCamera, FiAlertCircle, FiRefreshCw
} from 'react-icons/fi'
import Image from 'next/image'

interface Photo {
  id: string
  file?: File
  preview: string
  url?: string
  isCover: boolean
  uploadProgress: number
  status: 'pending' | 'uploading' | 'completed' | 'error'
}

interface PhotoUploadProps {
  profileId?: string
  onUploadComplete?: (photos: Photo[]) => void
  maxPhotos?: number
}

export function PhotoUpload({ profileId: propProfileId, onUploadComplete, maxPhotos = 10 }: PhotoUploadProps) {
  const [photos, setPhotos] = useState<Photo[]>([])
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // ✅ FUNÇÃO CORRIGIDA PARA BUSCAR PROFILE ID
  const getProfileId = (): string | null => {
    
    // 1. Tentar usar o profileId passado como prop
    if (propProfileId) {
      return propProfileId
    }

    // 2. Tentar buscar do localStorage
    try {
      const userStr = localStorage.getItem('user')
      
      if (!userStr) {
        return null
      }
      
      const user = JSON.parse(userStr)
      
      // 3. Tentar user.profile.id (PRIORIDADE MÁXIMA)
      if (user?.profile?.id) {
        return user.profile.id
      }
      
      // 4. Tentar localStorage profileId
      const storedProfileId = localStorage.getItem('profileId')
      if (storedProfileId) {
        return storedProfileId
      }
      
      // 5. Tentar user.id (fallback - NUNCA DEVERIA CHEGAR AQUI)
      if (user?.id) {
        return user.id
      }
    } catch (error) {
      console.error('❌ Erro ao buscar profileId:', error)
    }

    return null
  }

  // Buscar fotos existentes
  useEffect(() => {
    const fetchPhotos = async () => {
      try {
        const profileId = getProfileId()
        if (!profileId) {
          console.error('❌ Profile ID não encontrado para buscar fotos')
          setLoading(false)
          return
        }

        const token = localStorage.getItem('token')
        
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/media/profile/${profileId}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        })
        
        if (response.ok) {
          const data = await response.json()
          
          const existingPhotos = (data.photos || []).map((url: string, index: number) => ({
            id: `existing-${index}`,
            preview: url.startsWith('http') ? url : `${process.env.NEXT_PUBLIC_API_URL}${url}`,
            url: url,
            isCover: url === data.cover_photo,
            uploadProgress: 100,
            status: 'completed' as const
          }))
          setPhotos(existingPhotos)
        } else {
          console.error('❌ Erro ao buscar fotos:', response.status)
        }
      } catch (error) {
        console.error('❌ Erro ao buscar fotos:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchPhotos()
  }, [propProfileId])

  const handleFileSelect = (selectedFiles: FileList | null) => {
    if (!selectedFiles) return
    setError('')

    const currentPhotos = photos.filter(p => p.status === 'completed').length
    const availableSlots = maxPhotos - currentPhotos

    if (selectedFiles.length > availableSlots) {
      setError(`Você só pode adicionar mais ${availableSlots} foto(s)`)
      return
    }

    const newPhotos: Photo[] = []
    Array.from(selectedFiles).forEach((file) => {
      if (!file.type.startsWith('image/')) {
        setError('Apenas imagens são permitidas')
        return
      }

      const preview = URL.createObjectURL(file)
      newPhotos.push({
        id: `photo-${Date.now()}-${Math.random()}`,
        file,
        preview,
        isCover: false,
        uploadProgress: 0,
        status: 'pending'
      })
    })

    setPhotos(prev => [...prev, ...newPhotos])
  }

  const uploadPhotos = async () => {
    const pendingPhotos = photos.filter(p => p.status === 'pending')
    if (pendingPhotos.length === 0) return

    setUploading(true)
    setError('')

    // ✅ BUSCAR PROFILE ID CORRETAMENTE
    const profileId = getProfileId()
    
    if (!profileId) {
      setError('Perfil não encontrado. Faça login novamente.')
      setUploading(false)
      return
    }

    const token = localStorage.getItem('token')
    if (!token) {
      setError('Você precisa estar logado')
      setUploading(false)
      return
    }

    try {
      for (let i = 0; i < pendingPhotos.length; i++) {
        const photo = pendingPhotos[i]
        
        setPhotos(prev => 
          prev.map(p => 
            p.id === photo.id ? { ...p, status: 'uploading' } : p
          )
        )

        const formData = new FormData()
        formData.append('photo', photo.file!)
        formData.append('profileId', profileId)

        
        const response = await fetch('${process.env.NEXT_PUBLIC_API_URL}/media/upload', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`
          },
          body: formData
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.error || 'Erro no upload')
        }

        setPhotos(prev => 
          prev.map(p => 
            p.id === photo.id 
              ? { 
                  ...p, 
                  status: 'completed', 
                  url: data.url,
                  uploadProgress: 100,
                  isCover: i === 0 && photos.filter(p => p.status === 'completed').length === 0
                }
              : p
          )
        )
      }

      if (onUploadComplete) {
        const completed = photos.filter(p => p.status === 'completed')
        onUploadComplete(completed)
      }

    } catch (error: any) {
      console.error('❌ Erro no upload:', error)
      setError(error.message || 'Erro ao fazer upload das fotos')
    } finally {
      setUploading(false)
    }
  }

  const removePhoto = async (id: string) => {
    const photoToRemove = photos.find(p => p.id === id)
    if (!photoToRemove) return

    const profileId = getProfileId()
    if (!profileId) return

    if (photoToRemove.status === 'completed' && photoToRemove.url) {
      try {
        const token = localStorage.getItem('token')
        const index = photos.findIndex(p => p.id === id)
        await fetch(`${process.env.NEXT_PUBLIC_API_URL}/media/${profileId}/${index}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` }
        })
      } catch (error) {
        console.error('Erro ao remover foto:', error)
      }
    }

    setPhotos(prev => {
      const newPhotos = prev.filter(p => p.id !== id)
      if (photoToRemove.isCover && newPhotos.length > 0) {
        const firstPhoto = newPhotos.find(p => p.status === 'completed')
        if (firstPhoto) {
          firstPhoto.isCover = true
        }
      }
      return newPhotos
    })
  }

  const setAsCover = async (id: string) => {
    const photo = photos.find(p => p.id === id)
    if (!photo || !photo.url) return

    const profileId = getProfileId()
    if (!profileId) return

    try {
      const token = localStorage.getItem('token')
      const index = photos.findIndex(p => p.id === id)
      await fetch(`${process.env.NEXT_PUBLIC_API_URL}/media/cover/${profileId}/${index}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      })

      setPhotos(prev => 
        prev.map(p => ({
          ...p,
          isCover: p.id === id
        }))
      )
    } catch (error) {
      console.error('Erro ao definir capa:', error)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <FiRefreshCw className="text-gold animate-spin" size={24} />
      </div>
    )
  }

  const completedPhotos = photos.filter(p => p.status === 'completed')

  return (
    <div className="space-y-4">
      {/* Área de Upload com label associada */}
      <label 
        htmlFor="photo-upload-input"
        className="cursor-pointer block"
      >
        <div className="border-2 border-dashed border-gold/30 rounded-2xl p-8 text-center transition-all duration-300 hover:border-gold/60">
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
            {completedPhotos.length} de {maxPhotos} fotos adicionadas
          </p>
          {error && (
            <div className="mt-2 text-red-400 text-sm flex items-center justify-center space-x-1">
              <FiAlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}
        </div>
      </label>

      {/* Input com id, name e autocomplete */}
      <input
        ref={fileInputRef}
        id="photo-upload-input"
        name="photo"
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => handleFileSelect(e.target.files)}
        disabled={uploading}
        autoComplete="off"
        aria-label="Selecionar fotos para upload"
      />

      {/* Botão de seleção com label associada */}
      <button
        onClick={() => fileInputRef.current?.click()}
        disabled={uploading}
        className="w-full btn-gold text-sm px-6 py-2 disabled:opacity-50"
        aria-label="Abrir seletor de fotos"
      >
        <FiCamera className="inline mr-2" />
        Selecionar Fotos
      </button>

      {/* Lista de Fotos */}
      {photos.length > 0 && (
        <div>
          <div className="flex justify-between items-center mb-3">
            <h4 className="text-gold font-semibold">
              Fotos ({completedPhotos.length}/{maxPhotos})
            </h4>
            {photos.some(p => p.status === 'pending') && (
              <button
                onClick={uploadPhotos}
                disabled={uploading}
                className="btn-gold text-sm px-4 py-1.5 disabled:opacity-50"
              >
                {uploading ? 'Enviando...' : 'Enviar Fotos'}
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {photos.map((photo, index) => (
              <div
                key={photo.id}
                className="relative group bg-dark-light rounded-xl overflow-hidden border border-gold/10 aspect-square"
              >
                <Image
                  src={photo.preview}
                  alt={`Foto ${index + 1}`}
                  fill
                  className="object-cover"
                />

                {photo.status === 'uploading' && (
                  <div className="absolute inset-0 bg-dark/70 flex flex-col items-center justify-center">
                    <div className="text-gold text-sm">{photo.uploadProgress}%</div>
                    <div className="w-20 h-1 bg-dark-light rounded-full overflow-hidden mt-1">
                      <div 
                        className="h-full bg-gold transition-all duration-300"
                        style={{ width: `${photo.uploadProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                {photo.status === 'completed' && photo.isCover && (
                  <div className="absolute top-2 left-2">
                    <div className="bg-gold text-dark text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center space-x-1">
                      <FiStar size={10} />
                      <span>CAPA</span>
                    </div>
                  </div>
                )}

                {photo.status === 'completed' && (
                  <div className="absolute top-2 right-2">
                    <div className="bg-green-500/20 text-green-400 rounded-full p-1">
                      <FiCheck size={14} />
                    </div>
                  </div>
                )}

                <div className="absolute inset-0 bg-dark/60 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center space-x-2">
                  {photo.status === 'completed' && (
                    <button
                      onClick={() => setAsCover(photo.id)}
                      className={`p-2 rounded-full transition-colors ${
                        photo.isCover 
                          ? 'bg-gold text-dark' 
                          : 'bg-gold/20 text-gold hover:bg-gold/30'
                      }`}
                      title="Definir como capa"
                      aria-label={`Definir foto ${index + 1} como capa`}
                    >
                      <FiStar size={16} />
                    </button>
                  )}
                  {(photo.status === 'pending' || photo.status === 'completed') && (
                    <button
                      onClick={() => removePhoto(photo.id)}
                      className="p-2 rounded-full bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors"
                      title="Remover"
                      aria-label={`Remover foto ${index + 1}`}
                    >
                      <FiTrash2 size={16} />
                    </button>
                  )}
                </div>

                <div className="absolute bottom-0 left-0 right-0 p-1 bg-dark/80">
                  <p className="text-[10px] text-gray-400 truncate text-center">
                    {photo.status === 'pending' ? 'Pendente' :
                     photo.status === 'uploading' ? 'Enviando...' :
                     photo.status === 'completed' ? '✓ Enviado' : 'Erro'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}