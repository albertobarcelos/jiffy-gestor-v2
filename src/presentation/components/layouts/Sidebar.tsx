'use client'

import { useState, useCallback, useEffect, useMemo } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useAuthStore } from '@/src/presentation/stores/authStore'
import { useQueryClient } from '@tanstack/react-query'
import { usePrefetch } from '@/src/presentation/hooks/usePrefetch'
import { useAcessoFiscal } from '@/src/presentation/hooks/useAcessoFiscal'
import { useGestaoPath } from '@/src/presentation/hooks/useGestaoPath'
import { matchesModulePath } from '@/src/shared/utils/gestaoRoutes'
import { urlLoginDaSessaoAtual } from '@/src/presentation/gestor-pedidos/sessao/pathsGestorSessao'

/**
 * Sidebar do dashboard
 * Otimizado com prefetching agressivo de dados
 */
export function Sidebar() {
  const [isCompact, setIsCompact] = useState(false)
  const [expandedMenus, setExpandedMenus] = useState<Set<string>>(new Set())
  const pathname = usePathname()
  const router = useRouter()
  const { logout } = useAuthStore()
  const queryClient = useQueryClient()
  const temAcessoFiscal = useAcessoFiscal()
  const { toGestao } = useGestaoPath()
  // const { prefetchRoute } = usePrefetch() // prefetchRoute não existe mais

  useEffect(() => {
    if (
      pathname === '/relatorios-vendas' ||
      pathname?.startsWith('/relatorios-vendas/') ||
      pathname === '/relatorios-produtos-vendidos' ||
      pathname?.startsWith('/relatorios-produtos-vendidos/') ||
      pathname === '/vendas/relatorio-entregas' ||
      pathname?.startsWith('/vendas/relatorio-entregas/')
    ) {
      setExpandedMenus(prev => {
        const next = new Set(prev)
        next.add('Relatórios')
        return next
      })
    }
  }, [pathname])

  // Prefetch agressivo das rotas mais acessadas na inicialização
  useEffect(() => {
    const routesToPrefetch = [
      '/grupos-complementos',
      '/complementos',
      '/cardapio',
      '/produtos',
      '/grupos-produtos',
      '/impressoras',
      '/menus',
      '/estoque',
    ]
    
    // Prefetch com delay para não bloquear a renderização inicial
    const timer = setTimeout(() => {
      routesToPrefetch.forEach((route) => {
        router.prefetch(route)
        // prefetchRoute(route)
      })
    }, 100)

    return () => clearTimeout(timer)
  }, [router])

  // Prefetch de rota E dados ao hover
  const handleLinkHover = useCallback(
    (path: string) => {
      if (path && path !== '#') {
        // Prefetch da rota do Next.js
        router.prefetch(path)
        // Prefetch dos dados do React Query
        // prefetchRoute(path)
      }
    },
    [router]
  )

  const toggleMenu = useCallback(
    (menuName: string) => {
      const newExpanded = new Set(expandedMenus)
      if (newExpanded.has(menuName)) {
        newExpanded.delete(menuName)
      } else {
        newExpanded.add(menuName)
        // Quando expandir "Cadastros", prefetch das rotas mais acessadas
        if (menuName === 'Cadastros') {
          // prefetchRoute('/grupos-complementos')
          // prefetchRoute('/complementos')
          // prefetchRoute('/produtos')
          // prefetchRoute('/grupos-produtos')
        }
      }
      setExpandedMenus(newExpanded)
    },
    [expandedMenus]
  )

  const menuItems = useMemo(() => {
    const items = [
      { name: 'Dashboard', path: '/dashboard', icon: '🏠' },
      {
        name: 'Cadastros',
        path: '#',
        icon: '📋',
        children: [
          { name: 'Produtos', path: '/produtos', icon: '🛍️' },
          { name: 'Categorias', path: '/grupos-produtos', icon: '📦' },
          { name: 'Grupo Complementos', path: '/grupos-complementos', icon: '📋' },
          { name: 'Complementos', path: '/complementos', icon: '➕' },
          { name: 'Impressoras', path: '/impressoras', icon: '🖨️' },
        ],
      },
      { name: 'Cardápio', path: '/cardapio', icon: '📖' },
      {
        name: 'Pessoas',
        path: '#',
        icon: '👥',
        children: [
          { name: 'Perfis PDV', path: '/perfis-usuarios-pdv', icon: '👥' },
          { name: 'Usuários PDV', path: '/usuarios', icon: '👤' },
          { name: 'Entregadores', path: '/entregadores', icon: '🛵' },
          { name: 'Pessoas', path: '/pessoas', icon: '🗂️' },
          { name: 'Clientes', path: '/clientes', icon: '👥' },
          { name: 'Fornecedores', path: '/fornecedores', icon: '🚚' },
        ],
      },
      { name: 'Estoque', path: '/estoque', icon: '📦' },
      { name: 'Pedidos e Clientes', path: '/pedidos', icon: '📄' },
      { name: 'Portal do Contador', path: '/portal-contador', icon: '📊' },
      {
        name: 'Relatórios',
        path: '#',
        icon: '📊',
        children: [
          { name: 'Vendas PDV', path: '/relatorios-vendas', icon: '📄' },
          { name: 'Produtos vendidos', path: '/relatorios-produtos-vendidos', icon: '🛒' },
          { name: 'Entregas', path: '/vendas/relatorio-entregas', icon: '🛵' },
        ],
      },
      { name: 'Configurações', path: '/configuracoes/empresa', icon: '⚙️' },
    ]

    if (!temAcessoFiscal) {
      return items.filter(item => item.path !== '/portal-contador')
    }
    return items
  }, [temAcessoFiscal])

  const isMenuActive = (item: typeof menuItems[0]) => {
    if (item.path === '/cardapio') {
      return (
        matchesModulePath(pathname ?? '', '/cardapio') ||
        matchesModulePath(pathname ?? '', '/menus')
      )
    }
    if (item.path !== '#') {
      return matchesModulePath(pathname ?? '', item.path)
    }
    if (item.children) {
      return item.children.some(child => matchesModulePath(pathname ?? '', child.path))
    }
    return false
  }

  const isChildActive = (childPath: string) => matchesModulePath(pathname ?? '', childPath)

  return (
    <div
      className={`h-full bg-alternate transition-all duration-300 ${
        isCompact ? 'w-[100px]' : 'w-[250px]'
      }`}
    >
      <div className="h-full flex flex-col">
        {/* Logo */}
        {!isCompact && (
          <div className="p-4 pt-6 flex justify-center">
            <div className="relative w-[220px] h-[65px]">
              <Image
                src="/images/jiffy-head.png"
                alt="Jiffy"
                fill
                sizes="220px"
                className="object-contain"
                priority
              />
            </div>
          </div>
        )}

        {/* Botão de compactar */}
        <div className="flex justify-end pr-2">
          <button
            onClick={() => setIsCompact(!isCompact)}
            className="w-[35px] h-[48px] bg-alternate rounded-tl-[15px] rounded-bl-[15px] flex items-center justify-center hover:bg-alternate/90 transition-colors"
          >
            <span className="text-info text-xl">
              {isCompact ? '→' : '←'}
            </span>
          </button>
        </div>

        {/* Menu items */}
        <nav className="flex-1 overflow-y-auto py-4">
          <ul className="space-y-2 px-2">
            {menuItems.map((item) => {
              const isActive = isMenuActive(item)
              const isExpanded = expandedMenus.has(item.name)

              if (item.children) {
                // Menu expandável
                return (
                  <li key={item.name}>
                    <div>
                      <button
                        onClick={() => !isCompact && toggleMenu(item.name)}
                        className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                          isActive
                            ? 'bg-info/20 text-info font-semibold'
                            : 'text-info/80 hover:bg-info/10'
                        }`}
                      >
                        <span className="text-xl">{item.icon}</span>
                        {!isCompact && (
                          <>
                            <span className="flex-1 text-left">{item.name}</span>
                            <span className={`transition-transform ${isExpanded ? 'rotate-180' : ''}`}>
                              ▼
                            </span>
                          </>
                        )}
                      </button>
                      {!isCompact && isExpanded && (
                        <ul className="pl-4 mt-1 space-y-1">
                          {item.children.map((child) => {
                            const childActive = isChildActive(child.path)
                            return (
                              <li key={child.path}>
                                <Link
                                  href={toGestao(child.path)}
                                  onMouseEnter={() => handleLinkHover(child.path)}
                                  prefetch={true}
                                  className={`flex items-center gap-3 px-4 py-2 rounded-lg transition-colors ${
                                    childActive
                                      ? 'bg-info/20 text-info font-semibold'
                                      : 'text-info/60 hover:bg-info/10'
                                  }`}
                                >
                                  <span className="text-lg">{child.icon}</span>
                                  <span>{child.name}</span>
                                </Link>
                              </li>
                            )
                          })}
                        </ul>
                      )}
                    </div>
                  </li>
                )
              }

              // Menu item simples
              return (
                <li key={item.path}>
                  <Link
                    href={toGestao(item.path)}
                    onMouseEnter={() => handleLinkHover(item.path)}
                    prefetch={true}
                    className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                      isActive
                        ? 'bg-info/20 text-info font-semibold'
                        : 'text-info/80 hover:bg-info/10'
                    }`}
                    title={item.name === 'Configurações' ? item.name : undefined}
                  >
                    <span className="text-xl">{item.icon}</span>
                    {!isCompact && item.name !== 'Configurações' && <span>{item.name}</span>}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>

        {/* Logout */}
        <div className="p-4 border-t border-info/20">
          <button
            onClick={async () => {
              try {
                queryClient.clear()
                await logout()
              } catch (e) {
                console.error('Sidebar: erro ao sair da conta', e)
              }
              window.location.assign(urlLoginDaSessaoAtual())
            }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-info/80 hover:bg-info/10 transition-colors ${
              isCompact ? 'justify-center' : ''
            }`}
          >
            <span className="text-xl">🚪</span>
            {!isCompact && <span>Logout</span>}
          </button>
        </div>
      </div>
    </div>
  )
}

