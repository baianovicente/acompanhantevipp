import { useState, useEffect, useCallback } from 'react'

type ProfileUpdateListener = (profileId: string, data: any) => void

class ProfileUpdateManager {
  private listeners: Map<string, Set<ProfileUpdateListener>> = new Map()
  private static instance: ProfileUpdateManager

  static getInstance(): ProfileUpdateManager {
    if (!ProfileUpdateManager.instance) {
      ProfileUpdateManager.instance = new ProfileUpdateManager()
    }
    return ProfileUpdateManager.instance
  }

  subscribe(profileId: string, listener: ProfileUpdateListener): () => void {
    if (!this.listeners.has(profileId)) {
      this.listeners.set(profileId, new Set())
    }
    this.listeners.get(profileId)!.add(listener)
    
    return () => {
      this.listeners.get(profileId)?.delete(listener)
    }
  }

  notify(profileId: string, data: any) {
    const listeners = this.listeners.get(profileId)
    if (listeners) {
      listeners.forEach(listener => listener(profileId, data))
    }
  }

  notifyAll(data: any) {
    this.listeners.forEach((listeners, profileId) => {
      listeners.forEach(listener => listener(profileId, data))
    })
  }
}

export const profileUpdateManager = ProfileUpdateManager.getInstance()

export function useProfileUpdates(profileId: string) {
  const [updateData, setUpdateData] = useState<any>(null)
  const [updateCount, setUpdateCount] = useState(0)

  useEffect(() => {
    const unsubscribe = profileUpdateManager.subscribe(profileId, (id, data) => {
      setUpdateData(data)
      setUpdateCount(prev => prev + 1)
    })

    return unsubscribe
  }, [profileId])

  const notifyUpdate = useCallback((data: any) => {
    profileUpdateManager.notify(profileId, data)
  }, [profileId])

  const notifyGlobal = useCallback((data: any) => {
    profileUpdateManager.notifyAll(data)
  }, [])

  return {
    updateData,
    updateCount,
    notifyUpdate,
    notifyGlobal,
    refreshTrigger: updateCount
  }
}
