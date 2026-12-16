'use client'

import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  FiTrash2, FiStar, FiPlus, FiImage, FiCheck, FiLoader
} from 'react-icons/fi'
import api from '@/lib/api'
import { getLocalImageUrl } from '@/lib/imageUtils'
import toast from 'react-hot-toast'

interface Photo {
  id: string
  url: string
  isCover: boolean
  isUploading?: boolean
  progress?: number
  isNew?: boolean
  file?: File
}

const MAX_PHOTOS = 10
const MAX_SIZE_MB = 10

export default function ProfilePhotosManager() {
  const [photos, setPhotos] = useState<Photo[]>([])
  const [loading, setLoading] = useState(true)
  const [profileId, setProfileId] = useState<string>('')
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => { loadProfileAndPhotos() }, [])

  const getToken = () =>
    localStorage.getItem('userToken') ||
    localStorage.getItem('token') ||
    localStorage.getItem('adminToken')

  const loadProfileAndPhotos = async () => {
    try {
      setLoading(true)
      if (!getToken()) return

      const profRes = await api.get('/profiles/me')
      if (!profRes.data?.success || !profRes.data?.profile?.id) return

      const id = profRes.data.profile.id
      setProfileId(id)
      localStorage.setItem('myProfileId', id)

      const mediaRes = await api.get(`/media/profile/${id}`)
      const urls: string[] = mediaRes.data?.photos || []
      const cover = mediaRes.data?.cover_photo

      const list: Photo[] = urls.map((u, i) => ({
        id: `existing-${i}-${u}`,
        url: getLocalImageUrl(u),
        isCover: !!cover && (u === cover || getLocalImageUrl(u) === getLocalImageUrl(cover)),
        isUploading: false,
        progress: 100
      }))
      setPhotos(list)
    } catch (e) {
      console.error('❌ [PhotosManager] Erro ao carregar:', e)
    } finally {
      setLoading(false)
    }
  }

  const validateFiles = (files: File[]): File[] => {
    const valid: File[] = []
    for (const f of files) {
      if (!f.type.startsWith('image/')) {
        toast.error(`"${f.name}" não é uma imagem.`)
        continue
      }
      if (f.size > MAX_SIZE_MB * 1024 * 1024) {
        toast.error(`"${f.name}" é maior que ${MAX_SIZE_MB} MB.`)
        continue
      }
      valid.push(f)
    }
    return valid
  }

  const handleSelectFiles = (fileList: FileList | null) => {
    if (!fileList) return
    const files = validateFiles(Array.from(fileList))
    if (files.length === 0) return

    const currentCount = photos.filter(p => !p.isUploading).length
    const available = MAX_PHOTOS - currentCount
    if (available <= 0) {
      toast.error(`Limite de ${MAX_PHOTOS} fotos atingido.`)
      return
    }
    if (files.length > available) {
      toast.error(`Você só pode adicionar mais ${available} foto(s).`)
      return
    }

    files.forEach(f => uploadFile(f))
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const uploadFile = async (file: File) => {
    const tempId = `temp-${Date.now()}-${Math.random()}`
    const preview = URL.createObjectURL(file)

    setPhotos(prev => {
      const isFirst = prev.filter(p => !p.isUploading).length === 0
      return [...prev, {
        id: tempId, url: preview, isCover: isFirst,
        isUploading: true, progress: 0, isNew: true, file
      }]
    })

    try {
      const form = new FormData()
      form.append('photo', file)
      if (profileId) form.append('profileId', profileId)

      const res = await api.post('/media/upload', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (evt: any) => {
          const pct = evt.total ? Math.round((evt.loaded * 100) / evt.total) : 0
          setPhotos(prev => prev.map(p => p.id === tempId ? { ...p, progress: pct } : p))
        }
      })

      const data = res.data
      if (data?.success && data?.url) {
        const realUrl = getLocalImageUrl(data.url)
        setPhotos(prev => prev.map(p => p.id === tempId ? {
          id: `photo-${Date.now()}-${Math.random()}`,
          url: realUrl,
          isCover: p.isCover,
          isUploading: false,
          progress: 100
        } : p))
        toast.success('Foto adicionada!')
      } else {
        throw new Error(data?.error || 'Falha no upload')
      }
    } catch (e: any) {
      console.error('❌ [PhotosManager] Upload falhou:', e)
      setPhotos(prev => prev.filter(p => p.id !== tempId))
      toast.error(e?.response?.data?.error || 'Erro ao enviar foto.')
    }
  }

  const handleRemove = async (photo: Photo) => {
    if (photo.isUploading) return

    if (confirmDeleteId !== photo.id) {
      setConfirmDeleteId(photo.id)
      setTimeout(() => setConfirmDeleteId(c => c === photo.id ? null : c), 4000)
      return
    }
    setConfirmDeleteId(null)

    try {
      const currentList = photos.filter(p => !p.isUploading)
      const idx = currentList.findIndex(p => p.id === photo.id)
      if (idx < 0) return

      await api.delete(`/media/${profileId}/${idx}`)

      const remaining = photos.filter(p => p.id !== photo.id)
      if (photo.isCover && remaining.length > 0) {
        remaining[0].isCover = true
        try { await api.post(`/media/cover/${profileId}`, { photoUrl: remaining[0].url }) } catch {}
      }
      setPhotos(remaining)
      toast.success('Foto removida.')
    } catch (e: any) {
      console.error('❌ [PhotosManager] Erro ao remover:', e)
      toast.error(e?.response?.data?.error || 'Erro ao remover foto.')
    }
  }

  const handleSetCover = async (photo: Photo) => {
    if (photo.isUploading || photo.isCover) return
    try {
      const reordered = [photo, ...photos.filter(p => p.id !== photo.id)]
      setPhotos(reordered.map((p, i) => ({ ...p, isCover: i === 0 })))
      await api.post(`/media/cover/${profileId}`, { photoUrl: photo.url })
      toast.success('Capa atualizada!')
    } catch (e: any) {
      console.error('❌ [PhotosManager] Erro ao definir capa:', e)
      toast.error('Erro ao definir capa.')
      loadProfileAndPhotos()
    }
  }

  const onDragStart = (e: React.DragEvent, index: number) => {
    e.dataTransfer.setData('text/plain', String(index))
    e.dataTransfer.effectAllowed = 'move'
  }
  const onDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault(); setDragOverIndex(index)
  }
  const onDrop = async (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault(); setDragOverIndex(null)
    const fromIndex = Number(e.dataTransfer.getData('text/plain'))
    if (isNaN(fromIndex) || fromIndex === targetIndex) return

    const reordered = [...photos]
    const [moved] = reordered.splice(fromIndex, 1)
    reordered.splice(targetIndex, 0, moved)
    const withCover = reordered.map((p, i) => ({ ...p, isCover: i === 0 }))
    setPhotos(withCover)

    if (targetIndex === 0) {
      try { await api.post(`/media/cover/${profileId}`, { photoUrl: moved.url }) } catch {}
    }
  }

  if (loading) {
    return (
      <div className="glass-effect rounded-2xl p-6 border border-gold/10">
        <div className="flex items-center gap-2 text-gray-400">
          <FiLoader className="animate-spin" /> Carregando fotos...
        </div>
      </div>
    )
  }

  const visiblePhotos = photos.filter(p => !p.isUploading)
  const uploadingPhotos = photos.filter(p => p.isUploading)

  return (
    <div id="fotos" className="glass-effect rounded-2xl p-6 border border-gold/10">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-xl font-display font-bold text-white">Suas fotos</h2>
          <p className="text-xs text-gray-400 mt-1">
            {visiblePhotos.length} de {MAX_PHOTOS} fotos · A primeira é a capa · Arraste para reordenar
          </p>
        </div>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={visiblePhotos.length + uploadingPhotos.length >= MAX_PHOTOS}
          className="btn-gold px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 disabled:opacity-40"
        >
          <FiPlus /> Adicionar fotos
        </button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => handleSelectFiles(e.target.files)}
      />

      {visiblePhotos.length === 0 && uploadingPhotos.length === 0 && (
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="w-full border-2 border-dashed border-gold/30 rounded-xl p-10 text-center hover:border-gold/60 transition-colors"
        >
          <FiImage className="mx-auto text-4xl text-gold/60 mb-3" />
          <p className="text-white font-semibold">Adicione sua primeira foto</p>
          <p className="text-xs text-gray-400 mt-1">Toque aqui para escolher da galeria</p>
        </button>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 mt-4">
        <AnimatePresence>
          {visiblePhotos.map((photo, index) => (
            <motion.div
              key={photo.id}
              layout
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              draggable
              onDragStart={(e) => onDragStart(e as any, index)}
              onDragOver={(e) => onDragOver(e as any, index)}
              onDrop={(e) => onDrop(e as any, index)}
              className={`relative aspect-square rounded-xl overflow-hidden border-2 group cursor-move ${
                photo.isCover ? 'border-gold' : 'border-gold/20'
              } ${dragOverIndex === index ? 'ring-2 ring-gold' : ''}`}
            >
              <img
                src={photo.url}
                alt={`Foto ${index + 1}`}
                className="w-full h-full object-cover"
                onError={(e) => { (e.target as HTMLImageElement).src = '/images/avatars/default-avatar.png' }}
              />

              {photo.isCover && (
                <div className="absolute top-2 left-2 bg-gold text-dark text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                  <FiStar size={10} /> CAPA
                </div>
              )}

              <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                {!photo.isCover && (
                  <button
                    type="button"
                    onClick={() => handleSetCover(photo)}
                    className="bg-gold text-dark rounded-full p-2"
                    title="Tornar capa"
                  >
                    <FiStar size={14} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleRemove(photo)}
                  className={`rounded-full p-2 ${
                    confirmDeleteId === photo.id ? 'bg-red-600 text-white' : 'bg-red-500/80 text-white'
                  }`}
                  title={confirmDeleteId === photo.id ? 'Toque de novo para confirmar' : 'Remover'}
                >
                  {confirmDeleteId === photo.id ? <FiCheck size={14} /> : <FiTrash2 size={14} />}
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {uploadingPhotos.map((photo) => (
          <div key={photo.id} className="relative aspect-square rounded-xl overflow-hidden border-2 border-gold/20">
            <img src={photo.url} alt="Enviando" className="w-full h-full object-cover opacity-50" />
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60">
              <FiLoader className="animate-spin text-gold mb-1" />
              <span className="text-xs text-white">{photo.progress ?? 0}%</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
