import { useEffect, useState, useCallback } from 'react'
import { supabase } from '../../../lib/supabase'

export interface AdminDocTag {
  label: string
  variant?: 'g' | 'a'
}

export interface AdminDocument {
  id: string
  sort_order: number
  doc_num: string
  title: string
  description: string
  icon: string
  href: string
  color: string
  tags: AdminDocTag[]
}

export function useAdminDocuments() {
  const [docs, setDocs] = useState<AdminDocument[]>([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase
      .from('admin_documents')
      .select('*')
      .order('sort_order', { ascending: true })
    setDocs((data as AdminDocument[]) ?? [])
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  return { docs, loading, refresh: load }
}
