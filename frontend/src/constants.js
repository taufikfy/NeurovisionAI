export const API_BASE_URL = (
  import.meta.env.VITE_API_URL || 'http://127.0.0.1:8001'
).replace(/\/$/, '');

export const ALL_CLASSES = ['Glioma', 'Meningioma', 'No Tumor', 'Pituitary'];

export const CLASS_METADATA = {
  Glioma: {
    label: 'Glioma',
    shortStatus: 'Terdeteksi Tumor',
    badge: 'Terdeteksi Tumor • Glioma',
    description:
      'Tumor yang berasal dari sel glial pada jaringan otak atau sumsum tulang belakang. Disarankan evaluasi radiologi dan konsultasi neurologi lebih lanjut.',
    cardBg: 'bg-gradient-to-br from-rose-50/90 via-white to-rose-50/40',
    cardBorder: 'border-rose-200/90',
    badgeClass: 'bg-rose-100/90 text-rose-800 border-rose-200',
    dotClass: 'bg-rose-500',
    barClass: 'bg-gradient-to-r from-rose-500 to-rose-600',
    textAccent: 'text-rose-600',
    strokeColor: '#e11d48',
    trackColor: '#ffe4e6',
  },
  Meningioma: {
    label: 'Meningioma',
    shortStatus: 'Terdeteksi Tumor',
    badge: 'Terdeteksi Tumor • Meningioma',
    description:
      'Tumor yang berkembang pada meninges (selaput pelindung otak dan sumsum tulang belakang). Umumnya tumbuh lambat dan sebagian besar bersifat jinak.',
    cardBg: 'bg-gradient-to-br from-amber-50/90 via-white to-amber-50/40',
    cardBorder: 'border-amber-200/90',
    badgeClass: 'bg-amber-100/90 text-amber-900 border-amber-200',
    dotClass: 'bg-amber-500',
    barClass: 'bg-gradient-to-r from-amber-500 to-orange-500',
    textAccent: 'text-amber-600',
    strokeColor: '#d97706',
    trackColor: '#fef3c7',
  },
  'No Tumor': {
    label: 'No Tumor',
    shortStatus: 'Normal',
    badge: 'Normal • Tidak Terdeteksi Tumor',
    description:
      'Model tidak mendeteksi indikasi massa tumor pada citra MRI yang dianalisis. Hasil tetap perlu dikonfirmasi oleh dokter spesialis radiologi.',
    cardBg: 'bg-gradient-to-br from-emerald-50/90 via-white to-teal-50/40',
    cardBorder: 'border-emerald-200/90',
    badgeClass: 'bg-emerald-100/90 text-emerald-800 border-emerald-200',
    dotClass: 'bg-emerald-500',
    barClass: 'bg-gradient-to-r from-emerald-500 to-teal-500',
    textAccent: 'text-emerald-600',
    strokeColor: '#059669',
    trackColor: '#d1fae5',
  },
  Pituitary: {
    label: 'Pituitary',
    shortStatus: 'Terdeteksi Tumor',
    badge: 'Terdeteksi Tumor • Pituitary',
    description:
      'Tumor yang terbentuk di kelenjar pituitari (hipofisis) pada bagian dasar otak. Mayoritas bersifat jinak namun dapat memengaruhi keseimbangan hormon.',
    cardBg: 'bg-gradient-to-br from-indigo-50/90 via-white to-violet-50/40',
    cardBorder: 'border-indigo-200/90',
    badgeClass: 'bg-indigo-100/90 text-indigo-800 border-indigo-200',
    dotClass: 'bg-indigo-500',
    barClass: 'bg-gradient-to-r from-indigo-500 to-violet-600',
    textAccent: 'text-indigo-600',
    strokeColor: '#4f46e5',
    trackColor: '#e0e7ff',
  },
};

export function formatFileSize(bytes) {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
