export const locales = ['en', 'tr'] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = 'en';

export const ui = {
  en: {
    'site.title': 'Bahrem İnan Uygur',
    'site.description': 'Personal website of Bahrem İnan Uygur: avionics software engineer and M.Sc. student working on GNSS/INS sensor fusion.',
    'nav.projects': 'Projects',
    'nav.research': 'Research',
    'nav.blog': 'Blog',
    'nav.cv': 'CV',
    'nav.label': 'Main navigation',
    'lang.switch': 'Türkçe',
    'lang.switchLabel': 'Switch to Turkish',
    'theme.toggle': 'Toggle light and dark theme',
    'footer.rights': 'All rights reserved.',
    'home.viewCv': 'View CV',
    'home.featured': 'Featured projects',
    'home.recent': 'Recent posts',
    'home.comingSoon': 'Coming soon.',
    'home.allProjects': 'All projects',
    'home.allPosts': 'All posts',
    'projects.title': 'Projects',
    'projects.intro': 'Selected projects and experiments.',
    'projects.empty': 'Projects are coming soon.',
    'projects.repo': 'Repository',
    'projects.demo': 'Demo',
    'research.title': 'Research',
    'research.intro': 'Current graduate research.',
    'research.thesis': 'Thesis',
    'research.advisor': 'Advisor',
    'research.publications': 'Publications',
    'research.publicationsSoon': 'Publications coming soon.',
    'blog.title': 'Blog',
    'blog.intro': 'Notes on embedded software, navigation and machine learning.',
    'blog.empty': 'No posts yet. Coming soon.',
    'blog.back': 'Back to blog',
    'blog.rss': 'Subscribe via RSS',
    'subscribe.title': 'Subscribe via RSS',
    'subscribe.intro': 'Get new posts in your feed reader as soon as they are published.',
    'subscribe.how': 'Copy the address below and add it to a feed reader such as Feedly, Inoreader or NetNewsWire:',
    'cv.title': 'CV',
    'cv.education': 'Education',
    'cv.experience': 'Experience',
    'cv.skills': 'Skills',
    'cv.languages': 'Languages',
    'cv.certifications': 'Certifications',
    'cv.coursework': 'Selected coursework',
    'contact.email': 'Email',
    'contact.linkedin': 'LinkedIn',
    'contact.github': 'GitHub',
  },
  tr: {
    'site.title': 'Bahrem İnan Uygur',
    'site.description': 'Bahrem İnan Uygur kişisel web sitesi: aviyonik yazılım mühendisi ve GNSS/INS sensör füzyonu üzerine çalışan yüksek lisans öğrencisi.',
    'nav.projects': 'Projeler',
    'nav.research': 'Araştırma',
    'nav.blog': 'Blog',
    'nav.cv': 'Özgeçmiş',
    'nav.label': 'Ana gezinme',
    'lang.switch': 'English',
    'lang.switchLabel': 'İngilizceye geç',
    'theme.toggle': 'Açık ve koyu temayı değiştir',
    'footer.rights': 'Tüm hakları saklıdır.',
    'home.viewCv': 'Özgeçmişi gör',
    'home.featured': 'Öne çıkan projeler',
    'home.recent': 'Son yazılar',
    'home.comingSoon': 'Yakında.',
    'home.allProjects': 'Tüm projeler',
    'home.allPosts': 'Tüm yazılar',
    'projects.title': 'Projeler',
    'projects.intro': 'Seçilmiş projeler ve denemeler.',
    'projects.empty': 'Projeler yakında eklenecek.',
    'projects.repo': 'Depo',
    'projects.demo': 'Demo',
    'research.title': 'Araştırma',
    'research.intro': 'Güncel yüksek lisans araştırması.',
    'research.thesis': 'Tez',
    'research.advisor': 'Danışman',
    'research.publications': 'Yayınlar',
    'research.publicationsSoon': 'Yayınlar yakında eklenecek.',
    'blog.title': 'Blog',
    'blog.intro': 'Gömülü yazılım, navigasyon ve makine öğrenmesi üzerine notlar.',
    'blog.empty': 'Henüz yazı yok. Yakında.',
    'blog.back': 'Bloga dön',
    'blog.rss': 'RSS ile abone ol',
    'subscribe.title': 'RSS ile abone ol',
    'subscribe.intro': 'Yeni yazılar yayınlandığı anda akış okuyucuna düşsün.',
    'subscribe.how': 'Aşağıdaki adresi kopyalayıp Feedly, Inoreader ya da NetNewsWire gibi bir akış okuyucuya ekle:',
    'cv.title': 'Özgeçmiş',
    'cv.education': 'Eğitim',
    'cv.experience': 'Deneyim',
    'cv.skills': 'Yetenekler',
    'cv.languages': 'Diller',
    'cv.certifications': 'Sertifikalar',
    'cv.coursework': 'Seçilmiş dersler',
    'contact.email': 'E-posta',
    'contact.linkedin': 'LinkedIn',
    'contact.github': 'GitHub',
  },
} as const satisfies Record<Locale, Record<string, string>>;

export type UIKey = keyof (typeof ui)['en'];

export function t(locale: Locale, key: UIKey): string {
  return ui[locale][key] ?? ui[defaultLocale][key];
}

export function isLocale(value: string | undefined): value is Locale {
  return value !== undefined && (locales as readonly string[]).includes(value);
}

export function stripLocale(pathname: string): string {
  const stripped = pathname.replace(/^\/tr(?=\/|$)/, '');
  return stripped === '' ? '/' : stripped;
}

export function localizePath(locale: Locale, path: string): string {
  const clean = path.startsWith('/') ? path : `/${path}`;
  if (locale === defaultLocale) return clean;
  return clean === '/' ? '/tr/' : `/tr${clean}`;
}
