'use client'

import Link from 'next/link'

export default function Footer() {
  return (
    <footer className="bg-dark-light/50 border-t border-gold/10 mt-12">
      <div className="container mx-auto px-4 py-6">
        <div className="text-center">
          <p className="text-sm text-gold font-display font-semibold">
            🔥 AcompanhanteVIP
          </p>
          <p className="text-xs text-gray-500 mt-1">
            © 2025 - Todos os direitos reservados
          </p>
          <div className="flex justify-center space-x-4 mt-2 text-xs text-gray-500">
            <Link href="/terms" className="hover:text-gold transition-colors">Termos</Link>
            <Link href="/privacy" className="hover:text-gold transition-colors">Privacidade</Link>
            <Link href="/help" className="hover:text-gold transition-colors">Ajuda</Link>
            <Link href="/contact" className="hover:text-gold transition-colors">Contato</Link>
          </div>
          <div className="flex justify-center space-x-2 mt-2 text-xs text-gray-500">
            <span>🌐 Brasil</span>
            <span>•</span>
            <span>💳 Pagamento Seguro</span>
          </div>
        </div>
      </div>
    </footer>
  )
}