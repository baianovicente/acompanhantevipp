'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { FiArrowLeft, FiImage, FiVideo, FiLock } from 'react-icons/fi'
import Header from '@/components/common/Header'
import Footer from '@/components/common/Footer'
import { MediaUpload } from '@/components/dashboard/companion/MediaUpload'

export default function MediaPage() {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState<'photos' | 'videos' | 'private'>('photos')

  return (
    <div className="min-h-screen bg-dark">
      <Header />
      
      <div className="pt-20 container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center space-x-4 mb-8">
          <button
            onClick={() => router.back()}
            className="text-gold/60 hover:text-gold transition-colors"
          >
            <FiArrowLeft size={24} />
          </button>
          <div>
            <h1 className="text-3xl font-display gold-text font-bold">Gerenciar Mídia</h1>
            <p className="text-gray-400 text-sm mt-1">
              Gerencie suas fotos, vídeos e conteúdo privado
            </p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex space-x-2 mb-6 border-b border-gold/10">
          <button
            onClick={() => setActiveTab('photos')}
            className={`px-4 py-2 text-sm font-medium transition-colors relative ${
              activeTab === 'photos' 
                ? 'text-gold' 
                : 'text-gray-400 hover:text-gold'
            }`}
          >
            <FiImage className="inline mr-2" />
            Fotos
            {activeTab === 'photos' && (
              <motion.div
                layoutId="tab-indicator"
                className="absolute bottom-0 left-0 right-0 h-0.5 bg-gold"
              />
            )}
          </button>
          <button
            onClick={() => setActiveTab('videos')}
            className={`px-4 py-2 text-sm font-medium transition-colors relative ${
              activeTab === 'videos' 
                ? 'text-gold' 
                : 'text-gray-400 hover:text-gold'
            }`}
          >
            <FiVideo className="inline mr-2" />
            Vídeos
            {activeTab === 'videos' && (
              <motion.div
                layoutId="tab-indicator"
                className="absolute bottom-0 left-0 right-0 h-0.5 bg-gold"
              />
            )}
          </button>
          <button
            onClick={() => setActiveTab('private')}
            className={`px-4 py-2 text-sm font-medium transition-colors relative ${
              activeTab === 'private' 
                ? 'text-gold' 
                : 'text-gray-400 hover:text-gold'
            }`}
          >
            <FiLock className="inline mr-2" />
            Conteúdo Privado
            {activeTab === 'private' && (
              <motion.div
                layoutId="tab-indicator"
                className="absolute bottom-0 left-0 right-0 h-0.5 bg-gold"
              />
            )}
          </button>
        </div>

        {/* Content */}
        <div className="glass-effect rounded-2xl p-6 border border-gold/10">
          {activeTab === 'photos' && (
            <div>
              <p className="text-sm text-gray-400 mb-4">
                Upload de fotos (máx. 10 fotos). Selecione uma foto como capa do seu perfil.
              </p>
              <MediaUpload maxPhotos={10} maxVideos={0} />
            </div>
          )}
          
          {activeTab === 'videos' && (
            <div>
              <p className="text-sm text-gray-400 mb-4">
                Upload de vídeos curtos (máx. 3 vídeos, até 30 segundos).
              </p>
              <MediaUpload maxPhotos={0} maxVideos={3} />
            </div>
          )}
          
          {activeTab === 'private' && (
            <div>
              <p className="text-sm text-gray-400 mb-4">
                Conteúdo exclusivo para assinantes. Defina um valor para liberar acesso.
              </p>
              <div className="text-center py-12">
                <div className="text-5xl mb-4">🔒</div>
                <h3 className="text-white font-semibold text-lg mb-2">
                  Conteúdo Premium
                </h3>
                <p className="text-gray-400 text-sm max-w-md mx-auto">
                  Faça upload de fotos e vídeos exclusivos que só serão liberados 
                  mediante pagamento. Gere renda extra com seu conteúdo.
                </p>
                <button className="mt-4 btn-gold text-sm px-6 py-2">
                  Adicionar Conteúdo Privado
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <Footer />
    </div>
  )
}
