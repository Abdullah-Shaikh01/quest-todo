'use client'

import { useCallback, useEffect, useState } from 'react'
import { supabase, USER_ID } from '@/lib/supabase'
import type { Reward } from '@/types'

export function useRewards() {
  const [rewards, setRewards] = useState<Reward[]>([])
  const [loading, setLoading] = useState(true)

  const fetchRewards = useCallback(async () => {
    const { data, error } = await supabase
      .from('rewards')
      .select('*')
      .eq('user_id', USER_ID)
      .order('created_at', { ascending: true })

    if (error) {
      console.error('Failed to fetch rewards:', error)
    } else {
      setRewards(data ?? [])
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    fetchRewards()

    const channel = supabase
      .channel('rewards_changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'rewards', filter: `user_id=eq.${USER_ID}` },
        () => fetchRewards()
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [fetchRewards])

  const addReward = useCallback(async (reward: Omit<Reward, 'id' | 'user_id' | 'created_at'>): Promise<boolean> => {
    const { data, error } = await supabase
      .from('rewards')
      .insert({ ...reward, user_id: USER_ID })
      .select()
      .single()

    if (error) {
      console.error('Failed to add reward:', error)
      return false
    }
    setRewards(prev => [...prev, data])
    return true
  }, [])

  const deleteReward = useCallback(async (id: string): Promise<boolean> => {
    setRewards(prev => prev.filter(r => r.id !== id))

    const { error } = await supabase
      .from('rewards')
      .delete()
      .eq('id', id)
      .eq('user_id', USER_ID)

    if (error) {
      console.error('Failed to delete reward:', error)
      fetchRewards()
      return false
    }
    return true
  }, [fetchRewards])

  return { rewards, loading, addReward, deleteReward, refetch: fetchRewards }
}
