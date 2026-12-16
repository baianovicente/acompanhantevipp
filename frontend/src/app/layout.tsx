import type { Metadata } from 'next'
import '@fontsource/playfair-display'
import '@fontsource/inter'
import './globals.css'
import { Toaster } from 'react-hot-toast'
import { ChatProvider } from '@/contexts/ChatContext'
import SupportChatFloating from '@/components/support/SupportChatFloating'
import Header from '@/components/common/Header'

export const metadata: Metadata = {
  title: 'AcompanhanteVip - Acompanhantes de Luxo',
  description: 'Plataforma exclusiva para acompanhantes de luxo',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="pt-BR" className="dark">
      <body className="bg-dark text-white min-h-screen antialiased">
        <ChatProvider>
          <Header />
          {children}
          <SupportChatFloating />
        </ChatProvider>
        
        <Toaster 
          position="top-right"
          toastOptions={{
            style: {
              background: '#1a1a2e',
              color: '#fff',
              border: '1px solid rgba(212, 175, 55, 0.2)',
              borderRadius: '12px',
            },
          }}
        />
      </body>
    </html>
  )
}