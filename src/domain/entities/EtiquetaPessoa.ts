/**
 * Rótulo da empresa. Não é papel de pessoa.
 */
export class EtiquetaPessoa {
  private constructor(
    private readonly id: string,
    private readonly nome: string
  ) {}

  static fromJSON(data: Record<string, unknown>): EtiquetaPessoa {
    const id = typeof data.id === 'string' ? data.id.trim() : ''
    const nome = typeof data.nome === 'string' ? data.nome.trim() : ''
    if (!id || !nome) {
      throw new Error('Resposta de etiqueta sem id ou nome')
    }
    return new EtiquetaPessoa(id, nome)
  }

  getId(): string {
    return this.id
  }

  getNome(): string {
    return this.nome
  }

  toJSON(): { id: string; nome: string } {
    return { id: this.id, nome: this.nome }
  }
}
