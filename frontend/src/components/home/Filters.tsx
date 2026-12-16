'use client'

import { useState } from 'react'
import { FiSearch, FiMapPin, FiDollarSign, FiX, FiUser, FiClock, FiSliders, FiHeart } from 'react-icons/fi'
import { motion } from 'framer-motion'

interface FiltersProps {
  onSearch?: (filters: any) => void
  onClear?: () => void
  onVipFilter?: () => void
  isVipActive?: boolean
  onFavoritesFilter?: () => void
  isFavoritesActive?: boolean
  favoritesCount?: number
  isLoggedIn?: boolean
}

export function Filters({ 
  onSearch, 
  onClear, 
  onVipFilter, 
  isVipActive = false,
  onFavoritesFilter,
  isFavoritesActive = false,
  favoritesCount = 0,
  isLoggedIn = false
}: FiltersProps) {
  const [filters, setFilters] = useState({
    city: '',
    minRate: '',
    maxRate: '',
    gender: '',
    availability: ''
  })

  const [isExpanded, setIsExpanded] = useState(false)

  const handleChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }))
  }

  const handleSearch = () => {
    if (onSearch) {
      onSearch(filters)
    }
  }

  const handleClear = () => {
    setFilters({
      city: '',
      minRate: '',
      maxRate: '',
      gender: '',
      availability: ''
    })
    if (onClear) onClear()
    if (onSearch) {
      onSearch({
        city: '',
        minRate: '',
        maxRate: '',
        gender: '',
        availability: ''
      })
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch()
    }
  }

  const hasFilters = filters.city || filters.minRate || filters.maxRate || filters.gender || filters.availability

  return (
    <div className="glass-effect rounded-xl md:rounded-2xl p-3 md:p-4 border border-gold/10">
      {/* LINHA SUPERIOR: Cidade + Preço min + Preço max + Buscar */}
      <div className="flex flex-wrap items-center gap-1.5 md:gap-2">
        {/* Cidade */}
        <div className="flex-1 min-w-[70px] md:min-w-[100px] relative">
          <FiMapPin className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gold/50 text-xs md:text-sm" />
          <input
            type="text"
            placeholder="Cidade"
            value={filters.city}
            onChange={(e) => handleChange('city', e.target.value)}
            onKeyPress={handleKeyPress}
            className="w-full bg-dark-light/50 text-gray-300 placeholder-gray-500 text-xs md:text-sm px-7 md:px-9 py-1.5 md:py-2.5 rounded-lg border border-gold/10 focus:border-gold/50 focus:outline-none transition-all"
          />
          {filters.city && (
            <button
              onClick={() => handleChange('city', '')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white transition-colors"
            >
              <FiX size={12} className="md:w-4 md:h-4" />
            </button>
          )}
        </div>

        {/* Preço Mínimo */}
        <div className="flex-1 min-w-[60px] md:min-w-[80px] relative">
          <FiDollarSign className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gold/50 text-xs md:text-sm" />
          <input
            type="number"
            placeholder="R$ min"
            value={filters.minRate}
            onChange={(e) => handleChange('minRate', e.target.value)}
            onKeyPress={handleKeyPress}
            className="w-full bg-dark-light/50 text-gray-300 placeholder-gray-500 text-xs md:text-sm px-7 md:px-9 py-1.5 md:py-2.5 rounded-lg border border-gold/10 focus:border-gold/50 focus:outline-none transition-all"
          />
          {filters.minRate && (
            <button
              onClick={() => handleChange('minRate', '')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white transition-colors"
            >
              <FiX size={12} className="md:w-4 md:h-4" />
            </button>
          )}
        </div>

        {/* Preço Máximo */}
        <div className="flex-1 min-w-[60px] md:min-w-[80px] relative">
          <FiDollarSign className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gold/50 text-xs md:text-sm" />
          <input
            type="number"
            placeholder="R$ max"
            value={filters.maxRate}
            onChange={(e) => handleChange('maxRate', e.target.value)}
            onKeyPress={handleKeyPress}
            className="w-full bg-dark-light/50 text-gray-300 placeholder-gray-500 text-xs md:text-sm px-7 md:px-9 py-1.5 md:py-2.5 rounded-lg border border-gold/10 focus:border-gold/50 focus:outline-none transition-all"
          />
          {filters.maxRate && (
            <button
              onClick={() => handleChange('maxRate', '')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white transition-colors"
            >
              <FiX size={12} className="md:w-4 md:h-4" />
            </button>
          )}
        </div>

        {/* Botão Buscar - DESTAQUE */}
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.95 }}
          onClick={handleSearch}
          className="flex-shrink-0 bg-gold text-dark px-3 md:px-6 py-1.5 md:py-2.5 rounded-lg font-bold text-xs md:text-sm hover:bg-gold/90 transition-all flex items-center justify-center gap-1 md:gap-2"
        >
          <FiSearch size={14} className="md:w-5 md:h-5" />
          <span className="hidden xs:inline">Buscar</span>
        </motion.button>
      </div>

      {/* LINHA INFERIOR: Filtros + VIP + Favoritos */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 md:gap-2 mt-2 pt-2 border-t border-gold/10">
        {/* Grupo Esquerdo: Mais Filtros + VIP */}
        <div className="flex items-center gap-1.5 md:gap-2">
          {/* Botão Mais Filtros */}
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className={`flex items-center gap-1 px-2 md:px-3 py-1 md:py-1.5 rounded-lg border transition-all text-[10px] md:text-xs ${
              isExpanded || hasFilters
                ? 'border-gold bg-gold/10 text-gold'
                : 'border-gold/20 text-gold/60 hover:border-gold hover:text-gold'
            }`}
          >
            <FiSliders size={12} className="md:w-4 md:h-4" />
            <span className="hidden xs:inline">Filtros</span>
            {hasFilters && (
              <span className="flex items-center justify-center w-4 h-4 text-[8px] md:text-[10px] font-bold bg-gold text-dark rounded-full">
                {Object.values(filters).filter(v => v !== '').length}
              </span>
            )}
          </button>

          {/* Botão VIP */}
          <button
            onClick={() => { if (onVipFilter) onVipFilter() }}
            className={`flex items-center gap-1 px-2 md:px-3 py-1 md:py-1.5 rounded-lg border transition-all text-[10px] md:text-xs ${
              isVipActive
                ? 'border-gold bg-gold/10 text-gold'
                : 'border-gold/20 text-gold/60 hover:border-gold hover:text-gold'
            }`}
          >
            <span className="text-xs md:text-sm">⭐</span>
            <span className="hidden xs:inline">VIP</span>
          </button>
        </div>

        {/* Grupo Direito: Favoritos */}
        <button
          onClick={() => { if (onFavoritesFilter) onFavoritesFilter() }}
          disabled={!isLoggedIn}
          className={`flex items-center gap-1 px-2 md:px-3 py-1 md:py-1.5 rounded-lg border transition-all text-[10px] md:text-xs ${
            isFavoritesActive
              ? 'border-gold bg-gold/10 text-gold'
              : isLoggedIn
                ? 'border-gold/20 text-gold/60 hover:border-gold hover:text-gold'
                : 'border-gold/10 text-gray-500 cursor-not-allowed opacity-50'
          }`}
          title={!isLoggedIn ? 'Faça login para ver seus favoritos' : ''}
        >
          <FiHeart size={12} className={`md:w-4 md:h-4 ${isFavoritesActive ? 'fill-gold' : ''}`} />
          <span className="hidden xs:inline">Favoritos</span>
          {isLoggedIn && favoritesCount > 0 && (
            <span className="flex items-center justify-center w-4 h-4 text-[8px] md:text-[10px] font-bold bg-gold text-dark rounded-full">
              {favoritesCount}
            </span>
          )}
        </button>
      </div>

      {/* FILTROS EXPANDIDOS */}
      {isExpanded && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.3 }}
          className="overflow-hidden"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 md:gap-3 mt-2 md:mt-3 pt-2 md:pt-3 border-t border-gold/10">
            {/* Gênero */}
            <div>
              <label className="text-[10px] md:text-xs text-gray-400 block mb-1 flex items-center gap-1">
                <FiUser size={12} className="md:w-4 md:h-4" />
                <span>Gênero</span>
              </label>
              <div className="flex flex-wrap gap-1 md:gap-2">
                {['female', 'male', 'trans', 'couple'].map((gender) => {
                  const labels: Record<string, string> = {
                    female: '♀️ Fem',
                    male: '♂️ Masc',
                    trans: '⚧ Trans',
                    couple: '💑 Casal'
                  }
                  return (
                    <button
                      key={gender}
                      onClick={() => handleChange('gender', filters.gender === gender ? '' : gender)}
                      className={`px-2 md:px-3 py-0.5 md:py-1 rounded-full border transition-all text-[10px] md:text-xs ${
                        filters.gender === gender
                          ? 'border-gold bg-gold/10 text-gold'
                          : 'border-gold/20 text-gold/60 hover:border-gold hover:text-gold'
                      }`}
                    >
                      {labels[gender]}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Disponibilidade */}
            <div>
              <label className="text-[10px] md:text-xs text-gray-400 block mb-1 flex items-center gap-1">
                <FiClock size={12} className="md:w-4 md:h-4" />
                <span>Status</span>
              </label>
              <div className="flex flex-wrap gap-1 md:gap-2">
                <button
                  onClick={() => handleChange('availability', filters.availability === 'online' ? '' : 'online')}
                  className={`px-2 md:px-3 py-0.5 md:py-1 rounded-full border transition-all text-[10px] md:text-xs ${
                    filters.availability === 'online'
                      ? 'border-green-500 bg-green-500/10 text-green-400'
                      : 'border-gold/20 text-gold/60 hover:border-gold hover:text-gold'
                  }`}
                >
                  🟢 Online
                </button>
                <button
                  onClick={() => handleChange('availability', filters.availability === 'offline' ? '' : 'offline')}
                  className={`px-2 md:px-3 py-0.5 md:py-1 rounded-full border transition-all text-[10px] md:text-xs ${
                    filters.availability === 'offline'
                      ? 'border-red-500 bg-red-500/10 text-red-400'
                      : 'border-gold/20 text-gold/60 hover:border-gold hover:text-gold'
                  }`}
                >
                  🔴 Offline
                </button>
              </div>
            </div>
          </div>

          {/* Botão Limpar */}
          <div className="flex justify-end mt-2 md:mt-3 pt-2 border-t border-gold/10">
            {hasFilters && (
              <button
                onClick={handleClear}
                className="text-[10px] md:text-xs text-gray-400 hover:text-white transition-colors flex items-center gap-1"
              >
                <FiX size={12} />
                Limpar filtros
              </button>
            )}
          </div>
        </motion.div>
      )}

      {/* Tags de filtros ativos */}
      {hasFilters && (
        <div className="flex flex-wrap gap-1 md:gap-2 mt-2 pt-2 border-t border-gold/10">
          {filters.city && (
            <span className="flex items-center gap-0.5 md:gap-1 bg-gold/10 text-gold text-[9px] md:text-xs px-1.5 md:px-2 py-0.5 md:py-1 rounded-full">
              <FiMapPin size={10} className="md:w-3 md:h-3" />
              <span>{filters.city}</span>
              <button onClick={() => handleChange('city', '')} className="hover:text-white">
                <FiX size={10} className="md:w-3 md:h-3" />
              </button>
            </span>
          )}
          {filters.minRate && (
            <span className="flex items-center gap-0.5 md:gap-1 bg-gold/10 text-gold text-[9px] md:text-xs px-1.5 md:px-2 py-0.5 md:py-1 rounded-full">
              <FiDollarSign size={10} className="md:w-3 md:h-3" />
              <span>R$ {filters.minRate}+</span>
              <button onClick={() => handleChange('minRate', '')} className="hover:text-white">
                <FiX size={10} className="md:w-3 md:h-3" />
              </button>
            </span>
          )}
          {filters.maxRate && (
            <span className="flex items-center gap-0.5 md:gap-1 bg-gold/10 text-gold text-[9px] md:text-xs px-1.5 md:px-2 py-0.5 md:py-1 rounded-full">
              <FiDollarSign size={10} className="md:w-3 md:h-3" />
              <span>R$ {filters.maxRate}</span>
              <button onClick={() => handleChange('maxRate', '')} className="hover:text-white">
                <FiX size={10} className="md:w-3 md:h-3" />
              </button>
            </span>
          )}
          {filters.gender && (
            <span className="flex items-center gap-0.5 md:gap-1 bg-gold/10 text-gold text-[9px] md:text-xs px-1.5 md:px-2 py-0.5 md:py-1 rounded-full">
              <FiUser size={10} className="md:w-3 md:h-3" />
              <span>{filters.gender === 'female' ? 'Feminino' : filters.gender === 'male' ? 'Masculino' : filters.gender === 'trans' ? 'Trans' : 'Casal'}</span>
              <button onClick={() => handleChange('gender', '')} className="hover:text-white">
                <FiX size={10} className="md:w-3 md:h-3" />
              </button>
            </span>
          )}
          {filters.availability && (
            <span className="flex items-center gap-0.5 md:gap-1 bg-gold/10 text-gold text-[9px] md:text-xs px-1.5 md:px-2 py-0.5 md:py-1 rounded-full">
              <span>{filters.availability === 'online' ? '🟢 Online' : '🔴 Offline'}</span>
              <button onClick={() => handleChange('availability', '')} className="hover:text-white">
                <FiX size={10} className="md:w-3 md:h-3" />
              </button>
            </span>
          )}
        </div>
      )}
    </div>
  )
}