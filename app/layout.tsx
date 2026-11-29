import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import { AppRouterCacheProvider } from '@mui/material-nextjs/v15-appRouter'
import { AppToaster } from '@/src/presentation/components/ui/AppToaster'
import { ThemeProvider } from '@/src/presentation/providers/ThemeProvider'
import { QueryProvider } from '@/src/presentation/providers/QueryProvider'
import { AuthStorageCrossTabSync } from '@/src/presentation/components/auth/AuthStorageCrossTabSync'
import { EmpresaSessionLostGate } from '@/src/presentation/components/auth/EmpresaSessionLostGate'
import { AuthGuard } from '@/src/presentation/components/auth/AuthGuard'
import { SuperficieRedirectGate } from '@/src/presentation/gestor-pedidos/superficie/SuperficieRedirectGate'
import { TabSessionBootstrap } from '@/src/presentation/components/auth/TabSessionBootstrap'
import { JiffyFlowDestinoGate } from '@/src/presentation/gestor-pedidos/kiosk/JiffyFlowDestinoGate'
import { TenantCacheIsolation } from '@/src/presentation/components/auth/TenantCacheIsolation'
import { DocumentoFiscalPdfRetryModal } from '@/src/presentation/components/features/fiscal'
import { CascoFredyAndroidChrome } from '@/src/presentation/gestor-pedidos/layout/CascoFredyAndroidChrome'
import './globals.css'

/**
 * General Sans (variável, 200–700) — self-hosted em app/fonts/general-sans/
 * Variável CSS --font-general-sans para Tailwind (font-sans, etc.)
 */
const generalSans = localFont({
  src: './fonts/general-sans/GeneralSans-Variable.woff2',
  variable: '--font-general-sans',
  weight: '200 700',
  display: 'swap',
})



export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export const metadata: Metadata = {
  title: 'Jiffy Gestor - Sistema de Gestão',
  description: 'Sistema de gestão empresarial Jiffy',
  icons: {
    icon: [
      { url: '/images/jiffy-favicon.png', type: 'image/png', sizes: '512x512' },
    ],
    shortcut: '/images/jiffy-favicon.png',
    apple: [{ url: '/images/jiffy-favicon.png', type: 'image/png', sizes: '512x512' }],
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={generalSans.variable}>
      {/* suppressHydrationWarning: extensões (ex. ColorZilla) injetam atributos no body e disparam falso positivo de hidratação */}
      <body className={`${generalSans.className} antialiased`} suppressHydrationWarning>
        <AppRouterCacheProvider>
          <QueryProvider>
            <ThemeProvider>
              <AuthStorageCrossTabSync />
              <EmpresaSessionLostGate />
              <TenantCacheIsolation />
              <TabSessionBootstrap />
              <JiffyFlowDestinoGate />
              <CascoFredyAndroidChrome />
              <AuthGuard>
                <SuperficieRedirectGate />
                {children}
              </AuthGuard>
              <DocumentoFiscalPdfRetryModal />
              <AppToaster />
            </ThemeProvider>
          </QueryProvider>
        </AppRouterCacheProvider>
      </body>
    </html>
  )
}
