'use client';

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  FiX, FiLogIn, FiUserPlus, FiUser, 
  FiLogOut, FiHome, FiSettings,
  FiStar, FiImage, FiShield, FiBriefcase,
  FiHeart, FiTrendingUp, FiEdit2, FiChevronRight,
  FiMenu, FiChevronDown, FiShare2, FiHelpCircle,
  FiCalendar, FiClock, FiDollarSign
} from 'react-icons/fi'
import { adminAuth, userAuth } from '@/lib/auth'
import { NotificationBell } from '@/components/notifications/NotificationBell'
import { FacebookMessageIcon } from './FacebookMessageIcon'
import { useChat } from '@/contexts/ChatContext'

const categories = [
  { id: 'mulheres', label: 'Mulheres', icon: '♀️', href: '/' },
  { id: 'homens', label: 'Homens', icon: '♂️', href: '/homens' },
  { id: 'casais', label: 'Casais', icon: '💑', href: '/casais' },
  { id: 'trans', label: 'Trans', icon: '⚧', href: '/trans' }
]

export default function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [user, setUser] = useState<any>(null)
  const [userType, setUserType] = useState<string | null>(null)
  const [profileId, setProfileId] = useState<string | null>(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [avatarUrl, setAvatarUrl] = useState<string>('')
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [isClient, setIsClient] = useState(false)
  const pathname = usePathname()
  const router = useRouter()
  const { openSupportChat } = useChat()
  
  const isAdminPage = pathname?.includes('/admin')

  useEffect(() => {
    setIsClient(true)
    checkAuth()
    loadUserAvatar()
  }, [pathname])

  const loadUserAvatar = () => {
    try {
      const userData = localStorage.getItem('user')
      if (userData) {
        const parsedUser = JSON.parse(userData)
        let avatar = parsedUser?.profile?.avatar || 
                     parsedUser?.avatar || 
                     parsedUser?.profile?.cover_photo ||
                     parsedUser?.cover_photo
        
        if (!avatar && parsedUser?.profile?.photos && parsedUser.profile.photos.length > 0) {
          avatar = parsedUser.profile.photos[0]
        }
        
        if (avatar) {
          setAvatarUrl(avatar)
        }
      }
    } catch (error) {
      console.error('Erro ao carregar avatar:', error)
    }
  }

  const checkAuth = () => {
    const adminToken = localStorage.getItem('adminToken')
    const adminUser = localStorage.getItem('adminUser')
    const userToken = userAuth.getToken() || localStorage.getItem('userToken')
    const userData = localStorage.getItem('user')
    
    if (adminToken && adminUser && pathname?.includes('/admin')) {
      try {
        const parsed = JSON.parse(adminUser)
        setIsLoggedIn(true)
        setUser(parsed)
        setUserType('admin')
        setIsAdmin(true)
        const adminAvatar = parsed?.profile?.avatar || parsed?.avatar
        if (adminAvatar) setAvatarUrl(adminAvatar)
        return
      } catch (e) {}
    }
    
    if (userToken && userData) {
      try {
        const parsed = JSON.parse(userData)
        setIsLoggedIn(true)
        setUser(parsed)
        setUserType(parsed?.user_type || 'user')
        setIsAdmin(false)
        const id = localStorage.getItem('profileId')
        if (id) setProfileId(id)
        return
      } catch (e) {}
    }
    
    setIsLoggedIn(false)
    setUser(null)
    setIsAdmin(false)
    setUserType(null)
    setProfileId(null)
  }

  const handleLogout = () => {
    const isOnAdminPage = pathname?.includes('/admin');
    const isAdminUser = isAdmin;
    
    if (isOnAdminPage || isAdminUser) {
      adminAuth.removeToken()
      localStorage.removeItem('adminToken')
      localStorage.removeItem('adminUser')
      localStorage.removeItem('adminUserType')
      setIsLoggedIn(false)
      setUser(null)
      setIsAdmin(false)
      setUserType(null)
      setAvatarUrl('')
      router.push('/admin/login');
    } else {
      userAuth.removeToken()
      localStorage.removeItem('userToken')
      localStorage.removeItem('user')
      localStorage.removeItem('userType')
      localStorage.removeItem('profileId')
      setIsLoggedIn(false)
      setUser(null)
      setIsAdmin(false)
      setUserType(null)
      setProfileId(null)
      setAvatarUrl('')
      router.push('/login');
    }
    
    setDropdownOpen(false)
    setIsMenuOpen(false)
    router.refresh()
  }

  const getUserName = () => {
    if (!user) return 'Perfil'
    const displayName = user?.profile?.display_name || user?.display_name || user?.name || user?.email?.split('@')[0]
    return displayName || 'Perfil'
  }

  const getMenuItems = () => {
    if (isAdmin) {
      return [
        { icon: <FiHome size={16} />, label: 'Dashboard Admin', href: '/admin/dashboard' },
        { icon: <FiUser size={16} />, label: 'Gerenciar Usuários', href: '/admin/users' },
        { icon: <FiImage size={16} />, label: 'Gerenciar Banners', href: '/admin/banners' },
        { icon: <FiSettings size={16} />, label: 'Configurações', href: '/admin/settings' },
        { icon: <FiHelpCircle size={16} />, label: 'Suporte', href: '/admin/suporte' },
      ]
    }

    if (userType === 'acompanhante') {
      return [
        { icon: <FiHome size={16} />, label: 'Dashboard', href: '/dashboard' },
        { icon: <FiUser size={16} />, label: 'Meu Perfil', href: profileId ? `/profile/${profileId}` : '/dashboard/profile' },
        { icon: <FiEdit2 size={16} />, label: 'Editar Perfil', href: '/dashboard/profile' },
        { icon: <FiImage size={16} />, label: 'Minhas Fotos', href: '/dashboard/photos' },
        { icon: <FiTrendingUp size={16} />, label: 'Estatísticas', href: '/dashboard/stats' },
        { icon: <FiShare2 size={16} />, label: 'Indicações', href: '/dashboard/indicacoes' },
        { icon: <FiStar size={16} />, label: 'Assinatura', href: '/dashboard/subscription' },
        { icon: <FiShield size={16} />, label: 'Verificação', href: '/dashboard/verify' },
        { icon: <FiImage size={16} />, label: 'Banner Destaque', href: '/dashboard/highlight' },
      ]
    }

    if (userType === 'cliente') {
      return [
        { icon: <FiHome size={16} />, label: 'Dashboard', href: '/dashboard' },
        { icon: <FiHeart size={16} />, label: 'Favoritos', href: '/favorites' },
        { icon: <FiStar size={16} />, label: 'Minhas Avaliações', href: '/dashboard/reviews' },
        { icon: <FiShare2 size={16} />, label: 'Indicações', href: '/dashboard/indicacoes' },
        { icon: <FiUser size={16} />, label: 'Meus Dados', href: '/dashboard/profile' },
        { icon: <FiSettings size={16} />, label: 'Configurações', href: '/dashboard/settings' },
      ]
    }

    return [
      { icon: <FiHome size={16} />, label: 'Dashboard', href: '/dashboard' },
      { icon: <FiUser size={16} />, label: 'Meu Perfil', href: profileId ? `/profile/${profileId}` : '/dashboard/profile' },
      { icon: <FiSettings size={16} />, label: 'Configurações', href: '/dashboard/settings' },
    ]
  }

  const getActiveCategory = () => {
    if (pathname === '/' || pathname === '/mulheres') return 'mulheres'
    if (pathname === '/homens') return 'homens'
    if (pathname === '/casais') return 'casais'
    if (pathname === '/trans') return 'trans'
    return 'mulheres'
  }

  const activeCategory = getActiveCategory()
  const userName = getUserName()
  const menuItems = getMenuItems()

  if (!isClient) {
    return (
      <header className="fixed top-0 left-0 right-0 z-50 glass-effect border-b border-gold/10">
        <div className="container mx-auto px-3 md:px-4 py-2 md:py-3">
          <div className="flex items-center justify-between">
            <Link href="/" className="flex items-center space-x-2 flex-shrink-0">
              <span className="text-lg md:text-2xl font-display gold-text font-bold">AcompanhanteVip</span>
            </Link>
          </div>
        </div>
      </header>
    )
  }

  if (isAdminPage) {
    return null
  }

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-50 glass-effect border-b border-gold/10">
        <div className="container mx-auto px-3 md:px-4 py-2 md:py-3">
          <div className="flex items-center justify-between">
            <Link href="/" className="flex items-center space-x-2 flex-shrink-0">
              <span className="text-lg md:text-2xl font-display gold-text font-bold">AcompanhanteVip</span>
              <span className="hidden md:block text-[10px] text-gold/60 font-light tracking-[0.3em]">✦ LUXO ✦</span>
            </Link>

            <div className="hidden md:flex items-center space-x-4 lg:space-x-6">
              <div className="flex items-center space-x-1 bg-dark-light/50 rounded-lg p-1 border border-gold/10">
                {categories.map((cat) => (
                  <Link
                    key={cat.id}
                    href={cat.href}
                    className={`relative px-2 lg:px-3 py-1.5 text-xs lg:text-sm font-medium rounded-md transition-all duration-300 flex items-center space-x-1 ${
                      activeCategory === cat.id
                        ? 'text-dark'
                        : 'text-gold/60 hover:text-gold'
                    }`}
                  >
                    {activeCategory === cat.id && (
                      <div className="absolute inset-0 bg-gold rounded-md" />
                    )}
                    <span className="relative z-10 text-xs lg:text-sm">{cat.icon}</span>
                    <span className="relative z-10 hidden lg:inline">{cat.label}</span>
                  </Link>
                ))}
              </div>
              
              <div className="flex items-center space-x-4">
                {isLoggedIn && <FacebookMessageIcon />}
                {isLoggedIn && <NotificationBell className="mr-1" />}
                
                {isLoggedIn ? (
                  <div className="relative">
                    <button
                      onClick={() => setDropdownOpen(!dropdownOpen)}
                      className="flex items-center space-x-1 text-gold/70 hover:text-gold transition-colors"
                    >
                      <div className="w-9 h-9 rounded-full bg-gold/20 flex items-center justify-center hover:bg-gold/30 transition-colors overflow-hidden border-2 border-gold/20 hover:border-gold/40">
                        {avatarUrl ? (
                          <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                        ) : (
                          <FiUser className="text-gold" size={20} />
                        )}
                      </div>
                      <FiChevronDown 
                        size={14} 
                        className={`text-gold/50 transition-transform duration-300 ${
                          dropdownOpen ? '' : 'rotate-180'
                        }`} 
                      />
                    </button>

                    <AnimatePresence>
                      {dropdownOpen && (
                        <motion.div
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 10 }}
                          className="absolute right-0 mt-2 w-56 glass-effect rounded-xl border border-gold/10 shadow-xl overflow-hidden"
                        >
                          <div className="p-3 border-b border-gold/10">
                            <p className="text-white font-medium">
                              {isAdmin ? '👑 Administrador' : userName}
                            </p>
                            <p className="text-xs text-gray-400 truncate">{user?.email}</p>
                            <p className="text-xs text-gold/60 capitalize mt-1">
                              {isAdmin ? '👑 Administrador' : userType === 'acompanhante' ? '💎 Acompanhante' : '👤 Cliente'}
                            </p>
                          </div>
                          <div className="p-2 space-y-1">
                            {menuItems.map((item) => (
                              <Link
                                key={item.href}
                                href={item.href}
                                onClick={() => setDropdownOpen(false)}
                                className="flex items-center space-x-3 px-3 py-2 text-gray-300 hover:text-gold hover:bg-gold/5 rounded-lg transition-colors w-full"
                              >
                                <span className="text-gold/60">{item.icon}</span>
                                <span className="text-sm">{item.label}</span>
                              </Link>
                            ))}
                            <button
                              onClick={() => {
                                setDropdownOpen(false);
                                openSupportChat();
                              }}
                              className="flex items-center space-x-3 px-3 py-2 text-gray-300 hover:text-gold hover:bg-gold/5 rounded-lg transition-colors w-full"
                            >
                              <FiHelpCircle size={16} className="text-gold/60" />
                              <span className="text-sm">Obter Ajuda</span>
                            </button>
                            <div className="border-t border-gold/10 my-1" />
                            <button
                              onClick={handleLogout}
                              className="flex items-center space-x-3 px-3 py-2 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-colors w-full"
                            >
                              <FiLogOut size={16} />
                              <span className="text-sm">Sair</span>
                            </button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                ) : (
                  <div className="flex items-center space-x-3">
                    <Link 
                      href="/login" 
                      className="flex items-center space-x-2 text-gold/70 hover:text-gold transition-colors px-3 py-1.5 rounded-lg border border-gold/20 hover:border-gold/40"
                    >
                      <FiLogIn size={16} />
                      <span className="text-sm font-medium">Entrar</span>
                    </Link>
                    <Link 
                      href="/register" 
                      className="btn-gold text-sm px-4 py-1.5 flex items-center space-x-2"
                    >
                      <FiUserPlus size={16} />
                      <span>Criar Conta</span>
                    </Link>
                  </div>
                )}
              </div>
            </div>

            <div className="md:hidden flex items-center gap-2">
              {isLoggedIn && <FacebookMessageIcon />}
              {isLoggedIn && <NotificationBell className="mr-1" />}
              
              {isLoggedIn ? (
                <div className="relative">
                  <button
                    onClick={() => setDropdownOpen(!dropdownOpen)}
                    className="flex items-center gap-2 text-gold/70 hover:text-gold transition-colors"
                  >
                    <div className="w-8 h-8 rounded-full bg-gold/20 flex items-center justify-center hover:bg-gold/30 transition-colors overflow-hidden border border-gold/20">
                      {avatarUrl ? (
                        <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                      ) : (
                        <FiUser className="text-gold" size={18} />
                      )}
                    </div>
                    <span className="text-xs text-gray-400 hidden xs:inline max-w-[80px] truncate">
                      {userName}
                    </span>
                    <FiChevronDown 
                      size={14} 
                      className={`text-gold/50 transition-transform duration-300 ${
                        dropdownOpen ? '' : 'rotate-180'
                      }`} 
                    />
                  </button>

                  <AnimatePresence>
                    {dropdownOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 10 }}
                        className="absolute right-0 mt-2 w-64 glass-effect rounded-xl border border-gold/10 shadow-xl overflow-hidden"
                        style={{ maxWidth: 'calc(100vw - 32px)' }}
                      >
                        <div className="p-3 border-b border-gold/10">
                          <p className="text-white font-medium">
                            {isAdmin ? '👑 Administrador' : userName}
                          </p>
                          <p className="text-xs text-gray-400 truncate">{user?.email}</p>
                          <p className="text-xs text-gold/60 capitalize mt-1">
                            {isAdmin ? '👑 Administrador' : userType === 'acompanhante' ? '💎 Acompanhante' : '👤 Cliente'}
                          </p>
                        </div>
                        <div className="p-2 space-y-1 max-h-[60vh] overflow-y-auto">
                          {menuItems.map((item) => (
                            <Link
                              key={item.href}
                              href={item.href}
                              onClick={() => setDropdownOpen(false)}
                              className="flex items-center space-x-3 px-3 py-2.5 text-gray-300 hover:text-gold hover:bg-gold/5 rounded-lg transition-colors w-full"
                            >
                              <span className="text-gold/60">{item.icon}</span>
                              <span className="text-sm">{item.label}</span>
                            </Link>
                          ))}
                          <button
                            onClick={() => {
                              setDropdownOpen(false);
                              openSupportChat();
                            }}
                            className="flex items-center space-x-3 px-3 py-2.5 text-gray-300 hover:text-gold hover:bg-gold/5 rounded-lg transition-colors w-full"
                          >
                            <FiHelpCircle size={16} className="text-gold/60" />
                            <span className="text-sm">Obter Ajuda</span>
                          </button>
                          <div className="border-t border-gold/10 my-1" />
                          <button
                            onClick={handleLogout}
                            className="flex items-center space-x-3 px-3 py-2.5 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-colors w-full"
                          >
                            <FiLogOut size={16} />
                            <span className="text-sm">Sair</span>
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Link 
                    href="/login" 
                    className="text-gold/70 hover:text-gold transition-colors px-2 py-1 text-sm border border-gold/20 rounded-lg"
                  >
                    Entrar
                  </Link>
                  <Link 
                    href="/register" 
                    className="btn-gold text-xs px-3 py-1.5 rounded-lg"
                  >
                    Criar Conta
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {isMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMenuOpen(false)}
              className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm"
            />

            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed top-0 right-0 z-50 h-full w-[320px] max-w-[85vw] bg-dark/95 backdrop-blur-xl border-l border-gold/10 shadow-2xl"
            >
              <div className="flex items-center justify-between p-4 border-b border-gold/10">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-full bg-gold/20 flex items-center justify-center overflow-hidden">
                    {avatarUrl ? (
                      <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                    ) : (
                      <FiUser className="text-gold" size={20} />
                    )}
                  </div>
                  <div>
                    <p className="text-white font-medium text-sm">
                      {isAdmin ? 'Administrador' : userName}
                    </p>
                    <p className="text-xs text-gray-400 truncate max-w-[160px]">
                      {user?.email}
                    </p>
                    <p className="text-xs text-gold/60 capitalize mt-0.5">
                      {isAdmin ? '👑 Administrador' : userType === 'acompanhante' ? '💎 Acompanhante' : '👤 Cliente'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsMenuOpen(false)}
                  className="text-gray-400 hover:text-white transition-colors p-1 rounded-lg hover:bg-white/5"
                >
                  <FiX size={24} />
                </button>
              </div>

              <div className="p-3 space-y-1 overflow-y-auto max-h-[calc(100vh-180px)]">
                <div className="text-xs text-gray-500 uppercase tracking-wider font-semibold px-3 py-2">
                  {isAdmin ? 'Administração' : userType === 'acompanhante' ? '💎 Acompanhante' : '👤 Cliente'}
                </div>
                
                {menuItems.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setIsMenuOpen(false)}
                    className="flex items-center space-x-3 px-3 py-3 text-gray-300 hover:text-gold hover:bg-gold/5 rounded-lg transition-all duration-200 group"
                  >
                    <span className="text-gold/60 group-hover:text-gold transition-colors">
                      {item.icon}
                    </span>
                    <span className="text-sm font-medium">{item.label}</span>
                  </Link>
                ))}
                
                <button
                  onClick={() => {
                    setIsMenuOpen(false);
                    openSupportChat();
                  }}
                  className="flex items-center space-x-3 px-3 py-3 text-gray-300 hover:text-gold hover:bg-gold/5 rounded-lg transition-all duration-200 group w-full"
                >
                  <FiHelpCircle size={16} className="text-gold/60 group-hover:text-gold transition-colors" />
                  <span className="text-sm font-medium">Obter Ajuda</span>
                </button>
                
                <div className="border-t border-gold/10 my-2" />
                
                <button
                  onClick={() => {
                    setIsMenuOpen(false)
                    handleLogout()
                  }}
                  className="flex items-center justify-center space-x-3 w-full px-3 py-3 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-all duration-200 group"
                >
                  <FiLogOut size={18} className="group-hover:scale-110 transition-transform" />
                  <span className="text-sm font-medium">Sair</span>
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  )
}