'use client';

import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiX, FiCamera, FiVideo, FiUpload, FiTrash2 } from 'react-icons/fi';
import { useStories } from '@/hooks/useStories';

interface StoryUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export default function StoryUploadModal({ isOpen, onClose, onSuccess }: StoryUploadModalProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [caption, setCaption] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { uploadStory } = useStories();

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validar tipo
    const validTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'video/mp4', 'video/quicktime'];
    if (!validTypes.includes(file.type)) {
      setError('Formato não suportado. Use imagens (JPEG, PNG, GIF, WEBP) ou vídeos (MP4).');
      return;
    }

    // Validar tamanho (max 50MB)
    if (file.size > 50 * 1024 * 1024) {
      setError('Arquivo muito grande. Máximo 50MB.');
      return;
    }

    setSelectedFile(file);
    setError(null);

    // Gerar preview
    const reader = new FileReader();
    reader.onload = (event) => {
      setPreview(event.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      setError('Selecione um arquivo');
      return;
    }

    setUploading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('media', selectedFile);
      if (caption) {
        formData.append('caption', caption);
      }

      await uploadStory(formData);

      if (onSuccess) {
        onSuccess();
      }
      
      handleClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao publicar story');
    } finally {
      setUploading(false);
    }
  };

  const handleClose = () => {
    setSelectedFile(null);
    setPreview(null);
    setCaption('');
    setError(null);
    setUploading(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    onClose();
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-black/90 backdrop-blur-xl flex items-center justify-center p-4"
        onClick={handleClose}
      >
        <motion.div
          initial={{ scale: 0.9, y: 20 }}
          animate={{ scale: 1, y: 0 }}
          exit={{ scale: 0.9, y: 20 }}
          className="bg-dark-light rounded-2xl max-w-md w-full border border-white/10 overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-white/10">
            <h3 className="text-lg font-semibold text-white">Publicar Story</h3>
            <button
              onClick={handleClose}
              className="text-gray-400 hover:text-white transition-colors p-1 rounded-full hover:bg-white/10"
            >
              <FiX size={20} />
            </button>
          </div>

          {/* Content */}
          <div className="p-4">
            {error && (
              <div className="bg-red-500/10 border border-red-500/20 text-red-400 px-3 py-2 rounded-lg mb-4 text-sm">
                {error}
              </div>
            )}

            {!preview ? (
              // Upload area
              <div
                className="border-2 border-dashed border-white/20 rounded-xl p-8 text-center hover:border-gold/50 transition-colors cursor-pointer"
                onClick={() => fileInputRef.current?.click()}
              >
                <div className="flex flex-col items-center gap-3">
                  <div className="w-16 h-16 rounded-full bg-gold/10 flex items-center justify-center">
                    <FiUpload size={28} className="text-gold" />
                  </div>
                  <div>
                    <p className="text-white font-medium">Clique para selecionar</p>
                    <p className="text-gray-400 text-sm">Imagens ou vídeos até 50MB</p>
                  </div>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,video/*"
                  onChange={handleFileSelect}
                  className="hidden"
                />
              </div>
            ) : (
              // Preview
              <div className="space-y-4">
                <div className="relative aspect-[9/16] rounded-xl overflow-hidden bg-dark">
                  {selectedFile?.type.startsWith('video/') ? (
                    <video
                      src={preview}
                      className="w-full h-full object-cover"
                      controls
                      autoPlay
                      muted
                      loop
                    />
                  ) : (
                    <img
                      src={preview}
                      alt="Preview"
                      className="w-full h-full object-cover"
                    />
                  )}
                  <button
                    onClick={() => {
                      setSelectedFile(null);
                      setPreview(null);
                      if (fileInputRef.current) {
                        fileInputRef.current.value = '';
                      }
                    }}
                    className="absolute top-2 right-2 bg-black/60 p-2 rounded-full hover:bg-black/80 transition-colors"
                  >
                    <FiTrash2 size={16} className="text-white" />
                  </button>
                </div>

                {/* Caption */}
                <div>
                  <label className="text-sm text-gray-400 block mb-1">Legenda (opcional)</label>
                  <textarea
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                    placeholder="O que está acontecendo?"
                    className="w-full bg-dark/50 border border-white/10 rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-gold/50 resize-none"
                    rows={2}
                    maxLength={200}
                  />
                  <div className="text-right text-xs text-gray-500">
                    {caption.length}/200
                  </div>
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-3 mt-4">
              {!preview ? (
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="flex-1 bg-gold/20 text-gold py-2 rounded-lg font-medium hover:bg-gold/30 transition-colors"
                >
                  Escolher Arquivo
                </button>
              ) : (
                <>
                  <button
                    onClick={handleClose}
                    className="flex-1 bg-white/10 text-white py-2 rounded-lg font-medium hover:bg-white/20 transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={handleUpload}
                    disabled={uploading}
                    className="flex-1 bg-gradient-to-r from-gold to-yellow-500 text-dark py-2 rounded-lg font-bold hover:scale-105 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {uploading ? (
                      <div className="flex items-center justify-center gap-2">
                        <div className="w-4 h-4 border-2 border-dark border-t-transparent rounded-full animate-spin" />
                        Publicando...
                      </div>
                    ) : (
                      'Publicar'
                    )}
                  </button>
                </>
              )}
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
