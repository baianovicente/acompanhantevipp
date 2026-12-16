import { useState, useEffect, useCallback } from 'react'

const API_URL = '${process.env.NEXT_PUBLIC_API_URL}'

export function useProfiles(category: string = 'mulher') {
  const [profiles, setProfiles] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)

  const fetchProfiles = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      
      const response = await fetch(`${API_URL}/api/profiles?category=${category}`)
      
      if (!response.ok) {
        throw new Error(`Erro ${response.status}: ${response.statusText}`)
      }
      
      const data = await response.json()
      
      if (data && data.profiles) {
        setProfiles(data.profiles)
      } else {
        setProfiles([])
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar perfis')
      setProfiles([])
    } finally {
      setLoading(false)
    }
  }, [category])

  useEffect(() => {
    fetchProfiles()
  }, [fetchProfiles, refreshKey])

  const refresh = useCallback(() => {
    setRefreshKey(prev => prev + 1)
  }, [])

  return { profiles, loading, error, refresh, fetchProfiles }
}
