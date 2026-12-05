export function formatarNota(nota: number | null | undefined): string {
  if (nota === null || nota === undefined) return '–';
  return nota.toFixed(1).replace('.', ',');
}

export function formatarDistancia(metros: number | null | undefined): string {
  if (metros === null || metros === undefined) return '';
  if (metros < 1000) return `${Math.round(metros / 10) * 10} m`;
  return `${(metros / 1000).toFixed(1).replace('.', ',')} km`;
}

export function formatarData(iso: string): string {
  const [ano, mes, dia] = iso.slice(0, 10).split('-');
  return `${dia}/${mes}/${ano}`;
}

export function hojeIso(): string {
  const agora = new Date();
  const mes = String(agora.getMonth() + 1).padStart(2, '0');
  const dia = String(agora.getDate()).padStart(2, '0');
  return `${agora.getFullYear()}-${mes}-${dia}`;
}

export function local(cidade: string | null, uf: string | null, bairro?: string | null): string {
  return [bairro, cidade, uf].filter(Boolean).join(' · ');
}
