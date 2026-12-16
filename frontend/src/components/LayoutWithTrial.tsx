import type { Metadata } from 'next'
import '@fontsource/playfair-display'
import '@fontsource/inter'
import './globals.css'
import TrialWarning from '@/components/TrialWarning'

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
      <body className="bg-dark text-white min-h-screen antialiased m-0 p-0">
        {/* SEM PADDING */}
        <div className="m-0 p-0">
          <TrialWarning />
          <main className="container mx-auto px-4 py-4">
            {children}
          </main>
        </div>
      </body>
    </html>
  )
}