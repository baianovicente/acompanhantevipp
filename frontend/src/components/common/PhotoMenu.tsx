'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { FiCamera, FiPlus, FiStar, FiX, FiRefreshCw } from 'react-icons/fi'

interface PhotoMenuProps {
  profileId: string
}

export function PhotoMenu({ profileId }: PhotoMenuProps) {
  const [photos, setPhotos] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [isOpen, setIsOpen] = useState(false)
  const [coverPhoto, setCoverPhoto] = useState<string | null>(null)

  const API_URL = '${process.env.NEXT_PUBLIC_API_URL}'

  useEffect(() => {
    if (profileId) {
      fetchPhotos()
    } else {
    }
  }, [profileId])

  const fetchPhotos = async () => {
    try {
      setLoading(true)
      const token = localStorage.getItem('token')
      
      if (!token) {
        setLoading(false)
        return
      }

      const response = await fetch(`${API_URL}/media/profile/${profileId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })


      if (response.ok) {
        const data = await response.json()
        setPhotos(data.photos || [])
        setCoverPhoto(data.cover_photo || null)
      } else {
        console.error('❌ PhotoMenu: Erro ao buscar fotos:', response.status)
        setPhotos([])
      }
    } catch (error) {
      console.error('❌ PhotoMenu: Erro:', error)
      setPhotos([])
    } finally {
      setLoading(false)
    }
  }

  if (!profileId) {
    return null
  }

  return (
    <div className="relative">
      <button
        onClick={() => {
          setIsOpen(!isOpen)
        }}
        className="flex items-center space-x-2 text-gray-400 hover:text-gold transition-colors px-2 py-1 rounded-lg hover:bg-gold/10"
      >
        <FiCamera size={18} />
        <span className="text-sm">Fotos</span>
        {photos.length > 0 && (
          <span className="text-xs bg-gold/20 text-gold px-1.5 py-0.5 rounded-full">
            {photos.length}
          </span>
        )}
        <button
          onClick={(e) => {
            e.stopPropagation()
            fetchPhotos()
          }}
          className="text-gray-500 hover:text-gold transition-colors"
          title="Recarregar fotos"
        >
          <FiRefreshCw size={12} />
        </button>
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-72 bg-dark-light rounded-xl border border-gold/20 shadow-2xl z-50 overflow-hidden">
          <div className="p-3 border-b border-gold/10 flex justify-between items-center">
            <span className="text-sm text-gold font-medium">
              📸 Minhas Fotos
            </span>
            <button
              onClick={() => {
                setIsOpen(false)
              }}
              className="text-gray-400 hover:text-white transition-colors"
            >
              <FiX size={18} />
            </button>
          </div>

          <div className="p-3 max-h-80 overflow-y-auto">
            {loading ? (
              <div className="text-center py-6">
                <div className="w-8 h-8 border-2 border-gold border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                <p className="text-gray-400 text-sm">Carregando fotos...</p>
              </div>
            ) : photos.length === 0 ? (
              <div className="text-center py-8">
                <div className="text-5xl mb-3">📷</div>
                <p className="text-gray-400 text-sm mb-3">Nenhuma foto ainda</p>
                <Link
                  href="/dashboard/photos"
                  onClick={() => {
                    setIsOpen(false)
                  }}
                  className="inline-block text-gold text-sm hover:underline"
                >
                  Adicionar fotos
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {photos.slice(0, 9).map((url, index) => {
                  const imageUrl = url.startsWith('http') ? url : `${API_URL}${url}`
                  const isCover = url === coverPhoto
                  
                  
                  return (
                    <div key={index} className="relative aspect-square rounded-lg overflow-hidden bg-dark border border-gold/10">
                      <Image
                        src={imageUrl}
                        alt={`Foto ${index + 1}`}
                        fill
                        className="object-cover"
                        onError={(e) => {
                          console.warn(`📸 PhotoMenu: Erro ao carregar imagem ${index}:`, imageUrl)
                          // @ts-ignore
                          e.currentTarget.src = '/images/avatars/default-avatar.svg'
                        }}
                      />
                      {isCover && (
                        <div className="absolute top-0 right-0 bg-gold text-dark text-[8px] px-1.5 py-0.5 rounded-bl-lg font-bold flex items-center">
                          <FiStar size={8} className="fill-current mr-0.5" />
                          CAPA
                        </div>
                      )}
                    </div>
                  )
                })}
                {photos.length > 9 && (
                  <Link
                    href="/dashboard/photos"
                    onClick={() => {
                      setIsOpen(false)
                    }}
                    className="aspect-square rounded-lg bg-gold/10 border border-gold/20 flex items-center justify-center text-gold text-sm hover:bg-gold/20 transition-colors"
                  >
                    +{photos.length - 9}
                  </Link>
                )}
              </div>
            )}
          </div>

          <div className="p-2 border-t border-gold/10">
            <Link
              href="/dashboard/photos"
              onClick={() => {
                setIsOpen(false)
              }}
              className="w-full flex items-center justify-center space-x-2 text-xs text-gold hover:text-gold/80 transition-colors py-1.5 rounded-lg hover:bg-gold/5"
            >
              <FiPlus size={14} />
              <span>Gerenciar fotos</span>
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}