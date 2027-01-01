import { matchPath } from 'react-router-dom'
import { navMap } from './navMap'

export interface Crumb {
  label: string
  /** חסר href = החוליה הנוכחית (לא לחיצה) */
  href?: string
}

export interface BackTarget {
  label: string
  href: string
}

/**
 * גוזר את שרשרת הפירורים ואת יעד החזרה מה-pathname.
 * - route לא ממופה → פירור בית בלבד.
 * - titleOverride מחליף את תווית החוליה הנוכחית (שם הליך/פרויקט בדפי :id).
 * - back מוגדר רק כשיש אב שאינו הבית.
 */
export function buildCrumbs(
  pathname: string,
  titleOverride?: string,
): { crumbs: Crumb[]; back?: BackTarget } {
  // מצא את מפתח ה-route התואם (סטטי לפני דינמי — לפי סדר המפתחות ב-navMap)
  const matchedKey = Object.keys(navMap).find(key =>
    matchPath({ path: key, end: true }, pathname),
  )

  if (!matchedKey) {
    return { crumbs: [{ label: navMap['/'].label }] }
  }

  // בנה את השרשרת מהנוכחי כלפי מעלה עד השורש, ואז הפוך
  const chain: string[] = []
  let key: string | undefined = matchedKey
  while (key) {
    chain.unshift(key)
    key = navMap[key]?.parent
  }

  const crumbs: Crumb[] = chain.map((k, i) => {
    const entry = navMap[k]
    const isCurrent = i === chain.length - 1
    if (isCurrent) {
      return { label: titleOverride ?? entry.dynamicFallback ?? entry.label }
    }
    return { label: entry.label, href: k }
  })

  const current = navMap[matchedKey]
  let back: BackTarget | undefined
  if (current.parent && current.parent !== '/') {
    back = { label: `חזרה ל${navMap[current.parent].label}`, href: current.parent }
  }

  return { crumbs, back }
}
