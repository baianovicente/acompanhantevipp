'use client'

import { Swiper, SwiperSlide } from 'swiper/react'
import { Autoplay, Pagination, Navigation } from 'swiper/modules'
import 'swiper/css'
import 'swiper/css/pagination'
import 'swiper/css/navigation'
import { FaWhatsapp, FaChevronLeft, FaChevronRight } from 'react-icons/fa'
import { useState, useEffect, useCallback } from 'react'
import api from '@/lib/api'

interface BannerSlide {
  id: string
  name: string
  title: string
  image: string
  whatsapp: string
  description: string
  active: boolean
  category: string
  banner_visible?: boolean
  price?: number
  rate_min?: number
  rate_max?: number
  city?: string
  state?: string
  age?: number
  isVerified?: boolean
  isHighlight?: boolean
  isCustom?: boolean
}

interface BannerCarouselProps {
  category?: string
}

export function BannerCarousel({ category = 'mulher' }: BannerCarouselProps) {
  const [banners, setBanners] = useState<BannerSlide[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isMobile, setIsMobile] = useState(false)

  const API_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001').replace(/\/api$/, '')
  const categoryKey = category?.toLowerCase().trim() || 'mulher'

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768)
    }
    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  const fixImageUrl = (url: string): string => {
    if (!url) return '/images/avatars/default-avatar.svg'
    if (url.includes('localhost:5001')) {
      url = url.replace(/\$\{process\.env\.NEXT_PUBLIC_API_URL\}/g, API_URL)
    }
    if (url.startsWith('http')) return url
    if (url.startsWith('/')) return `${API_URL}${url}`
    return `${API_URL}/${url}`
  }

  const validCategories = ['mulher', 'homem', 'casal', 'trans']

  const loadBanners = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      
      let allBanners: BannerSlide[] = []
      const categoriesToFetch = categoryKey === 'all' ? validCategories : [categoryKey]

      for (const cat of categoriesToFetch) {
        try {
          const response = await api.get(`/admin/banners/contracted`, { params: { category: cat } })
          
          if (response.data) {
            const data = response.data
            const contractedBanners = data.banners || []
            
            const formattedContracted = contractedBanners.map((b: any) => ({
              id: b.id || `custom-${b.profileId}`,
              name: b.profileName || b.profile_name || b.display_name || b.title || 'Perfil Destaque',
              title: b.title || b.profileName || 'Perfil Destaque',
              image: fixImageUrl(b.banner_image || b.image || b.avatar || '/images/avatars/default-avatar.svg'),
              whatsapp: b.whatsapp || '',
              description: b.description || '',
              active: b.active !== false,
              banner_visible: b.banner_visible !== false && b.visible !== false,
              category: b.category || cat,
              price: b.price || b.rate_min || 0,
              rate_min: b.rate_min || 0,
              rate_max: b.rate_max || 0,
              city: b.city || '',
              state: b.state || '',
              age: b.age || 0,
              isVerified: b.isVerified || b.is_verified || false,
              isHighlight: b.isHighlight || b.is_highlight || false,
              isCustom: true
            }))
            
            allBanners = [...allBanners, ...formattedContracted]
          }
        } catch (e) {
          console.warn(`⚠️ Erro ao buscar banners com usuário para ${cat}:`, e)
        }

        try {
          const response = await api.get(`/banners`, { params: { category: cat } })
          
          if (response.data) {
            const data = response.data
            const promoBanners = data.banners || []
            
            const formattedPromo = promoBanners.map((b: any) => {
              const displayName = b.title || b.profileName || b.name || 'Banner Promocional'
              
              return {
                id: b.id,
                name: displayName,
                title: displayName,
                image: fixImageUrl(b.image_url || b.image || '/images/avatars/default-avatar.svg'),
                whatsapp: '',
                description: '',
                active: b.active !== false,
                banner_visible: b.visible !== false,
                category: b.category || cat,
                price: 0,
                rate_min: 0,
                rate_max: 0,
                city: '',
                state: '',
                age: 0,
                isVerified: false,
                isHighlight: false,
                isCustom: false
              }
            })
            
            allBanners = [...allBanners, ...formattedPromo]
          }
        } catch (e) {
          console.warn(`⚠️ Erro ao buscar banners limpos para ${cat}:`, e)
        }
      }

      const uniqueBanners = allBanners.reduce((acc, current) => {
        const exists = acc.find(item => item.id === current.id)
        if (!exists) acc.push(current)
        return acc
      }, [] as BannerSlide[])

      const filteredBanners = uniqueBanners.filter(b => b.banner_visible !== false && b.active !== false)
      
      setBanners(filteredBanners)
      
    } catch (error) {
      console.error('❌ Erro ao carregar banners:', error)
      setError(error instanceof Error ? error.message : 'Erro ao carregar banners')
      setBanners([])
    } finally {
      setLoading(false)
    }
  }, [API_URL, categoryKey])

  useEffect(() => {
    loadBanners()
  }, [categoryKey, loadBanners])

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        loadBanners()
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [loadBanners])

  const handleWhatsAppClick = (whatsapp: string, e: React.MouseEvent) => {
    e.stopPropagation()
    if (whatsapp) {
      const cleanNumber = whatsapp.replace(/\D/g, '')
      const number = cleanNumber.startsWith('55') ? cleanNumber : `55${cleanNumber}`
      window.open(`https://wa.me/${number}`, '_blank')
    }
  }

  const bannerHeight = isMobile ? 'h-[180px]' : 'h-[360px] md:h-[420px] lg:h-[480px]'

  if (loading) {
    return (
      <div className={`${bannerHeight} rounded-2xl bg-dark-light animate-pulse flex items-center justify-center w-full`}>
        <div className="text-gold/50 text-sm">Carregando banners...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className={`${bannerHeight} rounded-2xl bg-dark-light flex items-center justify-center border border-red-500/20 w-full`}>
        <div className="text-center px-4">
          <div className="text-3xl mb-2">⚠️</div>
          <p className="text-red-400 text-xs md:text-sm">{error}</p>
          <button 
            onClick={loadBanners}
            className="mt-3 text-gold hover:text-gold-light transition-colors text-xs md:text-sm"
          >
            Tentar novamente
          </button>
        </div>
      </div>
    )
  }

  if (banners.length === 0) {
    return (
      <div className={`${bannerHeight} rounded-2xl bg-dark-light flex items-center justify-center border border-gold/10 w-full`}>
        <div className="text-center px-4">
          <div className="text-3xl mb-2">📸</div>
          <p className="text-gray-400 text-xs md:text-sm">Nenhum banner disponível</p>
        </div>
      </div>
    )
  }

  // 🔥 CORREÇÃO: Estilo inline para o Swiper no mobile
  const swiperStyle = {
    width: '100%',
    height: '100%',
    overflow: isMobile ? 'visible' : 'hidden',
    borderRadius: isMobile ? '0' : '1rem'
  }

  const slideStyle = {
    width: '100%',
    height: '100%',
    overflow: isMobile ? 'visible' : 'hidden'
  }

  return (
    <div className={`relative group w-full ${isMobile ? 'overflow-visible' : 'overflow-hidden rounded-2xl shadow-2xl shadow-gold/5'}`}>
      <Swiper
        modules={[Autoplay, Pagination, Navigation]}
        spaceBetween={0}
        slidesPerView={1}
        autoplay={{
          delay: 5000,
          disableOnInteraction: false,
        }}
        pagination={{
          clickable: true,
          dynamicBullets: true,
        }}
        navigation={{
          nextEl: '.swiper-button-next-custom',
          prevEl: '.swiper-button-prev-custom',
        }}
        loop={banners.length > 1}
        className={bannerHeight}
        style={swiperStyle}
      >
        {banners.map((banner) => (
          <SwiperSlide key={banner.id} style={slideStyle}>
            <div className="relative w-full h-full">
              <div className="absolute inset-0 bg-gradient-to-t from-dark/90 via-dark/40 to-transparent z-10" />
              
              <img
                src={banner.image}
                alt={banner.name}
                className="w-full h-full object-cover object-center"
                style={{ 
                  width: '100%', 
                  height: '100%',
                  display: 'block'
                }}
                onError={(e) => {
                  console.error('❌ Erro ao carregar imagem:', banner.image)
                  e.currentTarget.src = '/images/avatars/default-avatar.svg'
                }}
              />
              
              <div className="absolute bottom-0 left-0 right-0 z-20 p-3 sm:p-4 md:p-8 lg:p-12">
                <div className="max-w-3xl">
                  
                  {banner.isCustom ? (
                    <>
                      <div className="flex flex-wrap items-center gap-1 md:gap-3 mb-1 md:mb-3">
                        <span className="text-[8px] sm:text-[10px] md:text-sm font-semibold text-gold bg-gold/20 px-1.5 sm:px-2 md:px-4 py-0.5 rounded-full">
                          {banner.category === 'mulher' ? '♀️ Mulher' :
                           banner.category === 'homem' ? '♂️ Homem' :
                           banner.category === 'casal' ? '💑 Casal' :
                           banner.category === 'trans' ? '⚧ Trans' : '⭐ Destaque'}
                        </span>
                        {banner.isHighlight && (
                          <span className="text-[8px] sm:text-[10px] md:text-sm font-semibold text-gold bg-gold/20 px-1.5 sm:px-2 md:px-4 py-0.5 rounded-full border border-gold/30">
                            ⭐ Destaque
                          </span>
                        )}
                        {banner.isVerified && (
                          <span className="text-[8px] sm:text-[10px] md:text-sm font-semibold text-blue-400 bg-blue-500/20 px-1.5 sm:px-2 md:px-4 py-0.5 rounded-full border border-blue-500/30">
                            ✅ Verificado
                          </span>
                        )}
                      </div>

                      <h2 className="text-sm sm:text-base md:text-4xl lg:text-5xl font-display font-bold text-white mb-0.5 md:mb-3 leading-tight line-clamp-2">
                        {banner.name}
                      </h2>
                      
                      {(banner.price > 0 || banner.rate_min > 0) && (
                        <div className="mb-1 md:mb-4">
                          <span className="inline-flex items-center gap-1 md:gap-3 bg-gold/20 backdrop-blur-sm px-2 sm:px-3 md:px-5 py-0.5 sm:py-1 md:py-2 rounded-full border border-gold/30">
                            <span className="text-xs sm:text-sm md:text-3xl lg:text-4xl font-bold text-gold">
                              {banner.rate_min > 0 && banner.rate_max > 0 
                                ? `R$ ${banner.rate_min} - R$ ${banner.rate_max}`
                                : banner.price > 0 
                                  ? `R$ ${banner.price}`
                                  : ''
                              }
                            </span>
                          </span>
                        </div>
                      )}
                      
                      {banner.description && (
                        <p className="text-gray-200 text-[10px] sm:text-xs md:text-base lg:text-lg mb-1 md:mb-4 max-w-2xl line-clamp-2 md:line-clamp-3">
                          {banner.description}
                          {(banner.city || banner.state) && (
                            <span className="block text-gray-300 text-[8px] sm:text-[10px] md:text-sm mt-0.5">
                              📍 {banner.city || ''}{banner.city && banner.state ? ', ' : ''}{banner.state || ''}
                              {banner.age > 0 && ` • ${banner.age} anos`}
                            </span>
                          )}
                        </p>
                      )}
                      
                      <button
                        onClick={(e) => handleWhatsAppClick(banner.whatsapp, e)}
                        className="flex items-center space-x-1 sm:space-x-2 md:space-x-3 bg-green-500 hover:bg-green-600 text-white px-2 sm:px-3 md:px-6 py-1 sm:py-1.5 md:py-3 rounded-full transition-all duration-300 transform hover:scale-105 shadow-lg shadow-green-500/20 text-[10px] sm:text-sm md:text-base lg:text-lg"
                      >
                        <FaWhatsapp size={isMobile ? 12 : 22} />
                        <span>WhatsApp</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-center gap-1 md:gap-3 mb-1 md:mb-3">
                        <span className="text-[8px] sm:text-[10px] md:text-sm font-semibold text-gold bg-gold/20 px-1.5 sm:px-2 md:px-4 py-0.5 rounded-full">
                          📢 Promoção
                        </span>
                      </div>
                      <h2 className="text-sm sm:text-base md:text-4xl lg:text-5xl font-display font-bold text-white mb-0.5 md:mb-3 leading-tight line-clamp-2">
                        {banner.title || banner.name || 'Promoção Especial'}
                      </h2>
                      <p className="text-gray-300 text-[10px] sm:text-xs md:text-base lg:text-lg line-clamp-2">
                        Aproveite esta oferta especial!
                      </p>
                    </>
                  )}
                </div>
              </div>
            </div>
          </SwiperSlide>
        ))}
      </Swiper>

      {banners.length > 1 && !isMobile && (
        <>
          <button className="swiper-button-prev-custom absolute left-3 md:left-6 top-1/2 -translate-y-1/2 z-30 w-10 h-10 md:w-14 md:h-14 rounded-full bg-dark/60 backdrop-blur-sm hover:bg-gold/30 text-white flex items-center justify-center transition-all duration-300 opacity-0 group-hover:opacity-100">
            <FaChevronLeft size={20} />
          </button>
          <button className="swiper-button-next-custom absolute right-3 md:right-6 top-1/2 -translate-y-1/2 z-30 w-10 h-10 md:w-14 md:h-14 rounded-full bg-dark/60 backdrop-blur-sm hover:bg-gold/30 text-white flex items-center justify-center transition-all duration-300 opacity-0 group-hover:opacity-100">
            <FaChevronRight size={20} />
          </button>
        </>
      )}
    </div>
  )
}