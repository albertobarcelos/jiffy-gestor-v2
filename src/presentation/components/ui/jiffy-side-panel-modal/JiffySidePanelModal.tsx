'use client'

import Modal from '@mui/material/Modal'
import Slide from '@mui/material/Slide'
import type { TransitionProps } from '@mui/material/transitions'
import {
  forwardRef,
  useCallback,
  useEffect,
  useState,
  type ReactElement,
  type ReactNode,
  type Ref,
} from 'react'
import { MdArrowBack, MdArrowForward, MdClose } from 'react-icons/md'
import { Button } from '@/src/presentation/components/ui/button'
import { cn } from '@/src/shared/utils/cn'
import { PainelPedidoBackdrop } from './PainelPedidoBackdrop'

const PANEL_MS = { enter: 420, exit: 380 } as const

/** Padrão do painel. Select/Dialog do MUI precisa ficar acima disto e do overlay de saída (2000). */
export const Z_INDEX_PAINEL_LATERAL = 1300
export const Z_INDEX_SOBRE_PAINEL_LATERAL = 2100

/** Raio dos cantos superiores/inferiores esquerdos do painel e do 1º botão da barra (Tailwind `rounded-xl`) */
const PANEL_RADIUS_LEFT = '0.75rem'

/** No celular o painel é tela cheia e reto; o raio só entra a partir de `sm`. */
export const RAIO_PAINEL_RODAPE = { xs: 0, sm: PANEL_RADIUS_LEFT } as const

function raioInferiorEsquerdoBar(isFirstColumn: boolean) {
  if (!isFirstColumn) return {}
  return { borderBottomLeftRadius: RAIO_PAINEL_RODAPE }
}

/** Slide `direction="left"` para Dialog/Modal — painel entra pela direita (reuso em outros modais) */
export const JiffyPainelSlide = forwardRef(function JiffyPainelSlide(
  props: TransitionProps & { children: ReactElement },
  ref: Ref<unknown>
) {
  return <Slide ref={ref} direction="left" {...props} />
})
JiffyPainelSlide.displayName = 'JiffyPainelSlide'

/** Chaves dos botões do rodapé em modo `bar` — usado em `barActionOrder` */
export type JiffyFooterBarKey = 'prev' | 'next' | 'cancel' | 'save' | 'saveAndClose'

export interface JiffySidePanelFooterActions {
  showPrevious?: boolean
  previousLabel?: string
  onPrevious?: () => void
  previousDisabled?: boolean
  showNext?: boolean
  nextLabel?: string
  onNext?: () => void
  nextDisabled?: boolean
  showCancel?: boolean
  cancelLabel?: string
  onCancel?: () => void
  cancelDisabled?: boolean
  showSave?: boolean
  saveLabel?: string
  onSave?: () => void | Promise<void>
  saveLoading?: boolean
  saveDisabled?: boolean
  /** Quando definido, o botão Salvar vira `type="submit"` associado ao `<form id="...">` do conteúdo */
  saveFormId?: string
  /**
   * Rodapé `footerVariant="bar"`: tom do botão Salvar quando há também "Salvar e fechar"
   * (`primaryMuted` = destaque menor que o botão final).
   */
  saveBarVariant?: 'primary' | 'primaryMuted'
  /** Terceira coluna: salvar e encerrar o fluxo (onClick — não usa `saveFormId`) */
  showSaveAndClose?: boolean
  saveAndCloseLabel?: string
  onSaveAndClose?: () => void | Promise<void>
  saveAndCloseLoading?: boolean
  saveAndCloseDisabled?: boolean
  /** Rodapé `footerVariant="bar"`: cor de destaque do botão "Salvar e fechar" (padrão `primary`). */
  saveAndCloseColor?: 'primary' | 'secondary'
  /**
   * Rodapé `footerVariant="bar"`: estilo de Anterior / Próximo.
   * `primary` = fundo primário sólido e texto branco (igual ao Salvar).
   * `primaryMuted` = fundo primary ~15% (alinhado a `bg-primary/15`) e texto na cor primária.
   */
  barSecondaryTone?: 'gray' | 'primaryMuted' | 'primary'
  /**
   * Rodapé `footerVariant="bar"`: estilo do botão de cancelar (ex.: "Salvar e fechar").
   * `primary` = mesmo visual do Salvar (fundo primário, texto branco).
   * `primaryTint10` = fundo primary ~10% (equivalente visual a `bg-primary/10`), texto na cor primária.
   * `secondaryTint10` = fundo secondary ~10% (equivalente visual a `bg-secondary/10`), texto na cor secundária.
   * `dangerOutline` = fundo vermelho ~10% (`#dc2626`), texto na mesma cor (switch ativar/desativar).
   */
  cancelVariant?: 'secondary' | 'primary' | 'primaryTint10' | 'secondaryTint10' | 'dangerOutline'
  /**
   * Rodapé `footerVariant="bar"`: Anterior/Próximo com a mesma largura que Salvar (2× Cancelar).
   * Padrão false → Salvar 2× e Anterior/Próximo 1×.
   */
  barEqualNavAndSave?: boolean
  /**
   * Rodapé `footerVariant="bar"`: ordem dos botões visíveis.
   * Padrão: Anterior → Próximo → Cancelar → Salvar (apenas os habilitados entram na grade).
   */
  barActionOrder?: JiffyFooterBarKey[]
  /** Rodapé `footerVariant="bar"`: exibe seta em Anterior (voltar) e Próximo (avançar) */
  barShowPrevNextIcons?: boolean
}

function hasFooterActions(fa?: JiffySidePanelFooterActions): boolean {
  if (!fa) return false
  return Boolean(
    fa.showCancel ||
      fa.showSave ||
      fa.showSaveAndClose ||
      fa.showPrevious ||
      fa.showNext
  )
}

/** Mesma cor primária dos formulários de cadastro (`globals.css` / NovoComplemento) */
const footerSavePrimarySx = {
  borderRadius: 0,
  backgroundColor: 'var(--color-primary)',
  color: '#fff',
  boxShadow: 'none',
  '&:hover': {
    backgroundColor: 'var(--color-primary)',
    filter: 'brightness(1.08)',
    boxShadow: 'none',
  },
  '&.Mui-disabled': {
    backgroundColor: 'rgba(0, 51, 102, 0.38)',
    color: 'rgba(255, 255, 255, 0.9)',
  },
} as const

const footerSaveSecondarySx = {
  borderRadius: 0,
  backgroundColor: 'var(--color-secondary)',
  color: '#fff',
  boxShadow: 'none',
  '&:hover': {
    backgroundColor: 'var(--color-secondary)',
    filter: 'brightness(1.08)',
    boxShadow: 'none',
  },
  '&.Mui-disabled': {
    backgroundColor: 'color-mix(in srgb, var(--color-secondary) 38%, transparent)',
    color: 'rgba(255, 255, 255, 0.9)',
  },
} as const

export function footerSavePrimaryBarSx(isFirstColumn: boolean) {
  const bl = raioInferiorEsquerdoBar(isFirstColumn)
  return {
    ...footerSavePrimarySx,
    ...bl,
    '&:hover': { ...footerSavePrimarySx['&:hover'], ...bl },
    '&.Mui-disabled': { ...footerSavePrimarySx['&.Mui-disabled'], ...bl },
  }
}

export function footerSaveSecondaryBarSx(isFirstColumn: boolean) {
  const bl = raioInferiorEsquerdoBar(isFirstColumn)
  return {
    ...footerSaveSecondarySx,
    ...bl,
    '&:hover': { ...footerSaveSecondarySx['&:hover'], ...bl },
    '&.Mui-disabled': { ...footerSaveSecondarySx['&.Mui-disabled'], ...bl },
  }
}

/** Botão Salvar do rodapé — submit externo ao form ou onClick */
function FooterSaveButton({ fa }: { fa: JiffySidePanelFooterActions }) {
  if (fa.saveFormId) {
    return (
      <Button
        type="submit"
        form={fa.saveFormId}
        variant="contained"
        color="primary"
        disabled={fa.saveDisabled}
        isLoading={fa.saveLoading}
        sx={footerSavePrimarySx}
      >
        {fa.saveLabel ?? 'Salvar'}
      </Button>
    )
  }
  return (
    <Button
      type="button"
      variant="contained"
      color="primary"
      disabled={fa.saveDisabled}
      isLoading={fa.saveLoading}
      sx={footerSavePrimarySx}
      onClick={() => void fa.onSave?.()}
    >
      {fa.saveLabel ?? 'Salvar'}
    </Button>
  )
}

function footerBarSecondarySx(isFirstColumn: boolean) {
  const bl = raioInferiorEsquerdoBar(isFirstColumn)
  return {
    borderRadius: 0,
    ...bl,
    boxShadow: 'none',
    borderWidth: 0,
    backgroundColor: '#f9fafb',
    color: 'var(--color-primary-text, #171A1C)',
    fontWeight: 600,
    '&:hover': {
      backgroundColor: '#f3f4f6',
      boxShadow: 'none',
      ...bl,
    },
  }
}

/** Tom cinza dos secundários no rodapé `bar` (cancelar etc.) — reutilizável em outros modais */
export function footerBarGrayBarSx(isFirstColumn: boolean) {
  return footerBarSecondarySx(isFirstColumn)
}

/** Botões destrutivos no rodapé `bar` (cancelar venda, cancelar NF-e) */
export function footerBarErrorBarSx(isFirstColumn: boolean) {
  const bl = raioInferiorEsquerdoBar(isFirstColumn)
  return {
    borderRadius: 0,
    ...bl,
    boxShadow: 'none',
    border: 'none',
    backgroundColor: 'var(--color-error, #d32f2f)',
    color: '#fff',
    fontWeight: 600,
    '&:hover': {
      backgroundColor: 'var(--color-error, #d32f2f)',
      filter: 'brightness(1.08)',
      boxShadow: 'none',
      ...bl,
    },
    '&.Mui-disabled': {
      backgroundColor: 'rgba(211, 47, 47, 0.38)',
      color: 'rgba(255, 255, 255, 0.9)',
    },
  }
}

/** Anterior / Próximo com tom primary/15 (equivalente visual a `bg-primary/15`) */
export function footerBarPrimaryMutedSx(isFirstColumn: boolean) {
  const bl = raioInferiorEsquerdoBar(isFirstColumn)
  return {
    borderRadius: 0,
    ...bl,
    boxShadow: 'none',
    border: 'none',
    backgroundColor: 'color-mix(in srgb, var(--color-primary) 15%, transparent)',
    color: 'var(--color-primary)',
    fontWeight: 600,
    '&:hover': {
      backgroundColor: 'color-mix(in srgb, var(--color-primary) 22%, transparent)',
      boxShadow: 'none',
      border: 'none',
      ...bl,
    },
    '&.Mui-disabled': {
      border: 'none',
      backgroundColor: 'color-mix(in srgb, var(--color-primary) 15%, transparent)',
      color: 'color-mix(in srgb, var(--color-primary) 45%, transparent)',
    },
  }
}

/** Cancelar / Fechar com tom error/10 (equivalente visual a `bg-error/10`) */
export function footerBarErrorTint10BarSx(isFirstColumn: boolean) {
  const bl =
    isFirstColumn ?
      ({ borderBottomLeftRadius: PANEL_RADIUS_LEFT } as const)
    : {}
  return {
    borderRadius: 0,
    ...bl,
    boxShadow: 'none',
    borderWidth: 0,
    backgroundColor: 'color-mix(in srgb, var(--color-error, #d32f2f) 10%, transparent)',
    color: 'var(--color-error, #d32f2f)',
    fontWeight: 600,
    '&:hover': {
      backgroundColor: 'color-mix(in srgb, var(--color-error, #d32f2f) 18%, transparent)',
      boxShadow: 'none',
      ...bl,
    },
  }
}

/** Cancelar / Fechar com tom primary/10 (equivalente visual a `bg-primary/10`) */
export function footerBarPrimaryTint10BarSx(isFirstColumn: boolean) {
  const bl = raioInferiorEsquerdoBar(isFirstColumn)
  return {
    borderRadius: 0,
    ...bl,
    boxShadow: 'none',
    borderWidth: 0,
    backgroundColor: 'color-mix(in srgb, var(--color-primary) 10%, transparent)',
    color: 'var(--color-primary)',
    fontWeight: 600,
    '&:hover': {
      backgroundColor: 'color-mix(in srgb, var(--color-primary) 18%, transparent)',
      boxShadow: 'none',
      ...bl,
    },
  }
}

/** Vermelho do trilho desligado do `JiffyIconSwitch` (red-600) */
const FOOTER_DANGER_OUTLINE_COLOR = '#dc2626'

/** Cancelar com fundo vermelho/10 e texto vermelho (mesmo tom do switch ativar/desativar) */
export function footerBarDangerOutlineBarSx(isFirstColumn: boolean) {
  const bl = raioInferiorEsquerdoBar(isFirstColumn)
  return {
    borderRadius: 0,
    ...bl,
    boxShadow: 'none',
    borderWidth: 0,
    backgroundColor: 'color-mix(in srgb, #dc2626 10%, transparent)',
    color: FOOTER_DANGER_OUTLINE_COLOR,
    fontWeight: 600,
    '&:hover': {
      backgroundColor: 'color-mix(in srgb, #dc2626 18%, transparent)',
      boxShadow: 'none',
      ...bl,
    },
    '&.Mui-disabled': {
      backgroundColor: 'color-mix(in srgb, #dc2626 6%, transparent)',
      color: 'rgba(220, 38, 38, 0.45)',
    },
  }
}

/** Cancelar / Fechar com tom secondary/10 (equivalente visual a `bg-secondary/10`) */
export function footerBarSecondaryTint10BarSx(isFirstColumn: boolean) {
  const bl = raioInferiorEsquerdoBar(isFirstColumn)
  return {
    borderRadius: 0,
    ...bl,
    boxShadow: 'none',
    borderWidth: 0,
    backgroundColor: 'color-mix(in srgb, var(--color-secondary) 10%, transparent)',
    color: 'var(--color-secondary)',
    fontWeight: 600,
    '&:hover': {
      backgroundColor: 'color-mix(in srgb, var(--color-secondary) 18%, transparent)',
      boxShadow: 'none',
      ...bl,
    },
  }
}

function footerBarPrevNextSx(
  isFirstColumn: boolean,
  tone: 'gray' | 'primaryMuted' | 'primary' | undefined
) {
  if (tone === 'primary') return footerSavePrimaryBarSx(isFirstColumn)
  return tone === 'primaryMuted' ?
      footerBarPrimaryMutedSx(isFirstColumn)
    : footerBarSecondarySx(isFirstColumn)
}

function footerBarCancelSx(
  isFirstColumn: boolean,
  variant: 'secondary' | 'primary' | 'primaryTint10' | 'secondaryTint10' | 'dangerOutline' | undefined
) {
  if (variant === 'primary') return footerSavePrimaryBarSx(isFirstColumn)
  if (variant === 'primaryTint10') return footerBarPrimaryTint10BarSx(isFirstColumn)
  if (variant === 'secondaryTint10') return footerBarSecondaryTint10BarSx(isFirstColumn)
  if (variant === 'dangerOutline') return footerBarDangerOutlineBarSx(isFirstColumn)
  return footerBarSecondarySx(isFirstColumn)
}

const DEFAULT_BAR_ACTION_ORDER: readonly JiffyFooterBarKey[] = [
  'prev',
  'next',
  'cancel',
  'save',
  'saveAndClose',
]

/** Fechar/nav = 1; Salvar = 2 → Salvar ~2× mais largo (padrão em todas as abas). */
const FOOTER_BAR_COL_WEIGHT: Record<JiffyFooterBarKey, number> = {
  prev: 1,
  next: 1,
  cancel: 1,
  save: 2,
  saveAndClose: 2,
}

function getFooterBarColWeight(
  key: JiffyFooterBarKey,
  fa: JiffySidePanelFooterActions
): number {
  if (fa.barEqualNavAndSave) {
    if (key === 'cancel') return 1
    if (key === 'prev' || key === 'next' || key === 'save' || key === 'saveAndClose') {
      return 2
    }
  }
  return FOOTER_BAR_COL_WEIGHT[key]
}

/** Monta a sequência de colunas respeitando `barActionOrder` e os flags visíveis */
function buildFooterBarKeys(fa: JiffySidePanelFooterActions): JiffyFooterBarKey[] {
  const visible = new Set<JiffyFooterBarKey>()
  if (fa.showPrevious) visible.add('prev')
  if (fa.showNext) visible.add('next')
  if (fa.showCancel) visible.add('cancel')
  if (fa.showSave) visible.add('save')
  if (fa.showSaveAndClose) visible.add('saveAndClose')

  const order = fa.barActionOrder ?? [...DEFAULT_BAR_ACTION_ORDER]
  const keys: JiffyFooterBarKey[] = []
  for (const k of order) {
    if (visible.has(k)) keys.push(k)
  }
  for (const k of DEFAULT_BAR_ACTION_ORDER) {
    if (visible.has(k) && !keys.includes(k)) keys.push(k)
  }
  return keys
}

/**
 * Rodapé em faixa: colunas ponderadas — ações primárias (`save` / `saveAndClose`)
 * ocupam o dobro da largura de Fechar / Anterior / Próximo.
 * Em cadastros costuma omitir Cancelar (fechar pelo X) — um único Salvar ocupa 100% da largura.
 * Só a primeira coluna recebe canto inferior esquerdo arredondado (igual ao painel).
 */
function JiffyPanelFooterBar({
  fa,
  requestClose,
}: {
  fa: JiffySidePanelFooterActions
  requestClose: () => void
}) {
  const keys = buildFooterBarKeys(fa)

  const n = keys.length
  if (n === 0) return null

  function cell(key: JiffyFooterBarKey, isFirstColumn: boolean): ReactNode {
    const prevNextPrimary = fa.barSecondaryTone === 'primary'
    const prevNextSx = footerBarPrevNextSx(isFirstColumn, fa.barSecondaryTone)
    const icons = fa.barShowPrevNextIcons
    switch (key) {
      case 'prev':
        return (
          <Button
            type="button"
            variant={prevNextPrimary ? 'contained' : 'outlined'}
            color={prevNextPrimary ? 'primary' : 'inherit'}
            disabled={fa.previousDisabled}
            onClick={fa.onPrevious}
            className="h-12 min-h-12 w-full font-semibold shadow-none"
            sx={prevNextSx}
          >
            <span className="inline-flex w-full items-center justify-center gap-1.5">
              {icons ? (
                <MdArrowBack className="h-5 w-5 shrink-0" aria-hidden />
              ) : null}
              {fa.previousLabel ?? 'Anterior'}
            </span>
          </Button>
        )
      case 'next':
        return (
          <Button
            type="button"
            variant={prevNextPrimary ? 'contained' : 'outlined'}
            color={prevNextPrimary ? 'primary' : 'inherit'}
            disabled={fa.nextDisabled}
            onClick={fa.onNext}
            className="h-12 min-h-12 w-full font-semibold shadow-none"
            sx={prevNextSx}
          >
            <span className="inline-flex w-full items-center justify-center gap-1.5">
              {fa.nextLabel ?? 'Próximo'}
              {icons ? (
                <MdArrowForward className="h-5 w-5 shrink-0" aria-hidden />
              ) : null}
            </span>
          </Button>
        )
      case 'cancel': {
        const cancelPrimary = fa.cancelVariant === 'primary'
        return (
          <Button
            type="button"
            variant={cancelPrimary ? 'contained' : 'outlined'}
            color={cancelPrimary ? 'primary' : 'inherit'}
            disabled={fa.cancelDisabled}
            onClick={fa.onCancel ?? requestClose}
            className="h-12 min-h-12 w-full font-semibold shadow-none"
            sx={footerBarCancelSx(isFirstColumn, fa.cancelVariant)}
          >
            {fa.cancelLabel ?? 'Cancelar'}
          </Button>
        )
      }
      case 'save': {
        const saveMuted = fa.saveBarVariant === 'primaryMuted'
        return (
          <Button
            type={fa.saveFormId ? 'submit' : 'button'}
            form={fa.saveFormId}
            variant={saveMuted ? 'outlined' : 'contained'}
            color={saveMuted ? 'inherit' : 'primary'}
            disabled={fa.saveDisabled}
            isLoading={fa.saveLoading}
            onClick={fa.saveFormId ? undefined : () => void fa.onSave?.()}
            className="h-12 min-h-12 w-full font-semibold shadow-none"
            sx={
              saveMuted ? footerBarPrimaryMutedSx(isFirstColumn) : footerSavePrimaryBarSx(isFirstColumn)
            }
          >
            {fa.saveLabel ?? 'Salvar'}
          </Button>
        )
      }
      case 'saveAndClose':
        return (
          <Button
            type="button"
            variant="contained"
            color={fa.saveAndCloseColor === 'secondary' ? 'secondary' : 'primary'}
            disabled={fa.saveAndCloseDisabled}
            isLoading={fa.saveAndCloseLoading}
            onClick={() => void fa.onSaveAndClose?.()}
            className="h-12 min-h-12 w-full font-semibold shadow-none"
            sx={
              fa.saveAndCloseColor === 'secondary' ?
                footerSaveSecondaryBarSx(isFirstColumn)
              : footerSavePrimaryBarSx(isFirstColumn)
            }
          >
            {fa.saveAndCloseLabel ?? 'Salvar e fechar'}
          </Button>
        )
      default:
        return null
    }
  }

  const gridTemplateColumns = keys
    .map(key => `minmax(0, ${getFooterBarColWeight(key, fa)}fr)`)
    .join(' ')

  return (
    <div className="grid w-full" style={{ gridTemplateColumns }}>
      {keys.map((key, i) => (
        <div
          key={key}
          className={
            i < n - 1 ? 'min-w-0 border-r border-gray-200' : 'min-w-0'
          }
        >
          {cell(key, i === 0)}
        </div>
      ))}
    </div>
  )
}

export interface JiffySidePanelModalProps {
  open: boolean
  onClose: () => void
  onAfterClose?: () => void
  /** Empilha acima de outros modais. Padrão: `Z_INDEX_PAINEL_LATERAL`. */
  zIndex?: number
  title: React.ReactNode
  subtitle?: React.ReactNode
  /** Ação à direita do título, à esquerda do X (ex.: download do app). */
  headerExtra?: React.ReactNode
  /** Faixa de abas opcional — omitir quando o fluxo for uma única coluna de conteúdo */
  tabsSlot?: React.ReactNode
  children: React.ReactNode
  panelClassName?: string
  footerSlot?: React.ReactNode
  footerActions?: JiffySidePanelFooterActions
  closeOnOverlay?: boolean
  closeOnEscape?: boolean
  /**
   * Quando `false`, o corpo não rola — use `min-h-0 flex-1` no filho para scroll interno (ex.: formulários full-height).
   * @default true
   */
  scrollableBody?: boolean
  /**
   * `bar`: botões em linha única, colados na base do painel — Salvar (~2×) mais largo que Fechar/nav. Só Salvar = largura total.
   * `default`: agrupamento compacto com espaçamento (Anterior/Próximo à esquerda; Cancelar/Salvar à direita).
   */
  footerVariant?: 'default' | 'bar'
  /**
   * Quando `true`, não exibe faixa grande com título visível — apenas título em `sr-only` e opcionalmente o botão fechar (ex.: auth com branding no corpo).
   * @default false
   */
  minimalHeader?: boolean
  /** Com `minimalHeader`, controla se o X aparece. Com cabeçalho padrão, o X continua sempre visível. @default true */
  showCloseButton?: boolean
  /**
   * Sem escurecimento no backdrop (área à esquerda do painel permanece visível — ex.: vídeo em fluxos de login).
   * @default false
   */
  transparentBackdrop?: boolean
  /**
   * `glass`: painel inteiro com vidro fosco (login público), sem card branco opaco.
   * @default 'solid'
   */
  panelSurface?: 'solid' | 'glass'
  /**
   * No mobile, o painel ocupa a tela inteira (filtro de período, etc.).
   * No `md+` permanece lateral.
   * @default false
   */
  fullScreenOnMobile?: boolean
}

/**
 * Painel lateral padrão (teste / base para padronizar modais tipo *TabsModal).
 *
 * - **Container**: `Modal` (MUI) em `div` fixo — não usa `Dialog` para evitar Backdrop com Fade na entrada.
 * - **Movimento**: `Slide` `direction="left"` (entra da direita; ao fechar, volta para a direita).
 * - **Overlay**: `PainelPedidoBackdrop` — sem transição de opacidade.
 * - **Abas**: opcionais via `tabsSlot`; formulários só passam `children` + `footerActions` ou `footerSlot`.
 */
export function JiffySidePanelModal({
  open,
  onClose,
  onAfterClose,
  zIndex = Z_INDEX_PAINEL_LATERAL,
  title,
  subtitle,
  headerExtra,
  tabsSlot,
  children,
  panelClassName = 'w-[min(53rem,95vw)] max-w-[100vw] sm:w-[min(900px,60vw)]',
  footerSlot,
  footerActions,
  closeOnOverlay = true,
  closeOnEscape = true,
  scrollableBody = true,
  footerVariant = 'default',
  minimalHeader = false,
  showCloseButton = true,
  transparentBackdrop = false,
  panelSurface = 'solid',
  fullScreenOnMobile = false,
}: JiffySidePanelModalProps) {
  const isGlass = panelSurface === 'glass'
  const [internalOpen, setInternalOpen] = useState(open)

  useEffect(() => {
    if (open) setInternalOpen(true)
  }, [open])

  const handleSlideExited = useCallback(() => {
    setInternalOpen(false)
    onAfterClose?.()
  }, [onAfterClose])

  const requestClose = useCallback(() => {
    onClose()
  }, [onClose])

  const handleModalClose = useCallback(
    (_: object, reason: 'backdropClick' | 'escapeKeyDown') => {
      if (reason === 'backdropClick' && !closeOnOverlay) return
      if (reason === 'escapeKeyDown' && !closeOnEscape) return
      requestClose()
    },
    [closeOnEscape, closeOnOverlay, requestClose]
  )

  const showDefaultFooter = Boolean(footerSlot) || hasFooterActions(footerActions)
  const fa = footerActions

  if (!internalOpen) {
    return null
  }

  return (
    <Modal
      open={internalOpen}
      onClose={handleModalClose}
      closeAfterTransition
      disableAutoFocus
      disableEnforceFocus
      disableRestoreFocus
      slots={{ backdrop: PainelPedidoBackdrop }}
      slotProps={{
        backdrop: { invisible: transparentBackdrop },
      }}
      sx={{
        zIndex,
        // Backdrop abaixo do painel — se ambos ficarem em 1300, o overlay cobre o conteúdo e qualquer clique vira backdropClick
        '& .MuiBackdrop-root': {
          zIndex: 0,
          backgroundColor: transparentBackdrop ? 'transparent' : 'rgba(0, 0, 0, 0.5)',
          transition: 'none',
        },
      }}
    >
      <JiffyPainelSlide
        in={open}
        timeout={{ enter: PANEL_MS.enter, exit: PANEL_MS.exit }}
        onExited={handleSlideExited}
        appear
        mountOnEnter
        unmountOnExit={false}
      >
        <div
          className={cn(
            'absolute right-0 top-0 z-[1] flex h-[100dvh] max-h-[100dvh] flex-col overflow-hidden rounded-bl-xl rounded-tl-xl pt-[env(safe-area-inset-top,0px)] pb-[env(safe-area-inset-bottom,0px)] outline-none',
            isGlass ?
              'backdrop-blur-md bg-white/30 shadow-[0_10px_30px_rgba(0,0,0,0.15)] border-l-2 border-white'
            : 'bg-white shadow-xl',
            panelClassName,
            fullScreenOnMobile &&
              'max-md:!left-0 max-md:!right-0 max-md:!w-full max-md:!max-w-none max-md:!min-w-0 max-md:!rounded-none'
          )}
          role="dialog"
          aria-modal
          aria-labelledby="jiffy-side-panel-title"
        >
          {minimalHeader ? (
            showCloseButton ? (
              <div
                className={cn(
                  'flex shrink-0 items-center justify-end gap-3 px-4 py-3 md:px-6',
                  isGlass ? 'border-b border-white/25' : 'border-b border-gray-200'
                )}
              >
                <h2 id="jiffy-side-panel-title" className="sr-only">
                  {title}
                </h2>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="shrink-0 text-secondary-text hover:bg-gray-100 hover:text-primary-text"
                  aria-label="Fechar"
                  onClick={requestClose}
                >
                  <MdClose className="h-6 w-6" />
                </Button>
              </div>
            ) : (
              <h2 id="jiffy-side-panel-title" className="sr-only">
                {title}
              </h2>
            )
          ) : (
            <div
              className={cn(
                'relative z-10 flex shrink-0 items-start gap-2 px-4 py-3 md:gap-3 md:px-6',
                isGlass ? 'border-b border-white/25 bg-transparent' : 'border-b border-gray-200'
              )}
            >
              <div className="min-w-0 flex-1">
                <h2
                  id="jiffy-side-panel-title"
                  className="text-lg font-semibold leading-snug tracking-normal text-primary-text md:text-2xl md:tracking-wide"
                >
                  {title}
                </h2>
                {subtitle ? (
                  <p className="mt-1 text-sm font-medium leading-snug tracking-normal text-primary-text md:tracking-wide">
                    {subtitle}
                  </p>
                ) : null}
              </div>
              {headerExtra ? (
                <div className="relative z-10 hidden min-w-0 shrink-0 items-center self-start md:flex">
                  {headerExtra}
                </div>
              ) : null}
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="relative z-10 -mr-1.5 shrink-0 text-secondary-text hover:bg-gray-100 hover:text-primary-text"
                aria-label="Fechar"
                onClick={requestClose}
              >
                <MdClose className="h-6 w-6" />
              </Button>
            </div>
          )}

          {tabsSlot ? (
            <div
              className={cn(
                'shrink-0 border-b px-2 pt-2 md:px-4',
                isGlass ?
                  'border-white/25 bg-transparent'
                : 'border-gray-200 bg-white'
              )}
            >
              {tabsSlot}
            </div>
          ) : null}

          <div
            className={cn(
              'min-h-0 flex-1',
              scrollableBody ? 'overflow-y-auto' : 'flex min-h-0 flex-col overflow-hidden',
              isGlass ?
                'px-4 py-4 sm:px-6 sm:py-6 md:px-8 [@media(max-height:720px)]:px-3 [@media(max-height:720px)]:py-3 [@media(max-height:640px)]:px-2.5 [@media(max-height:640px)]:py-2.5'
              : 'px-4 py-2 md:px-0'
            )}
          >
            {children}
          </div>

          {showDefaultFooter ? (
            <div
              className={
                footerVariant === 'bar'
                  ? 'shrink-0 border-t border-gray-200 bg-white'
                  : 'shrink-0 border-t border-gray-200 bg-[#fafafa] h-14'
              }
            >
              {footerSlot ? (
                footerSlot
              ) : fa ? (
                footerVariant === 'bar' ? (
                  <JiffyPanelFooterBar fa={fa} requestClose={requestClose} />
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-2">
                      {fa.showPrevious ? (
                        <Button
                          type="button"
                          variant="outlined"
                          color="primary"
                          disabled={fa.previousDisabled}
                          onClick={fa.onPrevious}
                        >
                          {fa.previousLabel ?? 'Anterior'}
                        </Button>
                      ) : null}
                      {fa.showNext ? (
                        <Button
                          type="button"
                          variant="outlined"
                          color="primary"
                          disabled={fa.nextDisabled}
                          onClick={fa.onNext}
                        >
                          {fa.nextLabel ?? 'Próximo'}
                        </Button>
                      ) : null}
                    </div>
                    <div className="ml-auto flex flex-wrap gap-2">
                      {fa.showCancel ? (
                        <Button
                          type="button"
                          variant="outlined"
                          color="inherit"
                          disabled={fa.cancelDisabled}
                          onClick={fa.onCancel ?? requestClose}
                        >
                          {fa.cancelLabel ?? 'Cancelar'}
                        </Button>
                      ) : null}
                      {fa.showSave ? (
                        <FooterSaveButton fa={fa} />
                      ) : null}
                    </div>
                  </div>
                )
              ) : null}
            </div>
          ) : null}
        </div>
      </JiffyPainelSlide>
    </Modal>
  )
}
