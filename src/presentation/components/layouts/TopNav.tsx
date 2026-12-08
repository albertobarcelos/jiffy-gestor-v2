'use client'

import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import type { ReactNode } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useAuthStore } from '@/src/presentation/stores/authStore'
import { disconnectEmpresaTab } from '@/src/presentation/utils/disconnectEmpresaTab'
import { urlLoginDaSessaoAtual } from '@/src/presentation/gestor-pedidos/sessao/pathsGestorSessao'
import { useEmpresaUrlSync } from '@/src/presentation/hooks/useEmpresaUrlSync'
import { EmpresaSwitcherTopNav } from './EmpresaSwitcherTopNav'
import { useQueryClient } from '@tanstack/react-query'
import { MdDashboard, MdPointOfSale, MdAssessment, MdSettings, MdLogout, MdExpandMore, MdChevronRight, MdMenu, MdClose, MdDeliveryDining, MdApps, MdMoreHoriz } from 'react-icons/md'
import { 
  MdInventory2, 
  MdShoppingBag, 
  MdPeople, 
  MdPerson, 
  MdGroup, 
  MdCategory,
  MdAddCircle,
  MdReceipt,
  MdTableBar,
  MdAccountBalance,
  MdHistory,
  MdPercent,
  MdAnalytics,
  MdMenuBook,
  MdPrint,
  MdLocalShipping,
  MdContacts,
} from 'react-icons/md'
import type { IconType } from 'react-icons'
import { useAcessoFiscal } from '@/src/presentation/hooks/useAcessoFiscal'
import { useGestaoPath } from '@/src/presentation/hooks/useGestaoPath'
import { useDeliveryGestorConfigStatus } from '@/src/presentation/hooks/useDeliveryGestorConfigStatus'
import { EmpresaDeliveryPendenteGestorModal } from '@/src/presentation/components/features/delivery/EmpresaDeliveryPendenteGestorModal'
import { matchesModulePath } from '@/src/shared/utils/gestaoRoutes'
import { isConfiguracoesModulePath } from '@/src/shared/constants/configuracoesRoutes'
import { useTopNavOverflow } from '@/src/presentation/hooks/useTopNavOverflow'

const NAV_ITEM_CLASS =
  'flex min-w-max shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-1.5 py-2 text-xs font-medium transition-all duration-200 xl:px-2 xl:text-sm 2xl:gap-1.5 2xl:px-3'

const MENU_ICON_PARENT =
  'inline-flex h-5 w-5 shrink-0 items-center justify-center [&>svg]:h-5 [&>svg]:w-5'
const MENU_ICON_CHILD =
  'inline-flex h-4 w-4 shrink-0 items-center justify-center [&>svg]:h-4 [&>svg]:w-4'

function renderNavIcon(
  item: { icon?: IconType; renderIcon?: () => ReactNode },
  slotClass: string
): ReactNode {
  if (item.renderIcon) {
    return <span className={slotClass}>{item.renderIcon()}</span>
  }
  if (item.icon) {
    const Icon = item.icon
    return (
      <span className={slotClass}>
        <Icon aria-hidden />
      </span>
    )
  }
  return null
}

/**
 * Navegação superior minimalista e clean
 * Design inspirado em sistemas POS modernos
 */
export function TopNav() {
  const [expandedMenus, setExpandedMenus] = useState<Set<string>>(new Set())
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [empresaDeliveryPendenteOpen, setEmpresaDeliveryPendenteOpen] = useState(false)
  const pathname = usePathname()
  const router = useRouter()
  const { logoutTenant, logout, getUser } = useAuthStore()
  const queryClient = useQueryClient()
  const menuRef = useRef<HTMLDivElement>(null)
  const notificationsRef = useRef<HTMLDivElement>(null)

  useEmpresaUrlSync()
  const temAcessoFiscal = useAcessoFiscal()
  const { toGestao } = useGestaoPath()
  const deliveryGestorConfig = useDeliveryGestorConfigStatus()

  // Estado para controlar hidratação (evita hydration mismatch)
  const [isHydrated, setIsHydrated] = useState(false)
  
  // Obter dados do usuário
  const user = getUser()

  // Marcar como hidratado apenas no cliente
  useEffect(() => {
    setIsHydrated(true)
  }, [])

  // Prefetch agressivo das rotas mais acessadas na inicialização
  useEffect(() => {
    const routesToPrefetch = [
      '/cardapio',
      '/produtos',
      '/grupos-produtos',
      '/grupos-complementos',
      '/complementos',
      '/impressoras',
      '/taxas',
      '/menus',
      '/estoque',
      '/pedidos',
    ]
    
    // Prefetch com delay para não bloquear a renderização inicial
    const timer = setTimeout(() => {
      routesToPrefetch.forEach((route) => {
        router.prefetch(toGestao(route))
      })
    }, 100)

    return () => clearTimeout(timer)
  }, [router, toGestao])

  // Prefetch de rota ao hover
  const handleLinkHover = useCallback(
    (path: string) => {
      if (path && path !== '#') {
        router.prefetch(path)
      }
    },
    [router]
  )

  // Fechar dropdown ao clicar fora (somente desktop; mobile usa drawer)
  useEffect(() => {
    if (isMobileMenuOpen) return

    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setExpandedMenus(new Set())
      }
      if (
        notificationsRef.current &&
        !notificationsRef.current.contains(event.target as Node)
      ) {
        setNotificationsOpen(false)
      }
    }

    if (expandedMenus.size > 0 || notificationsOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [expandedMenus, isMobileMenuOpen, notificationsOpen])

  // Fechar dropdown ao mudar de rota
  useEffect(() => {
    setExpandedMenus(new Set())
    setNotificationsOpen(false)
  }, [pathname])

  const toggleMenu = useCallback(
    (menuName: string) => {
      const newExpanded = new Set(expandedMenus)
      if (newExpanded.has(menuName)) {
        newExpanded.delete(menuName)
      } else {
        // Fechar outros menus ao abrir um novo
        newExpanded.clear()
        newExpanded.add(menuName)
      }
      setExpandedMenus(newExpanded)
    },
    [expandedMenus]
  )

  type ChildMenuItem = {
    name: string
    path: string
    icon?: IconType
    renderIcon?: () => ReactNode
  }
  type MenuItem = {
    name: string
    path: string
    icon?: IconType
    renderIcon?: () => ReactNode
    children?: ChildMenuItem[]
  }

  const menuItems: MenuItem[] = useMemo(() => {
    const cadastrosChildren: ChildMenuItem[] = [
      { name: 'Produtos', path: '/produtos', icon: MdShoppingBag },
      { name: 'Categorias', path: '/grupos-produtos', icon: MdCategory },
      { name: 'Grupo de Complementos', path: '/grupos-complementos', icon: MdCategory },
      { name: 'Complementos', path: '/complementos', icon: MdAddCircle },
      { name: 'Impressoras', path: '/impressoras', icon: MdPrint },
    ]

    const items: MenuItem[] = [
      {
        name: 'Dashboard',
        path: '/dashboard',
        icon: MdDashboard,
      },
      {
        name: 'Cadastros',
        path: '#',
        icon: MdInventory2,
        children: cadastrosChildren,
      },
      {
        name: 'Cardápio',
        path: '/cardapio',
        icon: MdMenuBook,
      },
      {
        name: 'Pessoas',
        path: '#',
        icon: MdPeople,
        children: [
          { name: 'Perfis PDV', path: '/perfis-usuarios-pdv', icon: MdGroup },
          { name: 'Usuários PDV', path: '/usuarios', icon: MdPerson },
          { name: 'Entregadores', path: '/entregadores', icon: MdDeliveryDining },
          { name: 'Pessoas', path: '/pessoas', icon: MdContacts },
          { name: 'Clientes', path: '/clientes', icon: MdPeople },
          { name: 'Fornecedores', path: '/fornecedores', icon: MdLocalShipping },
        ],
      },
      {
        name: 'Vendas',
        path: '#',
        icon: MdPointOfSale,
        children: [
          { name: 'Pedidos e Clientes', path: '/pedidos', icon: MdReceipt },
          { name: 'Mesas Abertas', path: '/vendas/abertas', icon: MdTableBar },
          { name: 'Relatório de Vendas', path: '/relatorios-vendas', icon: MdAssessment },
          { name: 'Relatório de Produtos', path: '/relatorios-produtos-vendidos', icon: MdAnalytics },
          { name: 'Relatório de Entregas', path: '/vendas/relatorio-entregas', icon: MdDeliveryDining },
          { name: 'Hist. Fechamentos', path: '/historico-fechamento', icon: MdHistory },
          { name: 'Comissões', path: '/vendas/comissoes', icon: MdPercent },
        ],
      },
      { name: 'Portal do Contador', path: '/portal-contador', icon: MdAccountBalance },
      { name: 'Configurações', path: '/configuracoes/empresa', icon: MdSettings },
    ]

    if (!temAcessoFiscal) {
      return items.filter(item => item.path !== '/portal-contador')
    }
    return items
  }, [temAcessoFiscal])

  const itensMenuDesktop = useMemo(
    () => menuItems.filter(item => item.name !== 'Configurações'),
    [menuItems]
  )
  const { containerRef, faixaMedicaoRef, maisMedicaoRef, visiveis, pronto } =
    useTopNavOverflow(itensMenuDesktop.length)
  const itensVisiveis = itensMenuDesktop.slice(0, visiveis)
  const itensOverflow = itensMenuDesktop.slice(visiveis)

  const isMenuActive = (item: typeof menuItems[0]) => {
    if (item.path === '/configuracoes/empresa') {
      return isConfiguracoesModulePath(pathname ?? '')
    }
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

  const classeItemDesktop = (ativo: boolean) =>
    `${NAV_ITEM_CLASS} ${
      ativo ? 'bg-gray-100 text-gray-900' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
    }`

  const renderConteudoItem = (item: MenuItem, expandido = false) => (
    <>
      {renderNavIcon(item, MENU_ICON_PARENT)}
      <span className="shrink-0 whitespace-nowrap">{item.name}</span>
      {item.children ? (
        <MdExpandMore
          className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
            expandido ? 'rotate-180' : ''
          }`}
          aria-hidden
        />
      ) : null}
    </>
  )

  const renderSubmenuDesktop = (item: MenuItem) => {
    if (!item.children || !expandedMenus.has(item.name)) {
      return null
    }
    return (
      <div className="absolute top-full left-0 z-50 mt-1 w-56 rounded-lg border border-gray-200 bg-white py-2 shadow-lg">
        {item.children.map(child => {
          const renderedChildIcon = renderNavIcon(child, MENU_ICON_CHILD)
          const childIsActive = isChildActive(child.path)
          return (
            <Link
              key={`${child.name}-${child.path}`}
              href={toGestao(child.path)}
              onMouseEnter={() => handleLinkHover(child.path)}
              onClick={() => setExpandedMenus(new Set())}
              prefetch={true}
              className={`flex items-center gap-3 px-4 py-2.5 text-sm transition-colors ${
                childIsActive
                  ? 'bg-gray-50 text-gray-900 font-medium'
                  : 'text-gray-700 hover:bg-gray-50'
              }`}
            >
              {renderedChildIcon}
              <span>{child.name}</span>
              {childIsActive && (
                <MdChevronRight className="ml-auto h-4 w-4 text-gray-400" />
              )}
            </Link>
          )
        })}
      </div>
    )
  }

  const renderItemDesktop = (item: MenuItem) => {
    const isActive = isMenuActive(item)
    const itemClass = classeItemDesktop(isActive)

    if (item.children) {
      return (
        <div key={item.name} className="relative shrink-0">
          <button
            type="button"
            onClick={() => toggleMenu(item.name)}
            className={itemClass}
            title={item.name}
            aria-label={item.name}
          >
            {renderConteudoItem(item, expandedMenus.has(item.name))}
          </button>
          {renderSubmenuDesktop(item)}
        </div>
      )
    }

    return (
      <Link
        key={item.path}
        href={toGestao(item.path)}
        onMouseEnter={() => handleLinkHover(item.path)}
        prefetch={true}
        title={item.name}
        aria-label={item.name}
        className={itemClass}
      >
        {renderConteudoItem(item)}
      </Link>
    )
  }

  const closeSubmenus = useCallback(() => setExpandedMenus(new Set()), [])

  const closeMobileMenu = useCallback(() => {
    setIsMobileMenuOpen(false)
    closeSubmenus()
  }, [closeSubmenus])

  const handleMobileNavigate = useCallback(
    (path: string) => {
      closeSubmenus()
      setIsMobileMenuOpen(false)
      setTimeout(() => {
        router.push(toGestao(path))
      }, 80)
    },
    [closeSubmenus, router, toGestao]
  )

  const handleMobileChildNavigate = useCallback(
    (child: ChildMenuItem) => {
      handleMobileNavigate(child.path)
    },
    [handleMobileNavigate]
  )

  const handleVoltarPortal = useCallback(async () => {
    await disconnectEmpresaTab({ queryClient, logoutTenant, logout })
  }, [queryClient, logoutTenant, logout])

  const handleLogout = useCallback(async () => {
    try {
      queryClient.clear()
      await logout()
    } catch (e) {
      console.error('TopNav: erro ao sair da conta', e)
    }
    window.location.assign(urlLoginDaSessaoAtual())
  }, [queryClient, logout])

  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [isMobileMenuOpen])

  useEffect(() => {
    setIsMobileMenuOpen(false)
  }, [pathname])

  const MobileMenuSection = (
    <div className="fixed inset-0 z-50 lg:hidden">
      <div
        className="absolute inset-0 bg-black/40"
        onClick={closeMobileMenu}
      />
      <div className="absolute inset-y-0 left-0 w-11/12 max-w-xs bg-white shadow-xl p-5 overflow-y-auto flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="relative w-14 h-14">
              <Image
                src="/images/jiffy-100x100.gif"
                alt="Jiffy"
                fill
                sizes="50px"
                className="object-contain"
              />
            </div>
            <span className="text-base font-semibold text-gray-900">Menu</span>
          </div>
          <button
            type="button"
            onClick={closeMobileMenu}
            className="p-2 rounded-full hover:bg-gray-100 text-gray-600"
          >
            <MdClose className="w-5 h-5" />
          </button>
        </div>
        <div className="flex flex-col gap-2">
          {menuItems.map((item) => {
            const isActive = isMenuActive(item)
            const renderedIcon = renderNavIcon(item, MENU_ICON_PARENT)

            if (item.children) {
              return (
                <div key={item.name} className="flex flex-col">
                  <button
                    type="button"
                    onClick={() => toggleMenu(item.name)}
                    className={`flex items-center justify-between px-4 py-2 rounded-lg text-sm font-medium ${
                      isActive ? 'bg-gray-100 text-gray-900' : 'text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      {renderedIcon}
                      {item.name}
                    </span>
                    <MdExpandMore
                      className={`w-4 h-4 transition-transform ${
                        expandedMenus.has(item.name) ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {expandedMenus.has(item.name) && (
                    <div className="pl-6 py-2 flex flex-col gap-1">
                      {item.children.map((child) => {
                        const renderedChildIcon = renderNavIcon(child, MENU_ICON_CHILD)
                        const activeChild = isChildActive(child.path)
                        return (
                          <button
                            key={`${child.name}-${child.path}`}
                            type="button"
                            onClick={() => handleMobileChildNavigate(child)}
                            className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-left ${
                              activeChild
                                ? 'bg-primary/10 text-primary font-semibold'
                                : 'text-gray-600 hover:bg-gray-50'
                            }`}
                          >
                            {renderedChildIcon}
                            <span>{child.name}</span>
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            }

            return (
              <button
                key={item.path}
                type="button"
                onClick={() => handleMobileNavigate(item.path)}
                className={`flex items-center gap-3 px-4 py-2 rounded-lg text-sm font-medium text-left ${
                  isActive ? 'bg-gray-100 text-gray-900' : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                {renderedIcon}
                {item.name}
              </button>
            )
          })}

          <EmpresaSwitcherTopNav variant="mobile" />
        </div>

        <div className="mt-auto border-t border-gray-200 pt-4 flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-gray-900">
              {isHydrated ? user?.getName() || user?.getEmail() || 'Usuário' : 'Usuário'}
            </p>
            <p className="text-xs text-gray-500">
              {isHydrated && user?.getEmail() ? user.getEmail() : 'Admin'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleVoltarPortal()}
            className="shrink-0 p-2.5 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors"
            title="Meu Jiffy"
            aria-label="Ir para Meu Jiffy"
          >
            <MdApps className="w-6 h-6" />
          </button>
          {/* Logout no drawer: no desktop (`lg+`) as ações ficam na barra */}
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="shrink-0 p-2.5 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors"
            aria-label="Sair da conta"
          >
            <MdLogout className="w-6 h-6" />
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <nav className="relative z-40 h-16 shrink-0 bg-white border-b border-gray-200 shadow-sm">
      <div className="flex h-full min-w-0 w-full flex-nowrap items-center gap-2 px-3 sm:px-4">
        <div className="shrink-0">
          <Link href={toGestao('/dashboard')} className="flex items-center">
            <div className="relative h-10 w-10 sm:h-12 sm:w-12 2xl:h-14 2xl:w-16">
              <Image
                src="/images/jiffy-100x100.gif"
                alt="Jiffy"
                fill
                sizes="(max-width: 640px) 40px, (max-width: 1536px) 48px, 64px"
                className="object-contain"
                priority
              />
            </div>
          </Link>
        </div>

        <div ref={menuRef} className="hidden min-w-0 flex-1 items-center lg:flex">
          <div ref={containerRef} className="relative min-w-0 w-full">
            <div
              ref={faixaMedicaoRef}
              className="pointer-events-none invisible absolute left-0 top-0 flex items-center gap-0.5 xl:gap-1"
              aria-hidden
            >
              {itensMenuDesktop.map(item => (
                <span key={`medicao-${item.name}`} className={NAV_ITEM_CLASS}>
                  {renderConteudoItem(item)}
                </span>
              ))}
            </div>
            <span
              ref={maisMedicaoRef}
              className={`${NAV_ITEM_CLASS} pointer-events-none invisible absolute`}
              aria-hidden
            >
              <MdMoreHoriz className="h-5 w-5 shrink-0" />
              <span className="shrink-0 whitespace-nowrap">Mais</span>
              <MdExpandMore className="h-4 w-4 shrink-0" />
            </span>

            <div className="flex items-center gap-0.5 xl:gap-1">
              {pronto ? itensVisiveis.map(item => renderItemDesktop(item)) : null}
              {pronto && itensOverflow.length > 0 ? (
                <div className="relative shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleMenu('__mais')}
                    className={classeItemDesktop(itensOverflow.some(item => isMenuActive(item)))}
                    title="Mais"
                    aria-label="Mais itens de menu"
                    aria-expanded={expandedMenus.has('__mais')}
                  >
                    <MdMoreHoriz className="h-5 w-5 shrink-0" aria-hidden />
                    <span className="shrink-0 whitespace-nowrap">Mais</span>
                    <MdExpandMore
                      className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
                        expandedMenus.has('__mais') ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {expandedMenus.has('__mais') ? (
                    <div className="absolute top-full right-0 z-50 mt-1 max-h-[min(24rem,70vh)] w-64 overflow-y-auto rounded-lg border border-gray-200 bg-white py-2 shadow-lg">
                      {itensOverflow.map(item => {
                        if (item.children) {
                          return (
                            <div key={item.name} className="py-1">
                              <p className="px-4 py-1.5 text-xs font-semibold uppercase tracking-wide text-gray-400">
                                {item.name}
                              </p>
                              {item.children.map(child => {
                                const childIsActive = isChildActive(child.path)
                                return (
                                  <Link
                                    key={`${child.name}-${child.path}`}
                                    href={toGestao(child.path)}
                                    onMouseEnter={() => handleLinkHover(child.path)}
                                    onClick={() => setExpandedMenus(new Set())}
                                    prefetch={true}
                                    className={`flex items-center gap-3 px-4 py-2 text-sm transition-colors ${
                                      childIsActive
                                        ? 'bg-gray-50 text-gray-900 font-medium'
                                        : 'text-gray-700 hover:bg-gray-50'
                                    }`}
                                  >
                                    {renderNavIcon(child, MENU_ICON_CHILD)}
                                    <span>{child.name}</span>
                                  </Link>
                                )
                              })}
                            </div>
                          )
                        }
                        return (
                          <Link
                            key={item.path}
                            href={toGestao(item.path)}
                            onMouseEnter={() => handleLinkHover(item.path)}
                            onClick={() => setExpandedMenus(new Set())}
                            prefetch={true}
                            className={`flex items-center gap-3 px-4 py-2.5 text-sm transition-colors ${
                              isMenuActive(item)
                                ? 'bg-gray-50 text-gray-900 font-medium'
                                : 'text-gray-700 hover:bg-gray-50'
                            }`}
                          >
                            {renderNavIcon(item, MENU_ICON_PARENT)}
                            <span>{item.name}</span>
                          </Link>
                        )
                      })}
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-1.5">
          <EmpresaSwitcherTopNav variant="desktop" />

          <button
            type="button"
            className="rounded-lg p-2 text-gray-600 hover:bg-gray-100 lg:hidden"
            onClick={() => setIsMobileMenuOpen(true)}
            aria-label="Abrir menu"
          >
            <MdMenu className="h-6 w-6" />
          </button>

          <div className="hidden shrink-0 items-center gap-0.5 lg:flex">
            <button
              type="button"
              onClick={() => void handleVoltarPortal()}
              className="rounded-lg p-2 text-gray-600 transition-colors hover:bg-gray-100"
              title="Meu Jiffy"
              aria-label="Ir para Meu Jiffy"
            >
              <MdApps className="h-5 w-5" aria-hidden />
            </button>

            <div ref={notificationsRef} className="relative">
              <button
                type="button"
                className="relative rounded-lg p-2 text-gray-600 transition-colors hover:bg-gray-100"
                aria-label="Notificações"
                aria-expanded={notificationsOpen}
                aria-haspopup="true"
                onClick={() => setNotificationsOpen(open => !open)}
              >
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                  />
                </svg>
                {deliveryGestorConfig.temPendencia ? (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-primary ring-2 ring-white" />
                ) : null}
              </button>
              {notificationsOpen ? (
                <div
                  role="menu"
                  className="absolute right-0 top-full z-50 mt-2 w-72 rounded-lg border border-gray-200 bg-white py-2 text-left shadow-lg"
                >
                  {deliveryGestorConfig.temPendencia ? (
                    <button
                      type="button"
                      role="menuitem"
                      className="flex w-full flex-col gap-1 px-3 py-2.5 text-left transition-colors hover:bg-gray-50"
                      onClick={() => {
                        setNotificationsOpen(false)
                        setEmpresaDeliveryPendenteOpen(true)
                      }}
                    >
                      <span className="text-sm font-semibold text-primary-text">
                        Delivery ainda não ativado
                      </span>
                      <span className="text-xs leading-snug text-secondary-text">
                        Defina o nome da loja e o cardápio para começar a vender por
                        entrega no gestor.
                      </span>
                    </button>
                  ) : (
                    <p className="px-3 py-2 text-center text-xs text-gray-600">
                      Você não tem mensagens no momento.
                    </p>
                  )}
                </div>
              ) : null}
            </div>

            <Link
              href={toGestao('/configuracoes/empresa')}
              onMouseEnter={() => handleLinkHover('/configuracoes/empresa')}
              prefetch={true}
              className={`rounded-lg p-2 transition-colors hover:bg-gray-100 ${
                isConfiguracoesModulePath(pathname ?? '')
                  ? 'bg-gray-100 text-gray-900'
                  : 'text-gray-600'
              }`}
              title="Configurações"
              aria-label="Configurações"
            >
              <MdSettings className="h-5 w-5" aria-hidden />
            </Link>

            <div
              className="flex min-w-0 max-w-[14rem] flex-col items-end justify-center border-l border-gray-200 px-2 py-1.5 text-right"
              title={
                isHydrated
                  ? `${user?.getName() || 'Usuário'}${user?.getEmail() ? ` • ${user.getEmail()}` : ''}`
                  : 'Usuário'
              }
            >
              <p className="truncate text-sm font-medium text-gray-900">
                {isHydrated ? user?.getName() || user?.getEmail() || 'Usuário' : 'Usuário'}
              </p>
              <p className="truncate text-xs text-gray-500">
                {isHydrated && user?.getEmail() ? user.getEmail() : 'Admin'}
              </p>
            </div>

            <button
              type="button"
              onClick={() => void handleLogout()}
              className="rounded-lg p-2 text-gray-600 transition-colors hover:bg-gray-100"
              title="Logout"
              aria-label="Sair da conta"
            >
              <MdLogout className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>
      {isMobileMenuOpen && MobileMenuSection}
      <EmpresaDeliveryPendenteGestorModal
        open={empresaDeliveryPendenteOpen}
        onClose={() => setEmpresaDeliveryPendenteOpen(false)}
        pendenciasLabels={deliveryGestorConfig.pendenciasLabels}
      />
    </nav>
  )
}


