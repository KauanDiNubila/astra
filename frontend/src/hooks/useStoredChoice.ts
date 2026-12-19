import { useCallback, useState } from "react"

const storageKey = (name: string, userId: string) => `astra:${name}:${userId}`

function load<T extends string | number>(name: string, userId: string | undefined, allowed: readonly T[], fallback: T): T {
  if (!userId) return fallback
  try {
    const stored = localStorage.getItem(storageKey(name, userId))
    return allowed.find((option) => String(option) === stored) ?? fallback
  } catch {
    return fallback
  }
}

export function useStoredChoice<T extends string | number>(
  name: string,
  userId: string | undefined,
  allowed: readonly T[],
  fallback: T,
) {
  const [value, setValue] = useState(() => load(name, userId, allowed, fallback))

  const choose = useCallback(
    (next: T) => {
      setValue(next)
      if (!userId) return
      try {
        localStorage.setItem(storageKey(name, userId), String(next))
      } catch {
        // storage indisponível não deve quebrar o dashboard
      }
    },
    [name, userId],
  )

  return [value, choose] as const
}
