import { Suspense } from 'react'
import { PessoasList } from '@/src/presentation/components/features/pessoas/PessoasList'
import { PageLoading } from '@/src/presentation/components/ui/PageLoading'

export default function PessoasPage() {
  return (
    <div className="h-full">
      <Suspense fallback={<PageLoading />}>
        <PessoasList />
      </Suspense>
    </div>
  )
}
