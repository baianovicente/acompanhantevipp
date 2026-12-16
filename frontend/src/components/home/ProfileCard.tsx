'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { FaWhatsapp } from 'react-icons/fa'
import { FiMapPin, FiShield, FiCircle, FiUser, FiStar, FiMessageCircle } from 'react-icons/fi'
import { FavoriteButton } from './FavoriteButton'
import { useState, useEffect } from 'react'
import { fixUrl } from '@/lib/imageUtils'

interface ProfileCardProps {
  profile: {
    id: string
    name: string
    display_name?: string
    age: number
    city: string
    state: string
    rate: number
    isVerified: boolean
    isAvailable: boolean
    isHighlight: boolean
    avatar: string
    whatsapp: string
    coverPhoto?: string
    photos?: string[]
    favorites_count?: number
    user_id?: string
    profile_id?: string
    isFavorite?: boolean
  }
  onRemoveFavorite?: (profileId: string) => void
  isOnFavoritesPage?: boolean
}

const DEFAULT_AVATAR = '/images/avatars/default-avatar.svg'

export function ProfileCard({ profile, onRemoveFavorite, isOnFavoritesPage = false }: ProfileCardProps) {
  const router = useRouter()
  const [imageUrl, setImageUrl] = useState<string>(DEFAULT_AVATAR)
  const [imageError, setImageError] = useState(false)
  const [isFavorite, setIsFavorite] = useState(profile.isFavorite || false)

  const profileId = profile.profile_id || profile.id

  const getValidImageUrl = () => {
    if (imageError) {
      return DEFAULT_AVATAR
    }

    let rawUrl = profile.coverPhoto || 
                 (profile.photos && profile.photos.length > 0 ? profile.photos[0] : null) ||
                 profile.avatar ||
                 null

    if (!rawUrl) {
      return DEFAULT_AVATAR
    }

    return fixUrl(rawUrl)
  }

  useEffect(() => {
    if (!imageError) {
      const newUrl = getValidImageUrl()
      setImageUrl(newUrl)
    }
  }, [profile.id, profile.coverPhoto, profile.photos, profile.avatar, imageError])

  useEffect(() => {
    const handleProfileUpdate = (event: CustomEvent) => {
      const detail = event.detail
      if (detail?.profileId === profile.id || detail?.profileId === undefined) {
        setImageError(false)
        setImageUrl(getValidImageUrl())
      }
    }

    window.addEventListener('profileUpdated', handleProfileUpdate as EventListener)
    return () => {
      window.removeEventListener('profileUpdated', handleProfileUpdate as EventListener)
    }
  }, [profile.id])

  const handleWhatsAppClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    e.preventDefault()
    if (profile.whatsapp) {
      window.open(`https://wa.me/55${profile.whatsapp.replace(/\D/g, '')}`, '_blank')
    }
  }

  const handleChatClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    e.preventDefault()
    const userId = profile.user_id || profile.id
    router.push(`/dashboard/chat?user=${userId}`)
  }

  const handleImageError = () => {
    setImageError(true)
    setImageUrl(DEFAULT_AVATAR)
  }

  const handleRemoveClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    e.preventDefault()
    if (onRemoveFavorite) {
      onRemoveFavorite(profileId)
    }
  }

  const displayName = profile.display_name || profile.name || 'Acompanhante'

  return (
    <Link href={`/profile/${profile.id}`} className="block group">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        whileHover={{ y: -8 }}
        className="group relative bg-dark-light rounded-xl overflow-hidden border border-gold/10 hover:border-gold/30 transition-all duration-300"
      >
        <div className="relative aspect-[3/4] overflow-hidden">
          <div className="w-full h-full">
            {imageUrl && (imageUrl.startsWith('http') || imageUrl.startsWith('/')) ? (
              <img
                key={`${profile.id}-${imageUrl}`}
                src={imageUrl}
                alt={displayName}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                onError={handleImageError}
                loading="lazy"
              />
            ) : (
              <div className="w-full h-full bg-dark-light flex items-center justify-center">
                <FiUser size={64} className="text-gold/20" />
              </div>
            )}
          </div>
          
          {/* 🔥 BOTÃO DE FAVORITO - ÚNICO */}
          <div className="absolute top-3 right-3 z-20">
            {isOnFavoritesPage ? (
              // 🔥 Na página de favoritos, o botão remove o favorito
              <button
                onClick={handleRemoveClick}
                className="w-8 h-8 rounded-full bg-red-500 text-white hover:bg-red-600 flex items-center justify-center transition-all duration-200 shadow-lg shadow-red-500/30"
                aria-label="Remover dos favoritos"
              >
                <svg
                  className="fill-current"
                  width={16}
                  height={16}
                  viewBox="0 0 24 24"
                >
                  <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
                </svg>
              </button>
            ) : (
              // 🔥 Na página inicial, o botão adiciona/remove favorito
              <FavoriteButton 
                profileId={profileId} 
                size="sm"
                showCount={false}
              />
            )}
          </div>

          <div className="absolute top-3 left-3 flex flex-col space-y-1 pointer-events-none">
            {profile.isHighlight && (
              <div className="flex items-center space-x-1 bg-gold/90 backdrop-blur-sm px-1.5 py-0.5 rounded-full">
                <FiStar className="text-dark text-[10px]" />
                <span className="text-[8px] text-dark font-bold">VIP</span>
              </div>
            )}
            {profile.isVerified && (
              <div className="flex items-center space-x-1 bg-blue-500/90 backdrop-blur-sm px-1.5 py-0.5 rounded-full">
                <FiShield className="text-white text-[10px]" />
                <span className="text-[8px] text-white font-semibold">✓</span>
              </div>
            )}
            <div className={`flex items-center space-x-1 backdrop-blur-sm px-1.5 py-0.5 rounded-full border ${
              profile.isAvailable 
                ? 'bg-green-500/30 border-green-500/40' 
                : 'bg-red-500/30 border-red-500/40'
            }`}>
              <FiCircle className={`text-[6px] fill-current ${
                profile.isAvailable ? 'text-green-400' : 'text-red-400'
              }`} />
              <span className={`text-[8px] font-semibold ${
                profile.isAvailable ? 'text-green-400' : 'text-red-400'
              }`}>
                {profile.isAvailable ? 'Online' : 'Offline'}
              </span>
            </div>
          </div>

          <div className="absolute bottom-2 right-2 px-2 py-1 bg-black/60 backdrop-blur-sm rounded-lg">
            <span className="text-gold text-xs font-bold">R$ {profile.rate}</span>
            <span className="text-white/50 text-[8px] ml-0.5">/h</span>
          </div>

          <div className="absolute bottom-2 left-2 flex gap-1.5 z-10">
            {profile.whatsapp && (
              <button
                onClick={handleWhatsAppClick}
                className="p-1.5 bg-green-500 hover:bg-green-600 rounded-full transition-all duration-300 hover:scale-110 shadow-lg"
                title="WhatsApp"
              >
                <FaWhatsapp size={14} className="text-white" />
              </button>
            )}
            <button
              onClick={handleChatClick}
              className="p-1.5 bg-gold hover:bg-yellow-400 rounded-full transition-all duration-300 hover:scale-110 shadow-lg"
              title="Chat"
            >
              <FiMessageCircle size={14} className="text-dark" />
            </button>
          </div>

          <div className="absolute inset-0 bg-gradient-to-t from-dark via-dark/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end justify-center pb-4">
            {profile.whatsapp && (
              <button
                onClick={handleWhatsAppClick}
                className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-full flex items-center space-x-2 transform transition-all duration-300 hover:scale-105 z-10 text-xs"
              >
                <FaWhatsapp size={14} />
                <span className="font-semibold">WhatsApp</span>
              </button>
            )}
          </div>
        </div>

        <div className="p-3 space-y-1">
          <div className="flex justify-between items-start">
            <div className="min-w-0 flex-1">
              <h3 className="text-white text-sm font-semibold truncate group-hover:text-gold transition-colors">
                {displayName}
              </h3>
              <div className="flex items-center text-xs text-gray-400 gap-1">
                <span>{profile.age} anos</span>
                <span className="text-gray-600">·</span>
                <FiMapPin size={11} className="text-gold/50 flex-shrink-0" />
                <span className="truncate">{profile.city}</span>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </Link>
  )
}

export default ProfileCard