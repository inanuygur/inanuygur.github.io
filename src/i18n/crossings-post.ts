import type { Locale } from './ui';

export type FieldKind = 'tool' | 'bridge' | 'analogy' | 'formula';
export type Glyph = 'rna' | 'dep' | 'knot' | 'fold' | 'mol' | 'celtic';
export type Verdict = 'fpt' | 'hard' | 'npc' | 'open';

interface Step { ask: string; led: string; to: string }
interface Field { name: string; glyph: Glyph; kind: FieldKind; object: string; picture: string; hard: string; lesson: string; later: string }
interface Param { parameter: string; verdict: Verdict; detail: string; compare?: boolean }

interface Text {
  journey: { title: string; steps: Step[] };
  fields: { label: string; object: string; picture: string; hard: string; later: string; kinds: Record<FieldKind, string>; items: Field[] };
  params: { caption: string; parameter: string; result: string; detail: string; verdicts: Record<Verdict, string>; legend: string; rows: Param[] };
}

const tr: Text = {
  journey: {
    title: 'Yazının akışı',
    steps: [
      { ask: 'Kesişim nasıl ölçülür?', led: 'Toplam ve en kötü kenar iki ayrı ölçü', to: 'olculer' },
      { ask: 'Düzlemsellik, graf izomorfizmini çözmeye yardım eder mi?', led: 'Araç olarak değil, ön koşul olarak', to: 'izomorfizm' },
      { ask: 'Aynı desen başka alanlarda var mı?', led: 'Altı alan, tek yapı', to: 'alanlar' },
      { ask: 'RNA araştırmacıları kesişimlerle nasıl başa çıkıyor?', led: 'Cins ve sınıf merdiveni', to: 'rna' },
      { ask: 'Graflarda da böyle bir merdiven var mı?', led: 'Var, ama tanıma algoritması gelmiyor', to: 'merdiven' },
      { ask: 'Cins, kesişim sayısının yerini tutar mı?', led: 'Hayır, farklı şeyleri ölçüyorlar', to: 'cins' },
      { ask: 'Hangi parametre problemi kolaylaştırır?', led: 'GD 2025 sonuçları', to: 'parametreler' },
      { ask: 'Maksimum, toplamdan daha mı zor?', led: 'Bazen; genel bir kural yok', to: 'toplam-maksimum' },
      { ask: 'Pratikte nasıl çözülüyor?', led: 'SAT ve geri izleme', to: 'cozuculer' },
      { ask: 'Gerçek örnekler neden daha kolay?', led: 'Dar sınıflara düşüyorlar', to: 'gercek-ornekler' },
      { ask: 'Geriye hangi soru kalıyor?', led: 'Vertex cover ve k-planerlik', to: 'acik-soru' },
    ],
  },
  fields: {
    label: 'Altı alan',
    object: 'Nesne',
    picture: 'Temsil',
    hard: 'Zor kısım',
    later: 'Not:',
    kinds: { tool: 'yöntem aktarılabilir', bridge: 'kanıtlanmış bağ', analogy: 'yapısal benzerlik', formula: 'kapalı formül' },
    items: [
      {
        name: 'RNA katlanması',
        glyph: 'rna',
        kind: 'tool',
        object: 'RNA zinciri',
        picture: 'yay diyagramı',
        hard: 'kesişen yaylar (psödodüğüm)',
        lesson: 'Yapılar yalnızca kesişim sayısıyla değil, cinsle de sınıflandırılıyor. Psödodüğüm sınıfları iç içe bir merdiven oluşturuyor ve her basamakta polinom zamanlı bir algoritma var.',
        later: 'RNA’da bazların sırası gömülmeyi sabitlediği için cins kolay hesaplanır. Bir grafın cinsini bulmak ise NP-zordur.',
      },
      {
        name: 'Dilbilim',
        glyph: 'dep',
        kind: 'tool',
        object: 'cümle',
        picture: 'bağımlılık ağacı',
        hard: 'kesişen bağlar (projektif olmama)',
        lesson: 'Genel durum yerine, ağaç bankalarındaki çözümlemelerin %95,8–99,8’ini kapsayan dar bir sınıf (1-Endpoint-Crossing) tanımlanmış. Bu sınıfta en iyi ağaç O(n⁴) zamanda bulunuyor.',
        later: 'İncelenen dillerin çoğunda kesişimlerin azlığı ayrı bir kural gerektirmiyor. Bağlar kısa tutuluyor, kısa bağlar da az kesişiyor.',
      },
      {
        name: 'Düğüm teorisi',
        glyph: 'knot',
        kind: 'bridge',
        object: 'düğüm',
        picture: 'diyagram',
        hard: 'en az kesişimli diyagram',
        lesson: 'Diyagram ile düğüm ayrımı, çizim ile graf ayrımına benziyor. İki diyagramın aynı düğümü gösterip göstermediği izomorfizme, en az kesişimli diyagram ise kesişim sayısına karşılık geliyor. Bağların kesişim sayısını bulmak NP-zor (2019).',
        later: 'Graflarla bağ kanıtlanmış durumda: her düzlemsel graf alternating bir bağ diyagramı verir. Alternating bir bağın Jones polinomu da bu grafın Tutte polinomundan elde edilir (Thistlethwaite, 1987).',
      },
      {
        name: 'Origami',
        glyph: 'fold',
        kind: 'analogy',
        object: 'kâğıt',
        picture: 'kırım deseni',
        hard: 'katman sırası',
        lesson: 'Tek bir köşenin düz katlanıp katlanamayacağını basit bir açı kuralı belirliyor (Kawasaki). Bütün desen için aynı soru NP-zor (Bern ve Hayes, 1996). Yerel kurallar sağlansa da katmanların tutarlı bir sırası olmayabiliyor.',
        later: 'Katman sırası bir üst-alt bilgisidir. Bu yüzden origami, k-planerlikten çok düğüm diyagramlarına benzer.',
      },
      {
        name: 'Kimya',
        glyph: 'mol',
        kind: 'tool',
        object: 'molekül',
        picture: 'kanonik etiket (InChI)',
        hard: 'iki molekül aynı mı?',
        lesson: 'Moleküller tek tek karşılaştırılmıyor. Her molekül kanonik bir etikete çevriliyor ve etiketler karşılaştırılıyor. InChI’nin kanonikleştirmesi McKay’in algoritmasına dayanıyor.',
        later: 'Moleküler grafların derecesi düşüktür ve neredeyse hepsi düzlemseldir. İzomorfizm bu sınıflarda zaten polinom zamanlıdır.',
      },
      {
        name: 'Kelt sanatı',
        glyph: 'celtic',
        kind: 'formula',
        object: 'örgü deseni',
        picture: '4-düzenli düzlemsel graf',
        hard: 'kaç ayrı iplik var?',
        lesson: 'İplik sayısı c, desenin altındaki düzlemsel grafın Tutte polinomundan okunuyor: |T(G; −1, −1)| = 2^(c−1). Örgü alternating olduğu için indirgenmiş diyagramı en az kesişimli diyagramdır (Tait sanısı, 1987’de kanıtlandı).',
        later: 'Kolaylık bilinçli bir seçim olmak zorunda değil. Alternating yapı, alt-üst-alt örgü kuralının kendisidir.',
      },
    ],
  },
  params: {
    caption: 'k-planerlik testinin yapısal parametrelere göre karmaşıklığı (Gima, Kobayashi ve Okada, GD 2025)',
    parameter: 'Sabitlenen parametre',
    result: 'Sonuç',
    detail: 'Ayrıntı',
    verdicts: { fpt: 'FPT', hard: 'W[1]-zor', npc: 'NP-complete', open: 'açık' },
    legend: 'FPT: parametre küçükken hızlı, f(p)·poly(n) zamanda. W[1]-zor: yaygın kabul gören varsayımlar altında FPT değil. NP-complete: parametre küçük bir sabitken bile zor.',
    rows: [
      { parameter: 'feedback edge sayısı', verdict: 'fpt', detail: 'k girdinin parçasıyken de' },
      { parameter: 'vertex cover + k', verdict: 'fpt', detail: 'polinom çekirdek: O(vc²·k²·√k) köşe' },
      { parameter: 'treedepth + k', verdict: 'fpt', detail: '' },
      { parameter: 'treedepth tek başına', verdict: 'hard', detail: 'feedback vertex set 2 iken bile' },
      { parameter: 'twin cover', verdict: 'hard', detail: '' },
      { parameter: 'feedback vertex set = 2', verdict: 'npc', detail: 'k = 1 için bile; lcr hiçbir sabit çarpanla yaklaşıklanamıyor' },
      { parameter: 'pathwidth ≤ 4, feedback vertex set ≤ 3', verdict: 'npc', detail: 'k = 1 için, düzlemsele çok yakın graflarda bile' },
      { parameter: 'vertex cover tek başına', verdict: 'open', detail: 'k girdinin parçasıyken; makale bu durumu çözmüyor' },
      { parameter: 'karşılaştırma: kesişim sayısı (toplam), vertex cover', verdict: 'fpt', detail: 'Hliněný ve Sankaran, 2019', compare: true },
    ],
  },
};

const en: Text = {
  journey: {
    title: 'Outline of the post',
    steps: [
      { ask: 'How are crossings measured?', led: 'The total and the worst edge are two measures', to: 'ders' },
      { ask: 'Does planarity help solve graph isomorphism?', led: 'As a precondition, not as a tool', to: 'izomorfizm' },
      { ask: 'Does the same pattern exist in other fields?', led: 'Six fields, one structure', to: 'alanlar' },
      { ask: 'How do RNA researchers deal with crossings?', led: 'Genus and a ladder of classes', to: 'rna' },
      { ask: 'Do graphs have such a ladder too?', led: 'Yes, but without recognition algorithms', to: 'merdiven' },
      { ask: 'Can genus stand in for the crossing number?', led: 'No, they measure different things', to: 'cins' },
      { ask: 'Which parameter makes the problem easier?', led: 'The GD 2025 results', to: 'parametreler' },
      { ask: 'Is a maximum harder than a total?', led: 'Sometimes; there is no general rule', to: 'toplam-maksimum' },
      { ask: 'How is it solved in practice?', led: 'SAT and backtracking', to: 'indirgeme' },
      { ask: 'Why are real instances easier?', led: 'They fall into narrow classes', to: 'doga' },
      { ask: 'Which question remains?', led: 'Vertex cover and k-planarity', to: 'acik-soru' },
    ],
  },
  fields: {
    label: 'Six fields',
    object: 'Object',
    picture: 'Shown as',
    hard: 'Hard part',
    later: 'Note:',
    kinds: { tool: 'method carries over', bridge: 'proven link', analogy: 'structural similarity', formula: 'closed formula' },
    items: [
      {
        name: 'RNA folding',
        glyph: 'rna',
        kind: 'tool',
        object: 'RNA strand',
        picture: 'arc diagram',
        hard: 'crossing arcs (pseudoknot)',
        lesson: 'Structures are classified not only by crossings but also by genus. The pseudoknot classes form a nested ladder, with a polynomial-time algorithm at every step.',
        later: 'In RNA the order of the bases fixes the embedding, so the genus is easy to compute. Finding the genus of a graph is NP-hard.',
      },
      {
        name: 'Linguistics',
        glyph: 'dep',
        kind: 'tool',
        object: 'sentence',
        picture: 'dependency tree',
        hard: 'crossing dependencies (non-projectivity)',
        lesson: 'Instead of the general case, a narrow class (1-Endpoint-Crossing) was defined that covers 95.8–99.8% of the parses in treebanks. Within it the best tree is found in O(n⁴) time.',
        later: 'In most of the languages studied, the scarcity of crossings needs no separate rule. Dependencies are kept short, and short links cross less.',
      },
      {
        name: 'Knot theory',
        glyph: 'knot',
        kind: 'bridge',
        object: 'knot',
        picture: 'diagram',
        hard: 'diagram with the fewest crossings',
        lesson: 'The distinction between diagram and knot resembles that between drawing and graph. Whether two diagrams show the same knot corresponds to isomorphism, and the diagram with the fewest crossings to the crossing number. Finding the crossing number of a link is NP-hard (2019).',
        later: 'The link to graphs is proven: every planar graph gives an alternating link diagram, and the Jones polynomial of an alternating link is obtained from the Tutte polynomial of that graph (Thistlethwaite, 1987).',
      },
      {
        name: 'Origami',
        glyph: 'fold',
        kind: 'analogy',
        object: 'paper',
        picture: 'crease pattern',
        hard: 'layer order',
        lesson: 'A simple angle rule decides whether a single vertex can be folded flat (Kawasaki). The same question for the whole pattern is NP-hard (Bern and Hayes, 1996). Even when the local rules hold, the layers may have no consistent order.',
        later: 'Layer order is over-under information, so origami resembles knot diagrams more than k-planarity.',
      },
      {
        name: 'Chemistry',
        glyph: 'mol',
        kind: 'tool',
        object: 'molecule',
        picture: 'canonical label (InChI)',
        hard: 'are two molecules the same?',
        lesson: 'Molecules are not compared pair by pair. Each one is turned into a canonical label, and the labels are compared. InChI’s canonicalization is based on McKay’s algorithm.',
        later: 'Molecular graphs have low degree and almost all of them are planar. In these classes isomorphism already takes polynomial time.',
      },
      {
        name: 'Celtic art',
        glyph: 'celtic',
        kind: 'formula',
        object: 'knotwork pattern',
        picture: '4-regular planar graph',
        hard: 'how many separate strands are there?',
        lesson: 'The number of strands c can be read from the Tutte polynomial of the planar graph under the pattern: |T(G; −1, −1)| = 2^(c−1). Because the weave is alternating, its reduced diagram has the fewest crossings (Tait’s conjecture, proven in 1987).',
        later: 'The easy case need not be a deliberate choice. The alternating structure is the over-under-over weaving rule itself.',
      },
    ],
  },
  params: {
    caption: 'Complexity of testing k-planarity under structural parameters (Gima, Kobayashi and Okada, GD 2025)',
    parameter: 'Fixed parameter',
    result: 'Result',
    detail: 'Detail',
    verdicts: { fpt: 'FPT', hard: 'W[1]-hard', npc: 'NP-complete', open: 'open' },
    legend: 'FPT: fast when the parameter is small, in f(p)·poly(n) time. W[1]-hard: not FPT under widely accepted assumptions. NP-complete: hard even when the parameter is a small constant.',
    rows: [
      { parameter: 'feedback edge number', verdict: 'fpt', detail: 'also with k part of the input' },
      { parameter: 'vertex cover + k', verdict: 'fpt', detail: 'polynomial kernel: O(vc²·k²·√k) vertices' },
      { parameter: 'treedepth + k', verdict: 'fpt', detail: '' },
      { parameter: 'treedepth alone', verdict: 'hard', detail: 'even when the feedback vertex set is 2' },
      { parameter: 'twin cover', verdict: 'hard', detail: '' },
      { parameter: 'feedback vertex set = 2', verdict: 'npc', detail: 'even for k = 1; lcr cannot be approximated within any constant factor' },
      { parameter: 'pathwidth ≤ 4, feedback vertex set ≤ 3', verdict: 'npc', detail: 'for k = 1, even on graphs very close to planar' },
      { parameter: 'vertex cover alone', verdict: 'open', detail: 'with k part of the input; not settled by the paper' },
      { parameter: 'for comparison: crossing number (total), vertex cover', verdict: 'fpt', detail: 'Hliněný and Sankaran, 2019', compare: true },
    ],
  },
};

export const crossingsText: Record<Locale, Text> = { en, tr };
