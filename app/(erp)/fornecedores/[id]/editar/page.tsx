import { NovoFornecedor } from '@/src/presentation/components/features/fornecedores/NovoFornecedor'

export default async function EditarFornecedorPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params

  return (
    <div className="h-full">
      <NovoFornecedor fornecedorId={id} />
    </div>
  )
}
