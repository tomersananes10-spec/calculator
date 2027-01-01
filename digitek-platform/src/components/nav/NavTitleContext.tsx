import { createContext, useContext, useState, type ReactNode } from 'react'

interface NavTitleValue {
  /** תווית שם הישות להזרקה לחוליית הפירור הנוכחית (שם הליך/פרויקט), או null */
  title: string | null
  setTitle: (t: string | null) => void
}

const NavTitleContext = createContext<NavTitleValue>({ title: null, setTitle: () => {} })

export function NavTitleProvider({ children }: { children: ReactNode }) {
  const [title, setTitle] = useState<string | null>(null)
  return (
    <NavTitleContext.Provider value={{ title, setTitle }}>
      {children}
    </NavTitleContext.Provider>
  )
}

export function useNavTitle(): NavTitleValue {
  return useContext(NavTitleContext)
}
