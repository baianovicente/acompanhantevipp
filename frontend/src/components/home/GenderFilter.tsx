'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'

type Gender = 'all' | 'female' | 'male' | 'couple'

interface GenderFilterProps {
  onGenderChange?: (gender: Gender) => void
}

export function GenderFilter({ onGenderChange }: GenderFilterProps) {
  const [selectedGender, setSelectedGender] = useState<Gender>('all')

  const genders = [
    { value: 'all', label: 'Todos', icon: '👥' },
    { value: 'female', label: 'Mulheres', icon: '♀️' },
    { value: 'male', label: 'Homens', icon: '♂️' },
    { value: 'couple', label: 'Casais/Trans', icon: '💑' },
  ]

  const handleGenderChange = (gender: Gender) => {
    setSelectedGender(gender)
    if (onGenderChange) {
      onGenderChange(gender)
    }
  }

  return (
    <div className="flex items-center space-x-1 bg-dark-light/50 rounded-lg p-1 border border-gold/10">
      {genders.map((gender) => (
        <button
          key={gender.value}
          onClick={() => handleGenderChange(gender.value as Gender)}
          className={`relative px-3 py-1.5 text-sm font-medium rounded-md transition-all duration-300 flex items-center space-x-1
            ${selectedGender === gender.value 
              ? 'text-dark' 
              : 'text-gold/60 hover:text-gold'
            }`}
        >
          {selectedGender === gender.value && (
            <motion.div
              layoutId="gender-background"
              className="absolute inset-0 bg-gold rounded-md"
              initial={false}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            />
          )}
          <span className="relative z-10 text-xs">{gender.icon}</span>
          <span className="relative z-10">{gender.label}</span>
        </button>
      ))}
    </div>
  )
}
