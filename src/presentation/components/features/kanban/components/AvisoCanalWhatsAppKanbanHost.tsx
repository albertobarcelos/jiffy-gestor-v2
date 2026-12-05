'use client'

import dynamic from 'next/dynamic'
import { JiffySidePanelModal } from '@/src/presentation/components/ui/jiffy-side-panel-modal'
import { useAvisoCanalWhatsAppKanban } from '@/src/presentation/components/features/kanban/hooks/useAvisoCanalWhatsAppKanban'

const NotificacoesWhatsAppDeliveryTab = dynamic(
  () =>
    import(
      '@/src/presentation/components/features/configuracoes/tabs/NotificacoesWhatsAppDeliveryTab'
    ).then(mod => ({ default: mod.NotificacoesWhatsAppDeliveryTab })),
  { ssr: false }
)

/**
 * Toast no quadro delivery (Gestor e Fredy). QR e avisos só carregam no Configurar.
 */
export function AvisoCanalWhatsAppKanbanHost() {
  const { painelConfigOpen, fecharPainelConfig } = useAvisoCanalWhatsAppKanban()

  return (
    <JiffySidePanelModal
      open={painelConfigOpen}
      onClose={fecharPainelConfig}
      title="Notificações WhatsApp"
      panelClassName="w-[min(28rem,100vw)] max-w-[100vw]"
      scrollableBody={false}
    >
      {painelConfigOpen ? (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <NotificacoesWhatsAppDeliveryTab embeddedInPanel />
        </div>
      ) : null}
    </JiffySidePanelModal>
  )
}
