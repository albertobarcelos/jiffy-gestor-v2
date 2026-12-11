'use client'

import { Camera, Plus } from 'lucide-react'
import type { DeliveryPublicoProdutoViewModel } from '../types/deliveryPublicoViewModel'
import { DeliveryPublicoMidiaImagem } from '../media/DeliveryPublicoMidiaImagem'
import { DELIVERY_IMAGEM_SIZES } from '../media/deliveryPublicoImageHosts'
import { DeliveryProdutoPreco } from './DeliveryProdutoPreco'

type DeliveryProdutoListItemProps = {
  produto: DeliveryPublicoProdutoViewModel
  interactive?: boolean
  /** Unidades deste produto já no carrinho (soma de linhas). */
  quantidadeNoCarrinho?: number
  onClick?: (produtoId: string) => void
  /** Atalho +: sem complemento adiciona ao carrinho; com complemento abre o detalhe. */
  onAddRapido?: (produtoId: string) => void
  /** Clique na bolinha de quantidade → abre o carrinho. */
  onAbrirCarrinho?: () => void
  priority?: boolean
}

const cardClassName =
  'flex h-full w-full overflow-hidden rounded-lg border text-left transition-colors'

const textClassName =
  'min-w-0 flex-1 py-3.5 pl-3.5 pr-3 @sm:py-3 @sm:pl-3 @sm:pr-2.5 @lg:py-4 @lg:pl-4 @lg:pr-3'

function ProdutoThumb({
  imagemUrl,
  produtoId,
  produtoNome,
  interactive,
  onOpenClick,
  onAddClick,
  addAriaLabel,
  priority,
}: {
  imagemUrl: string | null
  produtoId: string
  produtoNome: string
  interactive: boolean
  onOpenClick?: () => void
  onAddClick?: () => void
  addAriaLabel?: string
  priority?: boolean
}) {
  const media = imagemUrl ? (
    <DeliveryPublicoMidiaImagem
      src={imagemUrl}
      sizes={DELIVERY_IMAGEM_SIZES.listThumb}
      priority={priority}
      produtoId={produtoId}
      className="object-cover"
    />
  ) : (
    <div className="absolute inset-0 flex items-center justify-center">
      <Camera
        className="h-8 w-8 @lg:h-9 @lg:w-9"
        style={{ color: 'var(--delivery-text-muted)' }}
        aria-hidden
      />
    </div>
  )

  return (
    <div
      className="relative w-28 min-h-28 shrink-0 self-stretch border-l @lg:w-36 @lg:min-h-36 @xl:w-40 @xl:min-h-40"
      style={{ backgroundColor: '#ffffff', borderColor: '#e5e7eb' }}
    >
      {interactive && onOpenClick ? (
        <button
          type="button"
          onClick={onOpenClick}
          aria-label={`Ver detalhes de ${produtoNome}`}
          className="absolute inset-0"
        >
          {media}
        </button>
      ) : (
        media
      )}

      {interactive && onAddClick ? (
        <button
          type="button"
          onClick={e => {
            e.stopPropagation()
            onAddClick()
          }}
          aria-label={addAriaLabel ?? `Adicionar ${produtoNome} ao carrinho`}
          className="absolute bottom-2 right-2 z-10 flex h-10 w-10 items-center justify-center rounded-full border shadow-sm transition-transform active:scale-95 @lg:h-11 @lg:w-11"
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.8)',
            borderColor: '#4b5563',
          }}
        >
          <Plus
            className="h-5 w-5 @lg:h-5 @lg:w-5"
            strokeWidth={2.5}
            style={{ color: 'var(--delivery-primary)' }}
            aria-hidden
          />
        </button>
      ) : null}
    </div>
  )
}

/** Bolinha absoluta à esquerda do preço vigente (não altera a altura do card). */
function QuantidadeCarrinhoBadge({
  quantidade,
  produtoNome,
  onClick,
}: {
  quantidade: number
  produtoNome: string
  onClick?: () => void
}) {
  if (quantidade <= 0) return null

  const className =
    'pointer-events-auto absolute bottom-0 left-0 z-10 flex h-5 min-w-5 -translate-x-[35%] translate-y-[40%] items-center justify-center rounded-full bg-red-500 px-1 text-[11px] font-bold leading-none text-white shadow-sm transition-transform active:scale-95 @lg:h-6 @lg:min-w-6 @lg:text-xs'
  const label = `${quantidade} no carrinho — editar ${produtoNome}`
  const content = quantidade > 99 ? '99+' : quantidade

  if (onClick) {
    return (
      <button
        type="button"
        onClick={e => {
          e.stopPropagation()
          onClick()
        }}
        aria-label={label}
        className={className}
      >
        {content}
      </button>
    )
  }

  return (
    <span className={`${className} pointer-events-none`} aria-label={`${quantidade} no carrinho`}>
      {content}
    </span>
  )
}

function ProdutoTexto({
  produto,
  quantidadeNoCarrinho,
  interactive,
  onOpen,
  onAbrirCarrinho,
}: {
  produto: DeliveryPublicoProdutoViewModel
  quantidadeNoCarrinho: number
  interactive: boolean
  onOpen?: () => void
  onAbrirCarrinho?: () => void
}) {
  const nomeClass = interactive
    ? 'text-sm font-medium leading-snug @lg:text-lg'
    : 'text-sm font-semibold leading-snug @lg:text-lg'

  const precoBloco = (
    <div className="relative mt-1 w-max max-w-full @lg:mt-1.5">
      {interactive && onOpen ? (
        <button type="button" onClick={onOpen} className="block text-left">
          <DeliveryProdutoPreco
            produto={produto}
            accentColor="var(--delivery-text)"
            className="mt-0"
          />
        </button>
      ) : (
        <DeliveryProdutoPreco
          produto={produto}
          accentColor={interactive ? 'var(--delivery-text)' : undefined}
          className="mt-0"
        />
      )}
      <QuantidadeCarrinhoBadge
        quantidade={quantidadeNoCarrinho}
        produtoNome={produto.nome}
        onClick={interactive ? onAbrirCarrinho : undefined}
      />
    </div>
  )

  if (interactive && onOpen) {
    return (
      <div className={textClassName}>
        <button type="button" onClick={onOpen} className="w-full text-left">
          <p
            className={nomeClass}
            style={{
              color: 'var(--delivery-text)',
              fontFamily: 'var(--delivery-font-title)',
            }}
          >
            {produto.nome}
          </p>
          {produto.descricao ? (
            <p className="delivery-text-secondary mt-0.5 whitespace-normal break-words text-xs leading-snug @lg:mt-1 @lg:text-sm">
              {produto.descricao}
            </p>
          ) : null}
        </button>
        {precoBloco}
      </div>
    )
  }

  return (
    <div className={textClassName}>
      <p
        className={nomeClass}
        style={{
          color: 'var(--delivery-text)',
          fontFamily: 'var(--delivery-font-title)',
        }}
      >
        {produto.nome}
      </p>
      {produto.descricao ? (
        <p className="delivery-text-secondary mt-0.5 whitespace-normal break-words text-xs leading-snug @lg:mt-1 @lg:text-sm">
          {produto.descricao}
        </p>
      ) : null}
      {precoBloco}
    </div>
  )
}

export function DeliveryProdutoListItem({
  produto,
  interactive = false,
  quantidadeNoCarrinho = 0,
  onClick,
  onAddRapido,
  onAbrirCarrinho,
  priority = false,
}: DeliveryProdutoListItemProps) {
  const cardStyle = {
    backgroundColor: 'var(--delivery-surface)',
    borderColor: 'var(--delivery-card-border)',
  } as const

  const handleOpenProduto = () => {
    onClick?.(produto.id)
  }

  const mostrarBotaoAdd =
    interactive && (produto.temComplementos ? Boolean(onClick) : Boolean(onAddRapido))
  const handleAddClick = () => {
    if (produto.temComplementos) {
      handleOpenProduto()
      return
    }
    onAddRapido?.(produto.id)
  }

  if (interactive && onClick) {
    return (
      <div
        className={`relative ${cardClassName} hover:border-[color-mix(in_srgb,var(--delivery-primary)_24%,transparent)]`}
        style={cardStyle}
      >
        <ProdutoTexto
          produto={produto}
          quantidadeNoCarrinho={quantidadeNoCarrinho}
          interactive
          onOpen={handleOpenProduto}
          onAbrirCarrinho={onAbrirCarrinho}
        />
        <ProdutoThumb
          imagemUrl={produto.imagemUrl}
          produtoId={produto.id}
          produtoNome={produto.nome}
          interactive
          priority={priority}
          onOpenClick={handleOpenProduto}
          onAddClick={mostrarBotaoAdd ? handleAddClick : undefined}
          addAriaLabel={
            produto.temComplementos
              ? `Escolher opções de ${produto.nome}`
              : `Adicionar ${produto.nome} ao carrinho`
          }
        />
      </div>
    )
  }

  return (
    <div className={`relative ${cardClassName}`} style={cardStyle}>
      <ProdutoTexto
        produto={produto}
        quantidadeNoCarrinho={quantidadeNoCarrinho}
        interactive={false}
      />
      <ProdutoThumb
        imagemUrl={produto.imagemUrl}
        produtoId={produto.id}
        produtoNome={produto.nome}
        interactive={false}
        priority={priority}
      />
    </div>
  )
}
