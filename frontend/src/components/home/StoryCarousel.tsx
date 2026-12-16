'use client'

import { useState, useEffect, useCallback } from 'react'
import StoryViewer from './StoryViewer'
import { API_BASE_URL } from '@/lib/config'

const CONFIG = {
  maxPhotos: {
    free: 20,
    essencial: 20,
    vip: 20,
    premium: 20
  },
  highlightedPlans: ['essencial', 'vip', 'premium'],
  whatsappPlans: ['essencial', 'vip', 'premium'],
  verifiedPlans: ['essencial', 'vip', 'premium'],
  bannerPlans: ['premium']
}

const DEFAULT_AVATAR = '/images/avatars/default-avatar.svg'

interface StoryCarouselProps {
  category?: string;
}

export function StoryCarousel({ category = 'all' }: StoryCarouselProps) {
  const [items, setItems] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [viewerOpen, setViewerOpen] = useState(false)
  const [viewerStories, setViewerStories] = useState<any[]>([])
  const [viewerIndex, setViewerIndex] = useState(0)

  // ✅ USAR CONFIGURAÇÃO CENTRALIZADA
  const API_URL = API_BASE_URL

  const getAvatarUrl = (avatar: string | null | undefined) => {
    if (!avatar) return DEFAULT_AVATAR
    
    if (avatar.startsWith('http://') || avatar.startsWith('https://')) {
      if (avatar.includes('default-avatar')) {
        return DEFAULT_AVATAR
      }
      return avatar
    }
    
    const baseUrl = API_URL.replace(/\/api$/, '')
    
    if (avatar.startsWith('/uploads')) {
      return `${baseUrl}${avatar}`
    }
    
    if (avatar.startsWith('/')) {
      return `${baseUrl}${avatar}`
    }
    
    if (avatar.includes('.') && !avatar.includes(' ')) {
      return `${baseUrl}/uploads/avatars/${avatar}`
    }
    
    return DEFAULT_AVATAR
  }

  const getProfileAvatar = (profile: any) => {
    const avatarSources = [
      profile?.cover_photo,
      profile?.avatar,
      profile?.profile_avatar,
      profile?.photo,
      profile?.profile_image,
      profile?.image,
      profile?.foto,
      profile?.profile?.avatar,
      profile?.profile?.cover_photo
    ]
    
    for (const source of avatarSources) {
      if (source && source !== '' && source !== 'null' && source !== 'undefined') {
        const sourceStr = String(source)
        if (!sourceStr.includes('default-avatar')) {
          return getAvatarUrl(sourceStr)
        }
      }
    }
    
    return DEFAULT_AVATAR
  }

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true)

        // ✅ CORRIGIDO: API_URL já tem /api, então não duplicar
        const [storiesRes, profilesRes] = await Promise.all([
          fetch(`${API_URL}/stories/feed`),
          fetch(`${API_URL}/profiles?limit=100`)
        ])

        const storiesData = await storiesRes.json()
        const profilesData = await profilesRes.json()

        const profilesMap = new Map()
        const profiles = profilesData.profiles || profilesData.data || []
        
        profiles.forEach((p: any) => {
          const avatarUrl = getProfileAvatar(p)
          profilesMap.set(p.id, {
            id: p.id,
            display_name: p.display_name || p.name || 'Usuário',
            avatar: avatarUrl,
            plan: p.plan || 'free',
            category: p.category || 'mulher'
          })
        })

        const storyItems: any[] = []
        const profilesWithStories = new Set()

        if (storiesData.success && storiesData.data) {
          const userStoriesMap = new Map()
          
          storiesData.data.forEach((story: any) => {
            const profileId = story.profile_id || story.user_id
            
            let profileCategory = 'mulher'
            if (profilesMap.has(profileId)) {
              const p = profilesMap.get(profileId)
              profileCategory = p.category || 'mulher'
            }
            
            if (category !== 'all' && profileCategory !== category) {
              return
            }
            
            if (!userStoriesMap.has(profileId)) {
              let avatarUrl = DEFAULT_AVATAR
              let displayName = story.display_name || story.profile_name || 'Usuário'
              
              if (profilesMap.has(profileId)) {
                const p = profilesMap.get(profileId)
                avatarUrl = p.avatar || DEFAULT_AVATAR
                displayName = p.display_name || displayName
              }
              
              userStoriesMap.set(profileId, {
                id: profileId,
                display_name: displayName,
                avatar: avatarUrl,
                hasStories: true,
                stories: [],
                type: 'story',
                plan: story.plan || 'free',
                category: profileCategory
              })
              profilesWithStories.add(profileId)
            }
            
            const userData = userStoriesMap.get(profileId)
            userData.stories.push({
              ...story,
              profile_name: userData.display_name,
              profile_avatar: userData.avatar,
              avatar: userData.avatar
            })
          })

          userStoriesMap.forEach((user) => {
            storyItems.push({
              ...user,
              stories: user.stories
            })
          })
        }

        const paidPlans = CONFIG.highlightedPlans
        const profileItems = profiles
          .filter((p: any) => {
            const plan = p.plan?.toLowerCase() || 'free'
            const hasStory = profilesWithStories.has(p.id)
            const profileCategory = p.category || 'mulher'
            
            if (category !== 'all' && profileCategory !== category) {
              return false
            }
            
            return paidPlans.includes(plan) && !hasStory
          })
          .map((p: any) => {
            const avatarUrl = profilesMap.get(p.id)?.avatar || DEFAULT_AVATAR
            
            return {
              id: p.id,
              display_name: p.display_name || p.name || 'Usuário',
              avatar: avatarUrl,
              hasStories: false,
              stories: [],
              type: 'profile',
              plan: p.plan || 'free',
              isHighlight: true,
              category: p.category || 'mulher'
            }
          })

        const allItems = [...storyItems, ...profileItems]
        setItems(allItems)

      } catch (error) {
        console.error('❌ [StoryCarousel] Erro:', error)
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [category])

  const openItem = useCallback((item: any) => {
    if (item.hasStories && item.stories && item.stories.length > 0) {
      setViewerStories(item.stories)
      setViewerIndex(0)
      setViewerOpen(true)
    } else {
      window.location.href = `/profile/${item.id}`
    }
  }, [])

  const closeViewer = useCallback(() => {
    setViewerOpen(false)
    setViewerStories([])
    setViewerIndex(0)
  }, [])

  if (loading) {
    return (
      <div className="py-4 px-4 bg-dark/50 rounded-2xl">
        <h2 className="text-lg font-bold text-white mb-2">📸 Stories & Destaques</h2>
        <div className="flex gap-4 overflow-x-auto pb-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="flex flex-col items-center flex-shrink-0">
              <div className="w-16 h-16 rounded-full bg-gray-700 animate-pulse" />
              <div className="w-12 h-3 bg-gray-700 rounded mt-1 animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="py-4 px-4 bg-dark/50 rounded-2xl">
        <h2 className="text-lg font-bold text-white mb-2">📸 Stories & Destaques</h2>
        <div className="text-center py-4 text-gray-400 text-sm">
          {category !== 'all' 
            ? `Nenhum story ou perfil em destaque para esta categoria`
            : 'Nenhum story ou perfil em destaque disponível'}
        </div>
      </div>
    )
  }

  return (
    <>
      <div className="py-4 px-4 bg-dark/50 rounded-2xl">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-white">
            📸 Stories & Destaques
            {category !== 'all' && (
              <span className="text-sm font-normal text-gold/60 ml-2">
                • {category === 'mulher' ? '♀️ Mulheres' : 
                   category === 'homem' ? '♂️ Homens' :
                   category === 'casal' ? '💑 Casais' :
                   category === 'trans' ? '⚧ Trans' : category}
              </span>
            )}
          </h2>
          <span className="text-xs text-gray-400">{items.length} itens</span>
        </div>
        
        <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide">
          {items.map((item) => {
            const avatarUrl = item.avatar || DEFAULT_AVATAR
            
            return (
              <button
                key={`${item.type}-${item.id}`}
                onClick={() => openItem(item)}
                className="flex flex-col items-center flex-shrink-0 hover:scale-105 transition-transform duration-200 group"
              >
                <div className="relative">
                  {item.hasStories ? (
                    <div className="p-[3px] rounded-full bg-gradient-to-r from-pink-500 via-purple-500 to-blue-500 group-hover:shadow-lg group-hover:shadow-purple-500/25 transition-shadow">
                      <div className="relative w-16 h-16 rounded-full overflow-hidden bg-gray-800">
                        <img
                          src={avatarUrl}
                          alt={item.display_name}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.currentTarget.src = DEFAULT_AVATAR
                          }}
                        />
                        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-1">
                          <div className="flex items-center justify-center gap-1">
                            <div className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse" />
                            <span className="text-[8px] text-white font-bold">
                              {item.stories?.length || 0}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="relative w-16 h-16 rounded-full overflow-hidden bg-gray-800">
                      <img
                        src={avatarUrl}
                        alt={item.display_name}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.currentTarget.src = DEFAULT_AVATAR
                        }}
                      />
                    </div>
                  )}
                </div>
                
                <span className="text-xs text-gray-300 mt-1 truncate max-w-[60px] text-center">
                  {item.display_name?.split(' ')[0] || 'Usuário'}
                </span>
                
                {item.hasStories ? (
                  <span className="text-[8px] text-purple-400">📸 Story</span>
                ) : (
                  <span className="text-[8px] text-gold/60">✨ Destaque</span>
                )}
              </button>
            )
          })}
        </div>

        <style jsx>{`
          .scrollbar-hide::-webkit-scrollbar {
            display: none;
          }
          .scrollbar-hide {
            -ms-overflow-style: none;
            scrollbar-width: none;
          }
        `}</style>
      </div>

      {viewerOpen && (
        <StoryViewer
          stories={viewerStories}
          initialIndex={viewerIndex}
          onClose={closeViewer}
        />
      )}
    </>
  )
}