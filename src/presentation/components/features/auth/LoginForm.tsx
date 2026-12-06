'use client'

import { useState, FormEvent, useEffect, useRef } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useAuthStore } from '@/src/presentation/stores/authStore'
import { loginViaApiRoute } from '@/src/presentation/components/features/auth/utils/loginViaApiRoute'
import { lerCredenciaisLoginForm } from '@/src/presentation/components/features/auth/utils/lerCredenciaisLoginForm'
import { deslizarSaidaLoginApp } from '@/src/presentation/components/features/auth/utils/deslizarSaidaLoginApp'

function SpinnerLogin({ claro }: { claro?: boolean }) {
  return (
    <span
      className={`inline-block h-5 w-5 animate-spin rounded-full border-2 ${
        claro ? 'border-white border-t-transparent' : 'border-secondary border-t-transparent'
      }`}
      aria-hidden
    />
  )
}
import { extrairEmailLoginQuery } from '@/src/presentation/components/features/auth/utils/emailFromLoginQuery'
import { decodeInvitePayloadFromLoginSearch } from '@/src/presentation/components/features/auth/utils/inviteLoginPayload'
import { AuthEnvelopeIcon, AuthLockIcon } from '@/src/presentation/components/features/auth/components/auth-input-icons'
import { authFluid } from '@/src/presentation/components/features/auth/components/auth-input-fluid'
import { cn } from '@/src/shared/utils/cn'
import { HUB_PATH } from '@/src/shared/constants/hubRoutes'
import { fetchAccessTokenEscolherEmpresa } from '@/src/presentation/utils/escolherEmpresaApi'
import { entrarEmpresaGestorNaAba } from '@/src/presentation/gestor-pedidos/sessao/entrarEmpresaGestorNaAba'
import { lerSinalGestorDoBrowser, pathEscolherEmpresaKiosk } from '@/src/presentation/gestor-pedidos/sessao/pathsGestorSessao'
import { planearDestinoAposLogin } from '@/src/presentation/gestor-pedidos/sessao/planearDestinoAposLogin'
import { entrarEmpresaExpedicaoNaAba } from '@/src/presentation/expedicao/sessao/entrarEmpresaExpedicaoNaAba'
import { planearDestinoAposLoginExpedicao } from '@/src/presentation/expedicao/sessao/planearDestinoAposLoginExpedicao'
import { isSinalExpedicaoAppSearch, isSinalExpedicaoSearch } from '@/src/presentation/expedicao/sessao/sinalExpedicao'
import { lerUltimaEmpresaApp } from '@/src/presentation/expedicao/app/sessao/ultimaEmpresaAppStorage'
import { lerUltimaEmpresaKiosk } from '@/src/presentation/gestor-pedidos/kiosk/ultimaEmpresaKiosk'
import { estaNoAppJiffyFlow } from '@/src/presentation/gestor-pedidos/kiosk/isKioskGestorPedidos'
import { gravarEmpresasLoginFlow } from '@/src/presentation/gestor-pedidos/kiosk/empresasLoginFlow'
import { clearTabSession } from '@/src/shared/utils/tabSession'

type VarianteLogin = 'gestor' | 'app' | 'kiosk'

/**
 * Componente de formulário de login
 */
export function LoginForm({ variante = 'gestor' }: { variante?: VarianteLogin }) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const app = variante === 'app'
  const camposSolidos = app || variante === 'kiosk'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({})
  const [needsEmailConfirmation, setNeedsEmailConfirmation] = useState(false)
  const [resendLoading, setResendLoading] = useState(false)
  const [resendMessage, setResendMessage] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const enviandoRef = useRef(false)

  const { loginWithHubEmpresas, setLoading, setError, isLoading } = useAuthStore()
  const ocupado = enviando || isLoading

  useEffect(() => {
    lerSinalGestorDoBrowser()
  }, [])

  /** Convite por e-mail: `p` (base64url), ou legado `email` / `conviteId`. */
  useEffect(() => {
    const doPayload = decodeInvitePayloadFromLoginSearch(searchParams)
    if (doPayload?.email?.trim()) {
      setEmail(doPayload.email.trim())
      return
    }
    const daBusca = searchParams.get('email')
    if (daBusca?.trim()) {
      try {
        setEmail(decodeURIComponent(daBusca.trim()))
      } catch {
        setEmail(daBusca.trim())
      }
      return
    }
    if (typeof window !== 'undefined') {
      const recuperado = extrairEmailLoginQuery(window.location.search)
      if (recuperado) {
        setEmail(recuperado)
      }
    }
  }, [searchParams])

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    e.stopPropagation()
    if (enviandoRef.current) return

    const formEl = e.currentTarget
    const credenciais = lerCredenciaisLoginForm(formEl, { email, password })
    setEmail(credenciais.email)
    setPassword(credenciais.password)
    setErrors({})
    setError(null)
    setNeedsEmailConfirmation(false)
    setResendMessage(null)

    const newErrors: { email?: string; password?: string } = {}
    if (!credenciais.email) {
      newErrors.email = 'Email é obrigatório'
    }
    if (!credenciais.password) {
      newErrors.password = 'Senha é obrigatória'
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }

    enviandoRef.current = true
    setEnviando(true)
    setLoading(true)

    const soltar = () => {
      enviandoRef.current = false
      setEnviando(false)
      setLoading(false)
    }

    try {
      const resultado = await loginViaApiRoute(credenciais.email, credenciais.password)

      if (!resultado.ok) {
        if (resultado.needsEmailConfirmation) {
          setNeedsEmailConfirmation(true)
        }
        throw new Error(resultado.error)
      }

      loginWithHubEmpresas(resultado.auth, resultado.empresas)
      gravarEmpresasLoginFlow(resultado.empresas)
      if (app) await deslizarSaidaLoginApp(formEl)

      if (isSinalExpedicaoSearch(window.location.search)) {
        const superficie = isSinalExpedicaoAppSearch(window.location.search) ? 'app' : 'bancada'
        const ultimaApp = superficie === 'app' ? lerUltimaEmpresaApp() : null
        const userId = resultado.auth.getUser().getId()
        const destinoExpedicao = planearDestinoAposLoginExpedicao({
          empresas: resultado.empresas,
          superficie,
          ultimaEmpresaId:
            ultimaApp && (!ultimaApp.userId || ultimaApp.userId === userId)
              ? ultimaApp.empresaId
              : null,
        })
        if (destinoExpedicao.tipo === 'expedicao') {
          const token = await fetchAccessTokenEscolherEmpresa(
            destinoExpedicao.empresa.id,
            resultado.auth.getAccessToken()
          )
          window.location.assign(
            entrarEmpresaExpedicaoNaAba({
              accessToken: token,
              empresaNome: destinoExpedicao.empresa.nomeFantasia,
              empresaId: destinoExpedicao.empresa.id,
              superficie: destinoExpedicao.superficie,
              usuario: resultado.auth.getUser(),
            })
          )
          return
        }
        clearTabSession()
        await new Promise<void>(resolve => {
          window.setTimeout(resolve, 0)
        })
        window.location.assign(destinoExpedicao.path)
        return
      }

      const destino = planearDestinoAposLogin({
        empresas: resultado.empresas,
        sinalGestor: lerSinalGestorDoBrowser(),
        ultimaEmpresaId: lerUltimaEmpresaKiosk()?.empresaId,
      })
      if (destino.tipo === 'pedidos-gestor') {
        const token = await fetchAccessTokenEscolherEmpresa(
          destino.empresa.id,
          resultado.auth.getAccessToken()
        )
        window.location.assign(
          entrarEmpresaGestorNaAba({
            accessToken: token,
            empresaNome: destino.empresa.nomeFantasia,
            empresaId: destino.empresa.id,
          })
        )
        return
      }

      if (destino.tipo === 'escolher-empresa-kiosk') {
        clearTabSession()
        await new Promise<void>(resolve => {
          window.setTimeout(resolve, 0)
        })
        window.location.assign(destino.path)
        return
      }

      /** O .exe nunca abre Minhas Empresas — mesmo se o planner falhar. */
      if (estaNoAppJiffyFlow()) {
        clearTabSession()
        window.location.assign(pathEscolherEmpresaKiosk())
        return
      }

      router.replace(destino.path || HUB_PATH)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erro ao fazer login'
      setError(message)
      setErrors({ email: message })
      soltar()
    }
  }

  const handleResendConfirmation = async () => {
    if (!email.trim()) return
    setResendLoading(true)
    setResendMessage(null)
    try {
      const res = await fetch('/api/auth/usuario/reenviar-confirmacao', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: email.trim() }),
      })
      if (res.ok) {
        setResendMessage(
          'Se o e-mail estiver cadastrado e pendente de confirmação, um novo link foi enviado.'
        )
      } else {
        const data = (await res.json().catch(() => ({}))) as { error?: string }
        setResendMessage(data.error || 'Não foi possível reenviar o e-mail.')
      }
    } finally {
      setResendLoading(false)
    }
  }

  if (camposSolidos) {
    return (
      <form noValidate onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-sm font-semibold text-zinc-700" htmlFor="login-app-email">
            E-mail
          </label>
          <input
            id="login-app-email"
            name="email"
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            onInput={e => setEmail(e.currentTarget.value)}
            placeholder="seu@email.com"
            readOnly={ocupado}
            autoComplete="email"
            inputMode="email"
            className={cn(
              'h-12 w-full rounded-xl bg-white px-4 text-base text-zinc-900 ring-1 ring-black/[0.08] outline-none placeholder:text-zinc-400 focus:ring-2 focus:ring-secondary',
              errors.email ? 'ring-red-400' : '',
              ocupado ? 'opacity-70' : ''
            )}
          />
          {errors.email ? <p className="mt-1.5 text-sm text-red-600">{errors.email}</p> : null}
          {needsEmailConfirmation ? (
            <div className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-950">
              <p className="mb-2">Confirme seu e-mail para continuar.</p>
              <button
                type="button"
                onClick={() => void handleResendConfirmation()}
                disabled={resendLoading || !email.trim()}
                className="h-10 w-full rounded-xl bg-amber-700 text-sm font-semibold text-white disabled:opacity-50"
              >
                {resendLoading ? 'Enviando…' : 'Reenviar e-mail'}
              </button>
              {resendMessage ? <p className="mt-2 text-xs">{resendMessage}</p> : null}
            </div>
          ) : null}
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-semibold text-zinc-700" htmlFor="login-app-senha">
            Senha
          </label>
          <div className="relative">
            <input
              id="login-app-senha"
              name="password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={e => setPassword(e.target.value)}
              onInput={e => setPassword(e.currentTarget.value)}
              placeholder="Senha da loja"
              readOnly={ocupado}
              autoComplete="current-password"
              className={cn(
                'h-12 w-full rounded-xl bg-white px-4 pr-12 text-base text-zinc-900 ring-1 ring-black/[0.08] outline-none placeholder:text-zinc-400 focus:ring-2 focus:ring-secondary',
                errors.password ? 'ring-red-400' : '',
                ocupado ? 'opacity-70' : ''
              )}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              disabled={ocupado}
              className="absolute inset-y-0 right-0 px-3 text-sm font-semibold text-zinc-500"
            >
              {showPassword ? 'Ocultar' : 'Ver'}
            </button>
          </div>
          {errors.password ? <p className="mt-1.5 text-sm text-red-600">{errors.password}</p> : null}
        </div>

        <button
          type="submit"
          disabled={ocupado}
          className="inline-flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-secondary text-base font-semibold text-white disabled:opacity-70"
        >
          {ocupado ? (
            <>
              <SpinnerLogin claro />
              Entrando…
            </>
          ) : (
            'Entrar'
          )}
        </button>

        <p className="pt-2 text-center">
          <Link
            href={app ? '/esqueci-senha?expedicao&app' : '/esqueci-senha?gestor'}
            className="text-sm font-semibold text-secondary"
          >
            Esqueceu a senha?
          </Link>
        </p>
      </form>
    )
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 [@media(max-height:720px)]:space-y-2 [@media(max-height:640px)]:space-y-1.5"
    >
      {/* Campo E-mail com ícone de envelope */}
      <div>
        <label className={authFluid.label}>E-mail</label>
        <div className="relative">
          <div className={authFluid.iconLeft}>
            <AuthEnvelopeIcon className={authFluid.iconSvg} />
          </div>
          <input
            name="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="seu@email.com"
            disabled={ocupado}
            autoComplete="email"
            className={cn(
              authFluid.shell,
              authFluid.textAndPy,
              authFluid.padIconField,
              errors.email ? 'border-error' : '',
              ocupado ? 'cursor-not-allowed opacity-50' : ''
            )}
          />
        </div>
        {errors.email && (
          <p className="mt-1 text-sm text-error">{errors.email}</p>
        )}
        {needsEmailConfirmation && (
          <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">
            <p className="mb-2">Confirme seu e-mail para continuar.</p>
            <button
              type="button"
              onClick={() => void handleResendConfirmation()}
              disabled={resendLoading || !email.trim()}
              className="w-full py-2 rounded-lg font-semibold text-white bg-amber-700 hover:bg-amber-800 disabled:opacity-50 text-xs sm:text-sm"
            >
              {resendLoading ? 'Enviando…' : 'Reenviar e-mail de confirmação'}
            </button>
            {resendMessage ? <p className="mt-2 text-xs text-amber-900">{resendMessage}</p> : null}
          </div>
        )}
      </div>

      {/* Campo Senha com ícone de cadeado e toggle de visibilidade */}
      <div>
        <label className={authFluid.label}>Senha</label>
        <div className="relative">
          <div className={authFluid.iconLeft}>
            <AuthLockIcon className={authFluid.iconSvg} />
          </div>
          <input
            name="password"
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            disabled={ocupado}
            autoComplete="current-password"
            className={cn(
              authFluid.shell,
              authFluid.textAndPy,
              authFluid.padPwdField,
              errors.password ? 'border-error' : '',
              ocupado ? 'cursor-not-allowed opacity-50' : ''
            )}
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className={cn(
              authFluid.eyeBtn,
              'hover:text-gray-700',
              ocupado && 'cursor-not-allowed opacity-50'
            )}
            disabled={ocupado}
          >
            {showPassword ? (
              <svg
                className={authFluid.eyeIcon}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.29 3.29m0 0L3 3m3.29 3.29L3 3"
                />
              </svg>
            ) : (
              <svg
                className={authFluid.eyeIcon}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                />
              </svg>
            )}
          </button>
        </div>
        {errors.password && (
          <p className="mt-1 text-sm text-error">{errors.password}</p>
        )}
      </div>

      {/* Botão Acessar - roxo vibrante */}
      <button
        type="submit"
        disabled={ocupado}
        className="w-full py-2 px-4 bg-[var(--color-secondary)] hover:bg-[var(--color-alternate)] text-white font-semibold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        style={{
          backgroundColor: 'var(--color-secondary)',
        }}
      >
        {ocupado ? (
          <>
            <svg
              className="animate-spin h-5 w-5 text-white"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
            Carregando...
          </>
        ) : (
          'Acessar'
        )}
      </button>

      <div className="space-y-1 text-center">
        <Link
          href="/esqueci-senha"
          className="block w-full text-sm text-[var(--color-secondary)] hover:text-[var(--color-alternate)] transition-colors disabled:opacity-50"
          style={{ color: 'var(--color-secondary)' }}
        >
          Esqueceu sua senha?
        </Link>
        <p className="text-sm text-gray-700">
          Não tem conta?{' '}
          <Link href="/registro" className="font-semibold text-[var(--color-secondary)] underline">
            Criar conta
          </Link>
        </p>
      </div>
    </form>
  )
}

