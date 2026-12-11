import type { L } from '.'

export const ui = {
  appName: 'KendaliLab',
  tagline: { id: 'Belajar sistem kendali dari nol sampai mahir', en: 'Learn control systems from zero to expert' },
  navHome: { id: 'Beranda', en: 'Home' },
  navLearn: { id: 'Belajar', en: 'Learn' },
  navTrainer: { id: 'E-Trainer', en: 'E-Trainer' },
  navProgress: { id: 'Progres', en: 'Progress' },
  navRefs: { id: 'Referensi', en: 'References' },
  themeLight: { id: 'Mode terang', en: 'Light mode' },
  themeDark: { id: 'Mode gelap', en: 'Dark mode' },
  lessonDone: { id: 'Tandai selesai', en: 'Mark as complete' },
  lessonDoneYes: { id: 'Selesai', en: 'Completed' },
  next: { id: 'Berikutnya', en: 'Next' },
  prev: { id: 'Sebelumnya', en: 'Previous' },
  minutes: { id: '{n} menit', en: '{n} min' },
  comingSoon: { id: 'Segera hadir', en: 'Coming soon' },
  objectives: { id: 'Setelah bab ini Anda dapat', en: 'After this lesson you can' },
  quiz: { id: 'Cek pemahaman', en: 'Check your understanding' },
  check: { id: 'Periksa', en: 'Check' },
  tryAgain: { id: 'Coba lagi', en: 'Try again' },
  openTrainer: { id: 'Buka di E-Trainer', en: 'Open in the E-Trainer' },
  onThisPage: { id: 'Di halaman ini', en: 'On this page' },
} satisfies Record<string, L>

export type UIKey = keyof typeof ui
