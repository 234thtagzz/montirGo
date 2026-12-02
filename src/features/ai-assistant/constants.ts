import type { IconName } from '@/components/ui/icon';

/** Mode percakapan AI (`general` terpadu untuk chat bebas, plus mode historis). */
export type AssistantMode = 'general' | 'diagnose' | 'sparepart';

/** Siapa yang sedang memakai chat — memengaruhi gaya jawaban AI. */
export type AssistantPersona = 'client' | 'mechanic';

/** Pilihan kendaraan dari Garasi client untuk konteks harga/diagnosa di background. */
export interface AssistantVehicleOption {
  id: string;
  label: string;
  type?: string | null;
}

export const AI_MODES: readonly {
  id: AssistantMode;
  label: string;
  icon: IconName;
}[] = [
  { id: 'diagnose', label: 'Diagnosa', icon: 'pulse-outline' },
  { id: 'sparepart', label: 'Harga Sparepart', icon: 'pricetag-outline' },
];

export const UNIFIED_SUGGESTIONS: Record<AssistantPersona, string[]> = {
  client: [
    'Motor mogok tidak bisa distarter',
    'Kisaran harga aki & jasa pasang',
    'Rem bunyi berdecit saat direm',
    'Mobil overheat di perjalanan',
  ],
  mechanic: [
    'Langkah cek motor brebet saat digas',
    'Kisaran harga jual kampas rem & jasa',
    'Ciri alternator mobil lemah',
    'Panduan cek aki & kiprok motor',
  ],
};

export const UNIFIED_DISCLAIMER =
  'Jawaban AI bersifat perkiraan awal, tetap pastikan lewat pemeriksaan langsung.';

export const UNIFIED_PLACEHOLDER = 'Tanya keluhan atau harga sparepart...';

export function getUnifiedGreeting(persona: AssistantPersona): {
  title: string;
  subtitle: string;
} {
  if (persona === 'mechanic') {
    return {
      title: 'Ada kendala teknis atau cek estimasi?',
      subtitle:
        'Tanyakan gejala kerusakan, langkah cek cepat, atau kisaran harga sparepart di lapangan.',
    };
  }
  return {
    title: 'Ada kendala kendaraan atau mau cek harga?',
    subtitle:
      'Ceritakan gejala motormu/mobilmu atau tanya kisaran harga sparepart & jasa bengkel.',
  };
}

export const AI_SUGGESTIONS: Record<AssistantMode, string[]> = {
  general: UNIFIED_SUGGESTIONS.client,
  diagnose: [
    'Motor mogok tidak bisa distarter',
    'Mobil overheat di jalan',
    'Rem bunyi saat direm',
    'Aki tekor, ciri-cirinya apa?',
  ],
  sparepart: [
    'Harga kampas rem depan Honda Beat 2020',
    'Harga oli mesin Toyota Avanza 2018',
    'Harga shockbreaker belakang motor matic',
    'Harga aki mobil 12V',
  ],
};

export const AI_DISCLAIMER: Record<AssistantMode, string> = {
  general: UNIFIED_DISCLAIMER,
  diagnose:
    'Asisten AI memberi indikasi awal, bukan diagnosis final. Montir tetap wajib melakukan pemeriksaan langsung.',
  sparepart:
    'Harga bersifat estimasi pasar, bukan penawaran resmi. Konfirmasi ke bengkel atau toko sparepart sebelum membeli.',
};

interface AssistantIntro {
  eyebrow: string;
  title: string;
  text: string;
}

/** Salinan kartu pembuka berbeda untuk client dan montir. */
export function getAssistantIntro(
  mode: AssistantMode,
  persona: AssistantPersona,
): AssistantIntro {
  if (mode === 'general') {
    const unified = getUnifiedGreeting(persona);
    return {
      eyebrow: 'MONTIRGO AI',
      title: unified.title,
      text: unified.subtitle,
    };
  }

  if (mode === 'sparepart') {
    return persona === 'mechanic'
      ? {
          eyebrow: 'HARGA SPAREPART',
          title: 'Cek harga part sebelum menagih',
          text: 'Sebut kendaraan dan nama part. AI memberi rentang harga pasar, perkiraan harga modal, dan saran biaya jasa.',
        }
      : {
          eyebrow: 'HARGA SPAREPART',
          title: 'Tanya harga part sebelum bayar',
          text: 'Sebut kendaraan dan nama part. AI memberi rentang harga pasar plus estimasi biaya pasang.',
        };
  }

  return persona === 'mechanic'
    ? {
        eyebrow: 'ASISTEN DIAGNOSA',
        title: 'Tanya indikasi kerusakan',
        text: 'Deskripsikan gejala yang kamu temui di lokasi. Hasil AI adalah indikasi awal, bukan pengganti pemeriksaan langsung.',
      }
    : {
        eyebrow: 'ASISTEN KENDARAAN',
        title: 'Ceritakan keluhan kendaraanmu',
        text: 'Tulis gejala yang muncul. AI membantu menebak kemungkinan penyebab dan kisaran biaya perbaikan sebelum montir datang.',
      };
}

export function getAssistantSubtitle(persona: AssistantPersona): string {
  return persona === 'mechanic'
    ? 'Asisten teknis & estimasi'
    : 'Asisten kendaraan & harga';
}

export function getInputPlaceholder(mode: AssistantMode): string {
  if (mode === 'general') return UNIFIED_PLACEHOLDER;
  return mode === 'sparepart'
    ? 'Tanya harga sparepart...'
    : 'Tanya soal kerusakan...';
}
