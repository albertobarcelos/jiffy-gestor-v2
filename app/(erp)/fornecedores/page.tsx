import { Suspense } from 'react'
import { FornecedoresList } from '@/src/presentation/components/features/fornecedores/FornecedoresList'
import { PageLoading } from '@/src/presentation/components/ui/PageLoading'

export default function FornecedoresPage() {
  return (
    <div className="h-full">
      <Suspense fallback={<PageLoading />}>
        <FornecedoresList />
      </Suspense>
    </div>
  )
}
