import { VisualizarPessoa } from '@/src/presentation/components/features/pessoas/VisualizarPessoa'

export default async function VisualizarPessoaPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params

  return (
    <div className="h-full">
      <VisualizarPessoa pessoaId={id} />
    </div>
  )
}
