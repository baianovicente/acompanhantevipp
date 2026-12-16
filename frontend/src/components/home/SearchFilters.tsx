'use client'

import { useState } from 'react'
import { FiSearch, FiX, FiMapPin, FiDollarSign, FiUser } from 'react-icons/fi'

interface SearchFiltersProps {
  onSearch: (filters: any) => void
  onClear?: () => void
}

export function SearchFilters({ onSearch, onClear }: SearchFiltersProps) {
  const [filters, setFilters] = useState({
    city: '',
    minPrice: '',
    maxPrice: '',
    gender: '',
    availability: ''
  })

  const [isExpanded, setIsExpanded] = useState(false)

  const handleChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }))
  }

  const handleSearch = () => {
    onSearch(filters)
  }

  const handleClear = () => {
    setFilters({
      city: '',
      minPrice: '',
      maxPrice: '',
      gender: '',
      availability: ''
    })
    if (onClear) onClear()
    onSearch({
      city: '',
      minPrice: '',
      maxPrice: '',
      gender: '',
      availability: ''
    })
  }

  const hasFilters = Object.values(filters).some(v => v !== '')

  return (
    <div className="glass-effect rounded-2xl p-4 border border-gold/10">
      {/* Linha principal de busca */}
      <div className="flex flex-col md:flex-row gap-3">
        {/* Campo de Cidade */}
        <div className="flex-1 relative">
          <FiMapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-gold/40" />
          <input
            type="text"
            value={filters.city}
            onChange={(e) => handleChange('city', e.target.value)}
            placeholder="Cidade..."
            className="w-full input-dark pl-10 pr-8"
          />
          {filters.city && (
            <button
              onClick={() => handleChange('city', '')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white transition-colors"
            >
              <FiX size={14} />
            </button>
          )}
        </div>

        {/* Preço Mínimo */}
        <div className="w-full md:w-32 relative">
          <FiDollarSign className="absolute left-3 top-1/2 -translate-y-1/2 text-gold/40" />
          <input
            type="number"
            value={filters.minPrice}
            onChange={(e) => handleChange('minPrice', e.target.value)}
            placeholder="Min R$"
            className="w-full input-dark pl-10 pr-8"
            min="0"
          />
          {filters.minPrice && (
            <button
              onClick={() => handleChange('minPrice', '')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white transition-colors"
            >
              <FiX size={14} />
            </button>
          )}
        </div>

        {/* Preço Máximo */}
        <div className="w-full md:w-32 relative">
          <FiDollarSign className="absolute left-3 top-1/2 -translate-y-1/2 text-gold/40" />
          <input
            type="number"
            value={filters.maxPrice}
            onChange={(e) => handleChange('maxPrice', e.target.value)}
            placeholder="Max R$"
            className="w-full input-dark pl-10 pr-8"
            min="0"
          />
          {filters.maxPrice && (
            <button
              onClick={() => handleChange('maxPrice', '')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white transition-colors"
            >
              <FiX size={14} />
            </button>
          )}
        </div>

        {/* Botão Buscar */}
        <button
          onClick={handleSearch}
          className="btn-gold px-6 py-2 flex items-center justify-center space-x-2"
        >
          <FiSearch size={18} />
          <span>Buscar</span>
        </button>

        {/* Botão Limpar - só aparece se tiver filtros */}
        {hasFilters && (
          <button
            onClick={handleClear}
            className="px-4 py-2 rounded-lg border border-gold/20 text-gold/70 hover:text-gold hover:border-gold/40 transition-colors flex items-center space-x-2"
          >
            <FiX size={18} />
            <span>Limpar</span>
          </button>
        )}
      </div>

      {/* Filtros expandidos */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="text-xs text-gold/60 hover:text-gold transition-colors mt-3 flex items-center space-x-1"
      >
        <span>{isExpanded ? 'Ocultar' : 'Mais'} filtros</span>
        <span>{isExpanded ? '▲' : '▼'}</span>
      </button>

      {isExpanded && (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mt-3 pt-3 border-t border-gold/10">
          {/* Gênero */}
          <div>
            <label className="text-xs text-gray-400 block mb-1">Gênero</label>
            <select
              value={filters.gender}
              onChange={(e) => handleChange('gender', e.target.value)}
              className="w-full input-dark text-sm"
            >
              <option value="">Todos</option>
              <option value="female">Feminino</option>
              <option value="male">Masculino</option>
              <option value="other">Outro</option>
            </select>
          </div>

          {/* Disponibilidade */}
          <div>
            <label className="text-xs text-gray-400 block mb-1">Disponibilidade</label>
            <select
              value={filters.availability}
              onChange={(e) => handleChange('availability', e.target.value)}
              className="w-full input-dark text-sm"
            >
              <option value="">Todos</option>
              <option value="online">Online</option>
              <option value="offline">Offline</option>
            </select>
          </div>
        </div>
      )}

      {/* Tags de filtros ativos */}
      {hasFilters && (
        <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t border-gold/10">
          {filters.city && (
            <span className="flex items-center space-x-1 bg-gold/10 text-gold text-xs px-2 py-1 rounded-full">
              <FiMapPin size={12} />
              <span>{filters.city}</span>
              <button onClick={() => handleChange('city', '')} className="hover:text-white">
                <FiX size={12} />
              </button>
            </span>
          )}
          {filters.minPrice && (
            <span className="flex items-center space-x-1 bg-gold/10 text-gold text-xs px-2 py-1 rounded-full">
              <FiDollarSign size={12} />
              <span>R$ {filters.minPrice}+</span>
              <button onClick={() => handleChange('minPrice', '')} className="hover:text-white">
                <FiX size={12} />
              </button>
            </span>
          )}
          {filters.maxPrice && (
            <span className="flex items-center space-x-1 bg-gold/10 text-gold text-xs px-2 py-1 rounded-full">
              <FiDollarSign size={12} />
              <span>R$ {filters.maxPrice}</span>
              <button onClick={() => handleChange('maxPrice', '')} className="hover:text-white">
                <FiX size={12} />
              </button>
            </span>
          )}
          {filters.gender && (
            <span className="flex items-center space-x-1 bg-gold/10 text-gold text-xs px-2 py-1 rounded-full">
              <FiUser size={12} />
              <span>{filters.gender === 'female' ? 'Feminino' : filters.gender === 'male' ? 'Masculino' : 'Outro'}</span>
              <button onClick={() => handleChange('gender', '')} className="hover:text-white">
                <FiX size={12} />
              </button>
            </span>
          )}
          {filters.availability && (
            <span className="flex items-center space-x-1 bg-gold/10 text-gold text-xs px-2 py-1 rounded-full">
              <span>{filters.availability === 'online' ? '🟢 Online' : '🔴 Offline'}</span>
              <button onClick={() => handleChange('availability', '')} className="hover:text-white">
                <FiX size={12} />
              </button>
            </span>
          )}
        </div>
      )}
    </div>
  )
}
