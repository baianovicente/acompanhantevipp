'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { 
  FiHome, FiUsers, FiImage, FiSettings, 
  FiLogOut, FiMenu, FiX, FiChevronRight,
  FiCamera, FiShield, FiPackage, FiGlobe, FiStar,
  FiBell, FiMessageCircle
} from 'react-icons/fi';
import { motion, AnimatePresence } from 'framer-motion';
import { adminAuth } from '@/lib/auth';

const menuItems = [
  { icon: <FiGlobe size={20} />, label: 'Logo Home', href: '/admin/logo' },
  { icon: <FiHome size={20} />, label: 'Dashboard', href: '/admin/dashboard' },
  { icon: <FiUsers size={20} />, label: 'Usuários', href: '/admin/users' },
  { icon: <FiCamera size={20} />, label: 'Moderação Mídia', href: '/admin/media' },
  { icon: <FiImage size={20} />, label: 'Banners', href: '/admin/banners' },
  { icon: <FiBell size={20} />, label: 'Notificações', href: '/admin/notificacoes' },
  { icon: <FiMessageCircle size={20} />, label: 'Suporte', href: '/admin/suporte' },
  { icon: <FiPackage size={20} />, label: 'Planos', href: '/admin/plans' },
  { icon: <FiSettings size={20} />, label: 'Gateways de Pagamento', href: '/admin/payments/settings' },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    // ✅ PÁGINA DE LOGIN - não precisa verificar
    if (pathname === '/admin/login') {
      setLoading(false);
      setIsAdmin(false);
      return;
    }

    // ✅ VERIFICA SE É ADMIN USANDO adminAuth
    const adminToken = adminAuth.getToken();
    
    if (!adminToken) {
      router.push('/admin/login');
      setIsAdmin(false);
    } else {
      setIsAdmin(true);
    }
    setLoading(false);
  }, [pathname, router]);

  const handleLogout = () => {
    // ✅ LOGOUT DO ADMIN - usa adminAuth
    adminAuth.removeToken();
    localStorage.removeItem('adminUser');
    localStorage.removeItem('adminUserType');
    router.push('/admin/login');
  };

  // ✅ SE FOR PÁGINA DE LOGIN, MOSTRA APENAS O CONTEÚDO
  if (pathname === '/admin/login') {
    return <>{children}</>;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-dark flex items-center justify-center">
        <div className="text-gold text-xl">Verificando permissões...</div>
      </div>
    );
  }

  if (!isAdmin) {
    return null;
  }

  return (
    <div className="min-h-screen bg-dark flex">
      {/* Sidebar Desktop */}
      <aside className={`${sidebarOpen ? 'w-64' : 'w-20'} bg-dark-light/95 border-r border-gold/10 transition-all duration-300 hidden md:flex flex-col fixed h-full z-40`}>
        <div className="p-4 border-b border-gold/10">
          <div className="flex items-center justify-between">
            <div className={`${sidebarOpen ? 'block' : 'hidden'}`}>
              <div className="flex items-center space-x-2">
                <FiShield className="text-gold" />
                <span className="text-gold font-display font-bold text-xl">Admin</span>
              </div>
              <span className="text-[10px] text-gold/60 block">AcompanhanteVip</span>
            </div>
            <button 
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="text-gold/60 hover:text-gold transition-colors"
            >
              <FiChevronRight className={`transform transition-transform ${sidebarOpen ? 'rotate-180' : ''}`} />
            </button>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {menuItems.map((item) => {
            const isActive = pathname === item.href || pathname?.startsWith(item.href + '/');
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-all duration-300
                  ${isActive 
                    ? 'bg-gold/20 text-gold border border-gold/30 shadow-lg shadow-gold/10' 
                    : 'text-gray-400 hover:text-gold hover:bg-gold/10'
                  } ${!sidebarOpen ? 'justify-center' : ''}`}
              >
                {item.icon}
                <span className={sidebarOpen ? 'block' : 'hidden'}>
                  {item.label}
                </span>
                {isActive && sidebarOpen && (
                  <motion.div
                    layoutId="active-indicator"
                    className="ml-auto w-1.5 h-1.5 rounded-full bg-gold"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-gold/10">
          <button 
            onClick={handleLogout}
            className={`flex items-center space-x-3 text-gray-400 hover:text-red-500 transition-colors w-full px-4 py-3 rounded-lg hover:bg-red-500/10 ${!sidebarOpen ? 'justify-center' : ''}`}
          >
            <FiLogOut size={20} />
            <span className={sidebarOpen ? 'block' : 'hidden'}>Sair</span>
          </button>
        </div>
      </aside>

      {/* Mobile Header */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-50 glass-effect border-b border-gold/10">
        <div className="flex items-center justify-between p-4">
          <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="text-gold">
            <FiMenu size={24} />
          </button>
          <div className="flex items-center space-x-2">
            <FiShield className="text-gold" />
            <span className="text-gold font-display font-bold">Admin</span>
          </div>
          <div className="w-8" />
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            className="fixed inset-0 z-50 md:hidden bg-dark-light/95"
          >
            <div className="flex justify-between items-center p-4 border-b border-gold/10">
              <div className="flex items-center space-x-2">
                <FiShield className="text-gold" />
                <span className="text-gold font-display font-bold text-xl">Admin</span>
              </div>
              <button onClick={() => setMobileMenuOpen(false)} className="text-gold">
                <FiX size={24} />
              </button>
            </div>
            <nav className="p-4 space-y-2">
              {menuItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-all duration-300
                    ${pathname === item.href 
                      ? 'bg-gold/20 text-gold border border-gold/30' 
                      : 'text-gray-400 hover:text-gold hover:bg-gold/10'
                    }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </Link>
              ))}
              <button 
                onClick={handleLogout}
                className="flex items-center space-x-3 text-gray-400 hover:text-red-500 transition-colors w-full px-4 py-3 rounded-lg hover:bg-red-500/10"
              >
                <FiLogOut size={20} />
                <span>Sair</span>
              </button>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className={`flex-1 transition-all duration-300 ${sidebarOpen ? 'md:ml-64' : 'md:ml-20'} pt-16 md:pt-0`}>
        <div className="p-4 md:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}