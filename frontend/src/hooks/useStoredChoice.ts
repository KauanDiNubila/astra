import { useCallback, useState } from "react"
import { useAuth } from "@/context/AuthContext"

function load<T extends string | number>(key: string, allowed: readonly T[], fallback: T): T {
  try {
    const stored = localStorage.getItem(key)
    return allowed.find((option) => String(option) === stored) ?? fallback
  } catch {
    return fallback
  }
}

export function useStoredChoice<T extends string | number>(name: string, allowed: readonly T[], fallback: T) {
  const { user } = useAuth()
  const key = `astra:${name}:${user?.id}`
  const [value, setValue] = useState(() => load(key, allowed, fallback))

  const choose = useCallback(
    (next: T) => {
      setValue(next)
      try {
        localStorage.setItem(key, String(next))
      } catch {
        // storage indisponível não deve quebrar o dashboard
      }
    },
    [key],
  )

  return [value, choose] as const
}
