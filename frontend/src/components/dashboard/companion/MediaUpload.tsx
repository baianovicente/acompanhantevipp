'use client'

import { useState, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  FiUpload, FiX, FiImage, FiVideo, FiCheck, 
  FiStar, FiTrash2, FiFile, FiClock
} from 'react-icons/fi'
import Image from 'next/image'

interface MediaFile {
  id: string
  file: File
  preview: string
  type: 'photo' | 'video'
  isCover: boolean
  uploadProgress: number
  status: 'pending' | 'uploading' | 'completed' | 'error'
  url?: string
}

interface MediaUploadProps {
  onUploadComplete?: (files: MediaFile[]) => void
  maxPhotos?: number
  maxVideos?: number
  existingMedia?: MediaFile[]
}

export function MediaUpload({ 
  onUploadComplete, 
  maxPhotos = 10, 
  maxVideos = 3,
  existingMedia = []
}: MediaUploadProps) {
  const [files, setFiles] = useState<MediaFile[]>(existingMedia)
  const [isDragging, setIsDragging] = useState(false)
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const photoCount = files.filter(f => f.type === 'photo').length
  const videoCount = files.filter(f => f.type === 'video').length
  const canUploadPhoto = photoCount < maxPhotos
  const canUploadVideo = videoCount < maxVideos

  const handleFileSelect = (selectedFiles: FileList | null) => {
    if (!selectedFiles) return

    const newFiles: MediaFile[] = []
    
    Array.from(selectedFiles).forEach((file) => {
      const isVideo = file.type.startsWith('video/')
      const isPhoto = file.type.startsWith('image/')
      
      if (isPhoto && !canUploadPhoto) return
      if (isVideo && !canUploadVideo) return
      
      const preview = URL.createObjectURL(file)
      
      newFiles.push({
        id: `file-${Date.now()}-${Math.random()}`,
        file,
        preview,
        type: isVideo ? 'video' : 'photo',
        isCover: false,
        uploadProgress: 0,
        status: 'pending'
      })
    })

    setFiles(prev => [...prev, ...newFiles])
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    handleFileSelect(e.dataTransfer.files)
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = () => {
    setIsDragging(false)
  }

  const removeFile = (id: string) => {
    setFiles(prev => {
      const newFiles = prev.filter(f => f.id !== id)
      // Se a foto removida era capa, remover o flag
      const removedFile = prev.find(f => f.id === id)
      if (removedFile?.isCover) {
        // Definir a primeira foto como capa se existir
        const firstPhoto = newFiles.find(f => f.type === 'photo')
        if (firstPhoto) {
          firstPhoto.isCover = true
        }
      }
      return newFiles
    })
  }

  const setAsCover = (id: string) => {
    setFiles(prev => {
      return prev.map(f => ({
        ...f,
        isCover: f.type === 'photo' ? f.id === id : f.isCover
      }))
    })
  }

  const simulateUpload = async () => {
    setUploading(true)
    
    const pendingFiles = files.filter(f => f.status === 'pending')
    
    for (const file of pendingFiles) {
      // Simular upload com progresso
      for (let progress = 0; progress <= 100; progress += 10) {
        await new Promise(resolve => setTimeout(resolve, 100))
        setFiles(prev => 
          prev.map(f => 
            f.id === file.id 
              ? { ...f, uploadProgress: progress, status: progress === 100 ? 'completed' : 'uploading' }
              : f
          )
        )
      }
      
      // Simular URL retornada do servidor
      setFiles(prev => 
        prev.map(f => 
          f.id === file.id 
            ? { 
                ...f, 
                status: 'completed', 
                url: `https://storage.example.com/${file.file.name}` 
              }
            : f
        )
      )
    }
    
    setUploading(false)
    if (onUploadComplete) {
      onUploadComplete(files.filter(f => f.status === 'completed'))
    }
  }

  return (
    <div className="space-y-6">
      {/* Área de Upload */}
      <div
        className={`relative border-2 border-dashed rounded-2xl p-8 transition-all duration-300 ${
          isDragging 
            ? 'border-gold bg-gold/5' 
            : 'border-gold/30 hover:border-gold/60'
        }`}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
      >
        <div className="text-center">
          <div className="flex justify-center mb-4">
            <div className="p-4 rounded-full bg-gold/10 text-gold">
              <FiUpload size={32} />
            </div>
          </div>
          <h3 className="text-white font-semibold text-lg mb-2">
            Arraste suas fotos e vídeos aqui
          </h3>
          <p className="text-gray-400 text-sm mb-4">
            ou clique para selecionar arquivos
          </p>
          <div className="flex justify-center space-x-4 text-xs text-gray-500">
            <span>📸 Fotos: {photoCount}/{maxPhotos}</span>
            <span>🎬 Vídeos: {videoCount}/{maxVideos}</span>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,video/*"
            multiple
            className="hidden"
            onChange={(e) => handleFileSelect(e.target.files)}
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="mt-4 btn-gold text-sm px-6 py-2"
          >
            Selecionar Arquivos
          </button>
        </div>
      </div>

      {/* Lista de Arquivos */}
      {files.length > 0 && (
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <h4 className="text-gold font-semibold">
              Arquivos ({files.filter(f => f.status === 'completed').length}/{files.length})
            </h4>
            <button
              onClick={simulateUpload}
              disabled={uploading || files.every(f => f.status === 'completed')}
              className="btn-gold text-sm px-4 py-1.5 disabled:opacity-50"
            >
              {uploading ? 'Enviando...' : 'Enviar Todos'}
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {files.map((file) => (
              <motion.div
                key={file.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="relative group bg-dark-light rounded-xl overflow-hidden border border-gold/10"
              >
                {/* Preview */}
                <div className="aspect-square relative">
                  {file.type === 'photo' ? (
                    <Image
                      src={file.preview}
                      alt="Preview"
                      fill
                      className="object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-dark-light flex items-center justify-center">
                      <FiVideo size={32} className="text-gold/40" />
                    </div>
                  )}
                  
                  {/* Status Overlay */}
                  {file.status === 'uploading' && (
                    <div className="absolute inset-0 bg-dark/70 flex items-center justify-center">
                      <div className="text-center">
                        <div className="text-gold text-sm">{file.uploadProgress}%</div>
                        <div className="w-20 h-1 bg-dark-light rounded-full overflow-hidden mt-1">
                          <div 
                            className="h-full bg-gold transition-all duration-300"
                            style={{ width: `${file.uploadProgress}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  )}
                  
                  {file.status === 'completed' && (
                    <div className="absolute top-2 right-2">
                      <div className="bg-green-500/20 text-green-400 rounded-full p-1">
                        <FiCheck size={14} />
                      </div>
                    </div>
                  )}

                  {/* Cover Badge */}
                  {file.isCover && (
                    <div className="absolute top-2 left-2">
                      <div className="bg-gold text-dark text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center space-x-1">
                        <FiStar size={10} />
                        <span>CAPA</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="absolute inset-0 bg-dark/60 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center space-x-2">
                  {file.type === 'photo' && file.status === 'completed' && (
                    <button
                      onClick={() => setAsCover(file.id)}
                      className="p-2 rounded-full bg-gold/20 text-gold hover:bg-gold/30 transition-colors"
                      title="Definir como capa"
                    >
                      <FiStar size={16} />
                    </button>
                  )}
                  {file.status === 'pending' && (
                    <button
                      onClick={() => removeFile(file.id)}
                      className="p-2 rounded-full bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors"
                      title="Remover"
                    >
                      <FiTrash2 size={16} />
                    </button>
                  )}
                  {file.status === 'completed' && (
                    <button
                      onClick={() => removeFile(file.id)}
                      className="p-2 rounded-full bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors"
                      title="Remover"
                    >
                      <FiTrash2 size={16} />
                    </button>
                  )}
                </div>

                {/* File Info */}
                <div className="p-2">
                  <p className="text-[10px] text-gray-400 truncate">
                    {file.file.name}
                  </p>
                  <div className="flex justify-between items-center mt-0.5">
                    <span className="text-[10px] text-gray-500">
                      {(file.file.size / 1024).toFixed(0)} KB
                    </span>
                    <span className={`text-[10px] ${
                      file.status === 'completed' ? 'text-green-400' :
                      file.status === 'uploading' ? 'text-yellow-400' :
                      'text-gray-500'
                    }`}>
                      {file.status === 'pending' ? 'Pendente' :
                       file.status === 'uploading' ? 'Enviando...' :
                       file.status === 'completed' ? '✅ Enviado' : 'Erro'}
                    </span>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
