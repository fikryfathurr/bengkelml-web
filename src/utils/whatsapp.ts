import { formatRupiah, type BillingMode, type Currency, type ServiceMode } from './calculator';

export type OrderDetails = {
  startRank: string;
  targetRank: string;
  stars: number;
  total: number;
  heroes: string[];
  priority: boolean;
  livestream: boolean;
  mode: ServiceMode;
  billing: BillingMode;
  winCount: number;
  currency: Currency;
  paymentMethod: string;
  mlbbId: string;
};

const phoneNumber = '6283190244468';
const orderAttachmentMessage = 'Mohon cek rincian pada gambar ringkasan order terlampir. Harga dan ketersediaan dikonfirmasi admin.';

function createOrderImage(message: string): File {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Browser tidak mendukung pembuatan gambar order.');

  const width = 1080;
  const padding = 72;
  const textWidth = width - padding * 2;
  context.font = '500 34px "Plus Jakarta Sans", Arial, sans-serif';
  const lines = message.split('\n').flatMap((line) => {
    if (!line) return [''];
    const wrapped: string[] = [];
    let current = '';
    line.split(/\s+/).forEach((word) => {
      const next = current ? `${current} ${word}` : word;
      if (current && context.measureText(next).width > textWidth) {
        wrapped.push(current);
        current = word;
      } else {
        current = next;
      }
    });
    if (current) wrapped.push(current);
    return wrapped;
  });

  const lineHeight = 54;
  const headerHeight = 210;
  canvas.width = width;
  canvas.height = Math.max(560, headerHeight + lines.length * lineHeight + padding);
  context.fillStyle = '#07060f';
  context.fillRect(0, 0, canvas.width, canvas.height);
  const background = context.createLinearGradient(0, 0, width, canvas.height);
  background.addColorStop(0, '#15122a');
  background.addColorStop(1, '#100e20');
  context.fillStyle = background;
  context.fillRect(28, 28, width - 56, canvas.height - 56);
  context.strokeStyle = 'rgba(148,140,255,.35)';
  context.lineWidth = 2;
  context.strokeRect(28, 28, width - 56, canvas.height - 56);
  context.fillStyle = '#f5b83d';
  context.font = '700 48px "Chakra Petch", Arial, sans-serif';
  context.fillText('BENGKEL', padding, 112);
  const brandWidth = context.measureText('BENGKEL').width;
  context.fillStyle = '#3ddcf0';
  context.fillText('ML', padding + brandWidth + 8, 112);
  context.fillStyle = '#f1f3fb';
  context.font = '700 34px "Chakra Petch", Arial, sans-serif';
  context.fillText('RINGKASAN ORDER', padding, 170);
  context.strokeStyle = 'rgba(245,184,61,.45)';
  context.beginPath();
  context.moveTo(padding, 194);
  context.lineTo(width - padding, 194);
  context.stroke();
  context.fillStyle = '#e2e8f0';
  context.font = '500 34px "Plus Jakarta Sans", Arial, sans-serif';
  lines.forEach((line, index) => {
    if (line) context.fillText(line, padding, headerHeight + index * lineHeight);
  });

  const binary = atob(canvas.toDataURL('image/png').split(',')[1]);
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
  return new File([bytes], 'ringkasan-order-bengkelml.png', { type: 'image/png' });
}

function downloadOrderImage(file: File): void {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function createOrderMessage(order: OrderDetails): string {
  const selectedHeroes = order.heroes.length ? order.heroes.join(', ') : 'Bebas';
  return [
    'Halo BengkelML! Saya ingin order layanan Mobile Legends Season 42.',
    '',
    `Metode layanan: ${order.mode === 'regular' ? 'Joki Reguler' : 'Joki Gendong (Mabar)'}`,
    `Rank saat ini: ${order.startRank}`,
    `Target rank: ${order.billing === 'win' ? `Paket ${order.winCount} Win Mabar` : order.targetRank}`,
    `Estimasi: ${order.billing === 'win' ? `${order.winCount} win` : `${order.stars} bintang`}`,
    `Preferensi hero: ${order.mode === 'regular' ? selectedHeroes : 'Tidak berlaku untuk Gendong'}`,
    ...(order.mode === 'carry' && order.mlbbId ? [`ID & Server MLBB: ${order.mlbbId}`] : []),
    `Prioritas: ${order.priority ? 'Ya' : 'Tidak'}`,
    `Live stream: ${order.mode === 'regular' && order.livestream ? 'Ya' : 'Tidak'}`,
    `Pembayaran pilihan: ${order.paymentMethod}`,
    `Estimasi harga: ${formatRupiah(order.total, order.currency)}`,
    '',
    'Mohon info antrean dan langkah selanjutnya. Terima kasih!',
  ].join('\n');
}

export async function openWhatsApp(message: string): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const file = createOrderImage(message);
  if (navigator.share && (!navigator.canShare || navigator.canShare({ files: [file] }))) {
    try {
      await navigator.share({
        files: [file],
        title: 'Ringkasan order BengkelML',
        text: orderAttachmentMessage,
      });
      return 'shared';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled';
      downloadOrderImage(file);
      return 'downloaded';
    }
  }

  downloadOrderImage(file);
  window.open(`https://wa.me/${phoneNumber}?text=${encodeURIComponent(orderAttachmentMessage)}`, '_blank', 'noopener,noreferrer');
  return 'downloaded';
}

export async function copyText(text: string): Promise<void> {
  if (!navigator.clipboard?.writeText) throw new Error('Clipboard tidak tersedia di browser ini.');
  await navigator.clipboard.writeText(text);
}
