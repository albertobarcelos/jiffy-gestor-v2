import { VisualizarFornecedor } from '@/src/presentation/components/features/fornecedores/VisualizarFornecedor'

export default async function VisualizarFornecedorPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params

  return (
    <div className="h-full">
      <VisualizarFornecedor fornecedorId={id} />
    </div>
  )
}
