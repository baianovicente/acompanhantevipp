'use client'

import { usePathname, useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { 
  FaVenus, 
  FaMars, 
  FaHeart, 
  FaUsers, 
  FaTransgender,
  FaRegHeart
} from 'react-icons/fa'

const categories = [
  { 
    id: 'mulheres', 
    label: 'Mulheres', 
    icon: FaVenus,
    href: '/',
    color: '#fbbf24',
    gradient: 'from-pink-500 to-rose-400'
  },
  { 
    id: 'homens', 
    label: 'Homens', 
    icon: FaMars,
    href: '/homens',
    color: '#fbbf24',
    gradient: 'from-blue-500 to-cyan-400'
  },
  { 
    id: 'favoritos', 
    label: 'Favoritos', 
    icon: FaHeart,
    href: '/favorites',
    color: '#ef4444',
    gradient: 'from-red-500 to-rose-400',
    isRed: true
  },
  { 
    id: 'casais', 
    label: 'Casais', 
    icon: FaUsers,
    href: '/casais',
    color: '#fbbf24',
    gradient: 'from-purple-500 to-violet-400'
  },
  { 
    id: 'trans', 
    label: 'Trans', 
    icon: FaTransgender,
    href: '/trans',
    color: '#fbbf24',
    gradient: 'from-blue-400 to-green-400'
  }
]

export function BottomNav() {
  const pathname = usePathname()
  const router = useRouter()
  const [activeCategory, setActiveCategory] = useState('mulheres')
  const [hoveredId, setHoveredId] = useState<string | null>(null)

  useEffect(() => {
    if (pathname === '/' || pathname === '/mulheres') setActiveCategory('mulheres')
    else if (pathname === '/homens') setActiveCategory('homens')
    else if (pathname === '/favorites') setActiveCategory('favoritos')
    else if (pathname === '/casais') setActiveCategory('casais')
    else if (pathname === '/trans') setActiveCategory('trans')
    else setActiveCategory('mulheres')
  }, [pathname])

  const handleCategoryClick = (categoryId: string, href: string) => {
    setActiveCategory(categoryId)
    router.push(href)
  }

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40">
      {/* Fundo com gradiente e efeito de vidro */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/98 via-black/95 to-black/90 backdrop-blur-xl border-t border-yellow-500/20" />
      
      {/* Linha de brilho dourada no topo */}
      <div className="absolute top-0 left-1/4 right-1/4 h-[1px] bg-gradient-to-r from-transparent via-yellow-500/50 to-transparent" />

      <div className="relative flex items-center justify-around h-[76px] px-1">
        {categories.map((cat) => {
          const isActive = activeCategory === cat.id
          const isHovered = hoveredId === cat.id
          const isRed = cat.isRed
          const Icon = cat.icon
          const iconSize = isActive ? 22 : 18

          return (
            <motion.button
              key={cat.id}
              onClick={() => handleCategoryClick(cat.id, cat.href)}
              onHoverStart={() => setHoveredId(cat.id)}
              onHoverEnd={() => setHoveredId(null)}
              className="relative flex flex-col items-center justify-center flex-1 py-1"
              whileTap={{ scale: 0.9 }}
            >
              {/* Background do item ativo */}
              {isActive && (
                <motion.div
                  layoutId="activeBg"
                  className="absolute inset-0 rounded-xl"
                  style={{
                    background: isRed 
                      ? 'linear-gradient(135deg, rgba(239, 68, 68, 0.15), rgba(239, 68, 68, 0.05))'
                      : 'linear-gradient(135deg, rgba(251, 191, 36, 0.15), rgba(251, 191, 36, 0.05))',
                    border: isRed 
                      ? '1px solid rgba(239, 68, 68, 0.2)'
                      : '1px solid rgba(251, 191, 36, 0.2)'
                  }}
                  transition={{ type: 'spring', bounce: 0.2, duration: 0.4 }}
                />
              )}

              {/* Efeito de hover */}
              {isHovered && !isActive && (
                <motion.div
                  className="absolute inset-0 rounded-xl bg-yellow-500/5"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.2 }}
                />
              )}

              {/* Ícone */}
              <div className="relative z-10">
                <motion.div
                  animate={{
                    scale: isActive ? 1.1 : 1,
                    y: isActive ? -2 : 0
                  }}
                  transition={{ type: 'spring', stiffness: 400, damping: 17 }}
                >
                  {isRed ? (
                    isActive ? (
                      <FaHeart 
                        size={iconSize}
                        className="text-red-500 transition-all duration-300"
                        style={{
                          filter: 'drop-shadow(0 0 12px rgba(239, 68, 68, 0.5))'
                        }}
                      />
                    ) : (
                      <FaRegHeart 
                        size={iconSize}
                        className={`transition-all duration-300 ${
                          isHovered ? 'text-red-400' : 'text-gray-500'
                        }`}
                      />
                    )
                  ) : (
                    <Icon 
                      size={iconSize}
                      className={`transition-all duration-300 ${
                        isActive 
                          ? 'text-yellow-400' 
                          : isHovered 
                            ? 'text-yellow-400/70' 
                            : 'text-gray-500'
                      }`}
                      style={{
                        filter: isActive ? 'drop-shadow(0 0 12px rgba(251, 191, 36, 0.4))' : 'none'
                      }}
                    />
                  )}
                </motion.div>

                {/* PONTO VERMELHO REMOVIDO */}
              </div>

              {/* Label */}
              <motion.span
                className={`relative z-10 text-[10px] font-medium mt-1.5 transition-all duration-300 tracking-wide ${
                  isRed 
                    ? isActive ? 'text-red-400' : 'text-gray-500'
                    : isActive ? 'text-yellow-400' : 'text-gray-500'
                }`}
                animate={{
                  scale: isActive ? 1 : 0.9,
                  opacity: isActive ? 1 : 0.7
                }}
                transition={{ type: 'spring', stiffness: 300, damping: 15 }}
              >
                {cat.label}
              </motion.span>

              {/* Indicador de item ativo */}
              {isActive && (
                <motion.div
                  layoutId="activeDot"
                  className={`absolute -top-0.5 w-5 h-0.5 rounded-full ${
                    isRed ? 'bg-red-500' : 'bg-yellow-400'
                  }`}
                  style={{
                    boxShadow: isRed 
                      ? '0 0 12px rgba(239, 68, 68, 0.6)'
                      : '0 0 12px rgba(251, 191, 36, 0.6)'
                  }}
                  transition={{ type: 'spring', bounce: 0.2, duration: 0.4 }}
                />
              )}
            </motion.button>
          )
        })}
      </div>
    </nav>
  )
}