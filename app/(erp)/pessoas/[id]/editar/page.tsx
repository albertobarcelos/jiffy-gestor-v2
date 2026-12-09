import { NovoPessoa } from '@/src/presentation/components/features/pessoas/NovoPessoa'

export default async function EditarPessoaPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params

  return (
    <div className="h-full">
      <NovoPessoa pessoaId={id} />
    </div>
  )
}
