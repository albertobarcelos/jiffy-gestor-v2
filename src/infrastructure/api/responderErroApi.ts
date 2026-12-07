import { NextResponse } from 'next/server'
import { ZodError } from 'zod'
import { ApiError } from '@/src/infrastructure/api/apiClient'

/** Repassa o status da API (409, 404) em vez de transformar tudo em 500. */
export function responderErroApi(error: unknown, fallback: string): NextResponse {
  if (error instanceof ZodError) {
    return NextResponse.json(
      { error: 'Dados inválidos', details: error.flatten() },
      { status: 400 }
    )
  }
  if (error instanceof ApiError) {
    return NextResponse.json(
      { error: error.message, details: error.data },
      { status: error.status }
    )
  }
  return NextResponse.json(
    { error: error instanceof Error ? error.message : fallback },
    { status: 500 }
  )
}
