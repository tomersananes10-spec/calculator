// מקורות בריף לסלוטים של "תכנית יישום": ייבוא בריף שמור ממחולל הבריפים
// (טבלת briefs) + העלאת קובץ בריף ל-Storage (bucket impl-plan-docs).

import { supabase } from '../../lib/supabase'
import { BRIEF_CLUSTERS } from '../knowledge-hub/lib/moduleCatalog'

export interface SavedBrief {
  id: string
  title: string
  cluster: string
  updatedAt: string
}

const CLUSTER_NAME: Record<string, string> =
  Object.fromEntries(BRIEF_CLUSTERS.map(c => [c.id, c.name]))

/** עד 50 בריפים שמורים אחרונים (למנגנון הייבוא ממחולל) */
export async function fetchSavedBriefs(): Promise<SavedBrief[]> {
  const { data, error } = await supabase
    .from('briefs')
    .select('id,title,cluster_id,updated_at')
    .order('updated_at', { ascending: false })
    .limit(50)
  if (error || !data) return []
  return data.map((b: { id: string; title: string | null; cluster_id: string | null; updated_at: string }) => ({
    id: b.id,
    title: b.title || 'בריף ללא שם',
    cluster: b.cluster_id ? (CLUSTER_NAME[String(b.cluster_id)] || '') : '',
    updatedAt: b.updated_at,
  }))
}

/** העלאת קובץ בריף ל-Storage. הנתיב {plan_id}/... מאפשר ל-RLS לאמת בעלות. */
export async function uploadBriefDoc(
  planId: string, slotKey: number, file: File,
): Promise<{ path: string; name: string }> {
  const safe = file.name.replace(/[^\w.\-֐-׿ ]/g, '_')
  const path = `${planId}/brief${slotKey}-${Date.now()}-${safe}`
  const { error } = await supabase.storage.from('impl-plan-docs').upload(path, file, {
    upsert: false,
    contentType: file.type || 'application/octet-stream',
  })
  if (error) throw error
  return { path, name: file.name }
}

/** URL חתום לצפייה/הורדה של קובץ שהועלה (שעה) */
export async function signedDocUrl(path: string): Promise<string | null> {
  const { data } = await supabase.storage.from('impl-plan-docs').createSignedUrl(path, 3600)
  return data?.signedUrl ?? null
}
