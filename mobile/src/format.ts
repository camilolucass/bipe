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

export function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return '?';
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return (partes[0][0] + partes[1][0]).toUpperCase();
}

export function indiceDe(texto: string, total: number): number {
  let soma = 0;
  for (const letra of texto) soma = (soma * 31 + letra.charCodeAt(0)) >>> 0;
  return soma % total;
}

export function formatarQuando(iso: string): string {
  const segundos = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (segundos < 60) return 'agora';
  const minutos = Math.floor(segundos / 60);
  if (minutos < 60) return `${minutos} min`;
  const horas = Math.floor(minutos / 60);
  if (horas < 24) return `${horas} h`;
  const dias = Math.floor(horas / 24);
  if (dias < 7) return `${dias} d`;
  return formatarData(iso);
}

export function plural(qtd: number, singular: string, pluralForma: string): string {
  return `${qtd} ${qtd === 1 ? singular : pluralForma}`;
}

export function anoAtual(): number {
  return new Date().getFullYear();
}
