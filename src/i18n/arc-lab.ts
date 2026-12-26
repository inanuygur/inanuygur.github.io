import type { Locale } from './ui';

const tr = {
  label: 'Etkileşimli RNA yay diyagramı',
  presets: {
    hairpin: 'Saç tokası',
    multiloop: 'Çok kollu yapı',
    hknot: 'H tipi psödodüğüm',
    kissing: 'Öpüşen saç tokaları',
    long: 'Uzun psödodüğüm',
    double: 'Yan yana iki psödodüğüm',
  },
  clear: 'Yayları temizle',
  drawing: 'Omurga üzerinde bazlar ve baz çiftlerini gösteren yaylar. Bazlar arasında sol ve sağ ok tuşlarıyla gezin.',
  legend: 'Gösterim',
  crossing: 'başka bir yayı kesen yay',
  nested: 'hiçbir yayı kesmeyen yay',
  hint: 'Çift kurmak için iki boş baza sırayla tıkla. Çifti silmek için yaya ya da eşli baza tıkla.',
  selected: (n: number) => `Baz ${n} seçildi. Şimdi boş bir baz daha seç.`,
  tooClose: 'Bu iki baz çok yakın. Saç tokası ilmeği için arada en az 3 boş baz gerekir.',
  base: (n: number, letter: string, partner?: number) =>
    `Baz ${n}, ${letter}, ${partner === undefined ? 'boş' : `${partner} numaralı bazla eşli`}`,
  pairs: 'Baz çifti P',
  crossings: 'Kesişen yay çifti',
  loops: 'Sınır döngüsü L',
  genus: 'Cins g',
  genusNote: 'g = (P − L + 1) / 2',
  empty: 'Henüz baz çifti yok.',
  planar: 'İç içe yapı: düzlemde hiç kesişim olmadan çizilebilir.',
  one: (count: number) =>
    `${count} kesişim var ama cins 1. Hepsi tek kulplu bir yüzeyde (simit yüzeyi) kesişmeden çizilebilir.`,
  higher: (count: number, genus: number) =>
    `${count} kesişim, cins ${genus}. Kesişmeden çizmek için ${genus} kulplu bir yüzey gerekir.`,
  explain:
    'Omurgayı tek bir noktaya topla: her yay bu noktadan çıkıp ona dönen bir ilmek olur. İlmekleri ince şerit gibi düşün ve kenarlarını takip et. Kaç ayrı kapalı kenar çıktığını say: bu L. Euler formülü de cinsi verir. Kesişim sayısı çizime bağlıdır, cins bağlı değildir.',
  noscript: 'Bu bölüm JavaScript gerektiriyor.',
};

const en: typeof tr = {
  label: 'Interactive RNA arc diagram',
  presets: {
    hairpin: 'Hairpin',
    multiloop: 'Multiloop',
    hknot: 'H-type pseudoknot',
    kissing: 'Kissing hairpins',
    long: 'Long pseudoknot',
    double: 'Two pseudoknots side by side',
  },
  clear: 'Clear arcs',
  drawing: 'Bases on a backbone, with arcs for the base pairs. Move between bases with the left and right arrow keys.',
  legend: 'Legend',
  crossing: 'arc that crosses another',
  nested: 'arc that crosses none',
  hint: 'Click two free bases to pair them. Click an arc or a paired base to remove the pair.',
  selected: (n) => `Base ${n} selected. Now pick another free base.`,
  tooClose: 'These two bases are too close. A hairpin loop needs at least 3 unpaired bases between them.',
  base: (n, letter, partner) => `Base ${n}, ${letter}, ${partner === undefined ? 'unpaired' : `paired with ${partner}`}`,
  pairs: 'Base pairs P',
  crossings: 'Crossing arc pairs',
  loops: 'Boundary cycles L',
  genus: 'Genus g',
  genusNote: 'g = (P − L + 1) / 2',
  empty: 'No base pairs yet.',
  planar: 'Nested structure: it can be drawn on a plane without crossings.',
  one: (count) =>
    `${count} ${count === 1 ? 'crossing' : 'crossings'}, but genus 1: all of it can be drawn without crossings on a surface with one handle (a torus).`,
  higher: (count, genus) =>
    `${count} crossings, genus ${genus}: drawing it without crossings takes a surface with ${genus} handles.`,
  explain:
    'Shrink the backbone to a single point: every arc becomes a loop that leaves the point and returns to it. Think of the loops as thin ribbons and follow their edges. Count the separate closed edges you get: that is L. Euler’s formula then gives the genus. Crossings depend on how you draw; genus does not.',
  noscript: 'This section needs JavaScript.',
};

export const arcText: Record<Locale, typeof tr> = { en, tr };
