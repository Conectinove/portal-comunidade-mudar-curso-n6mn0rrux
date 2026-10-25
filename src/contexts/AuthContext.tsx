import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { ClientResponseError } from 'pocketbase'

import pb from '@/lib/pocketbase/client'
import { extractFieldErrors, type FieldErrors } from '@/lib/pocketbase/errors'
import type { UserRecord, UserSettingsRecord } from '@/types/community'
import { syncGlobalThemeFromSettings } from '@/lib/accessibility'

interface SignUpData {
  name: string
  email: string
  password: string
  phone?: string
}

interface AuthContextValue {
  user: UserRecord | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  signUp: (data: SignUpData) => Promise<void>
  loginWithOAuth2: (provider: 'google' | 'facebook') => Promise<void>
  logout: () => void
  refreshUser: () => Promise<void>
  requestPasswordReset: (email: string) => Promise<{ success: boolean; error?: unknown }>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function translatedFieldErrors(error: unknown): FieldErrors {
  const raw = extractFieldErrors(error)
  const translated: FieldErrors = {}
  for (const [field, message] of Object.entries(raw)) {
    const lower = message.toLowerCase()
    if (lower.includes('blank') || lower.includes('required'))
      translated[field] = 'Este campo é obrigatório.'
    else if (lower.includes('valid email') || lower.includes('invalid email'))
      translated[field] = 'Informe um e-mail válido.'
    else if (lower.includes('already exists') || lower.includes('unique'))
      translated[field] = 'Este e-mail já está em uso.'
    else if (lower.includes('length') || lower.includes('characters'))
      translated[field] = 'Use pelo menos 5 caracteres.'
    else translated[field] = message
  }
  return translated
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserRecord | null>(
    () => pb.authStore.record as UserRecord | null,
  )
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadAndApplyGlobalUserTheme = async (userId: string) => {
      try {
        const settings = await pb
          .collection<UserSettingsRecord>('user_settings')
          .getFirstListItem(`user = "${userId}"`)
        if (settings) {
          syncGlobalThemeFromSettings(settings)
        }
      } catch {
        // silencioso se não houver preferências salvas ainda
      }
    }

    const unsubscribe = pb.authStore.onChange((_token, record) => {
      setUser(record as UserRecord | null)
      if (record?.id) {
        void loadAndApplyGlobalUserTheme(record.id)
      }
    }, true)

    const validate = async () => {
      if (pb.authStore.isValid) {
        try {
          const result = await pb.collection<UserRecord>('users').authRefresh()
          setUser(result.record)
          if (result.record?.id) {
            void loadAndApplyGlobalUserTheme(result.record.id)
          }
        } catch {
          pb.authStore.clear()
          setUser(null)
        }
      }
      setLoading(false)
    }
    void validate()
    return unsubscribe
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      login: async (email, password) => {
        await pb.collection<UserRecord>('users').authWithPassword(email.trim(), password)
      },
      loginWithOAuth2: async (provider: 'google' | 'facebook') => {
        const authData = await pb.collection<UserRecord>('users').authWithOAuth2({ provider })
        setUser(authData.record)
      },
      signUp: async ({ name, email, password, phone }) => {
        try {
          await pb.collection<UserRecord>('users').create({
            name: name.trim(),
            email: email.trim(),
            password,
            passwordConfirm: password,
            phone: phone ? phone.trim() : undefined,
            level: 1,
            xp_month: 0,
            xp_total: 0,
            streak: 0,
          })
          await pb.collection<UserRecord>('users').authWithPassword(email.trim(), password)
        } catch (error) {
          const responseError = error as ClientResponseError
          if (
            responseError?.response?.data?.passwordConfirm &&
            !responseError.response.data.password
          ) {
            responseError.response.data.password = responseError.response.data.passwordConfirm
          }
          throw error
        }
      },
      logout: () => {
        try {
          void pb.realtime.unsubscribe()
        } catch {
          // ignore
        }
        pb.authStore.clear()
      },
      refreshUser: async () => {
        if (!pb.authStore.isValid) return
        const result = await pb.collection<UserRecord>('users').authRefresh()
        setUser(result.record)
      },
      requestPasswordReset: async (email: string) => {
        try {
          await pb.collection('users').requestPasswordReset(email.trim())
          return { success: true }
        } catch (error) {
          return { success: false, error }
        }
      },
    }),
    [user, loading],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth precisa estar dentro de AuthProvider')
  return value
}
