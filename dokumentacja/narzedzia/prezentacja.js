// Generuje prezentację projektu (PowerPoint).
// Użycie: node prezentacja.js <katalog_projektu> [apply_theme.js]
// Wymaga pakietu pptxgenjs (npm install pptxgenjs).
const fs = require('fs');
const path = require('path');
const pptxgen = require('pptxgenjs');

const PROJ = process.argv[2] || '.';
const APPLY_THEME = process.argv[3];
const IMG = path.join(PROJ, 'dokumentacja', 'obrazy');
const RES = path.join(PROJ, 'wyniki');
const OUT = path.join(PROJ, 'dokumentacja', 'Prezentacja_ACO_TSP.pptx');

// ---------- motyw: kolory mrowiska, pożywienia i feromonu z aplikacji ----------
const HEX = {
  dk1: '2B1D14', lt1: 'FFFFFF', dk2: '5A4636', lt2: 'F3EEE7',
  accent1: 'C46A1B', accent2: '7B3FA0', accent3: '3E7D3A', accent4: 'C0392B',
  accent5: '8C7B6B', accent6: '1F6F8B', hlink: '1F6F8B', folHlink: '7B3FA0',
};
const THEME = { name: 'Mrowisko', headFontFace: 'Cambria', bodyFontFace: 'Calibri', colors: HEX };

const pres = new pptxgen();
pres.layout = 'LAYOUT_WIDE'; // 13,33" x 7,5"
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
pres.title = 'Algorytm mrówkowy (ACO) dla problemu komiwojażera';
pres.subject = 'Algorytmy inteligentne inspirowane naturą';
const C = pres.SchemeColor;
const W = 13.333;

// ---------- dane ----------
const csv = (name) => fs.readFileSync(path.join(RES, name), 'utf8').trim().split(/\r?\n/).slice(1).map((l) => l.split(';'));
const small = csv('wyniki_male.csv');
const large = csv('wyniki_duze.csv');
const conv = csv('wyniki_zbieznosc.csv');
const block = csv('wyniki_blokada.csv');
const num = (v) => Number(v);
const pl = (v, d = 1) => Number(v).toFixed(d).replace('.', ',');
const pick = (rows, n, a, col) => num(rows.find((r) => r[0] === String(n) && r[1] === a)[col]);
const acoSmallGap = small.filter((r) => r[1] === 'ACO').map((r) => num(r[2]));
const acoSmallMean = acoSmallGap.reduce((a, b) => a + b, 0) / acoSmallGap.length;
const slowdown = pick(large, 100, 'ACO', 3) / pick(large, 100, '2-opt', 3);

function img(name) {
  const b = fs.readFileSync(path.join(IMG, name));
  return { path: path.join(IMG, name), ratio: b.readUInt32BE(20) / b.readUInt32BE(16) };
}

// ---------- układy slajdów ----------
const FOOT = 'Algorytm mrówkowy (ACO) – problem komiwojażera';
pres.defineSlideMaster({
  title: 'Tytułowy ciemny',
  background: { color: C.text1 },
  objects: [
    { placeholder: { options: { name: 'title', type: 'title', x: 0.7, y: 2.0, w: 7.0, h: 2.2, fontSize: 40, bold: true, color: C.background1, valign: 'bottom', fontFace: 'Cambria' }, text: '' } },
    { placeholder: { options: { name: 'body', type: 'body', x: 0.7, y: 4.35, w: 7.0, h: 1.4, fontSize: 18, color: 'E8D9C4', valign: 'top' }, text: '' } },
  ],
});
pres.defineSlideMaster({
  title: 'Treść',
  background: { color: C.background1 },
  objects: [
    { placeholder: { options: { name: 'title', type: 'title', x: 0.6, y: 0.35, w: 12.1, h: 0.9, fontSize: 34, bold: true, color: C.text1, valign: 'middle', fontFace: 'Cambria', margin: 0 }, text: '' } },
    { text: { text: FOOT, options: { x: 0.6, y: 7.05, w: 8, h: 0.3, fontSize: 10, color: C.accent5, margin: 0 } } },
  ],
  slideNumber: { x: 12.2, y: 7.05, w: 0.6, h: 0.3, fontSize: 10, color: C.accent5, align: 'right' },
});
pres.defineSlideMaster({
  title: 'Treść ciemna',
  background: { color: C.text1 },
  objects: [
    { placeholder: { options: { name: 'title', type: 'title', x: 0.6, y: 0.35, w: 12.1, h: 0.9, fontSize: 34, bold: true, color: C.background1, valign: 'middle', fontFace: 'Cambria', margin: 0 }, text: '' } },
  ],
  slideNumber: { x: 12.2, y: 7.05, w: 0.6, h: 0.3, fontSize: 10, color: 'BFAE9A', align: 'right' },
});

// ---------- elementy pomocnicze ----------
let section = '';
function slide(master, title, sectionTitle) {
  if (sectionTitle && sectionTitle !== section) { pres.addSection({ title: sectionTitle }); section = sectionTitle; }
  const s = pres.addSlide({ masterName: master, sectionTitle: section });
  if (title) s.addText(title, { placeholder: 'title' });
  return s;
}
const T = (s, text, o) => s.addText(text, { isTextBox: true, margin: 0, fontSize: 16, color: C.text1, valign: 'top', ...o });
function card(s, x, y, w, h, fill = C.background2, name = 'karta') {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.12, fill: { color: fill }, line: { type: 'none' }, objectName: name });
}
function circleNum(s, x, y, n, color = C.accent1, d = 0.55) {
  s.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color }, line: { type: 'none' }, objectName: `numer ${n}` });
  s.addText(String(n), { isTextBox: true, x, y, w: d, h: d, margin: 0, align: 'center', valign: 'middle', fontSize: 18, bold: true, color: C.background1 });
}
function picture(s, name, x, y, w, caption) {
  const { path: p, ratio } = img(name);
  const h = w * ratio;
  s.addImage({ path: p, x, y, w, h, altText: caption || name, objectName: name });
  s.addShape(pres.shapes.RECTANGLE, { x, y, w, h, fill: { type: 'none' }, line: { color: 'D8CFC4', width: 0.75 }, objectName: 'ramka' });
  if (caption) T(s, caption, { x, y: y + h + 0.08, w, h: 0.35, fontSize: 12, color: C.text2, italic: true });
  return h;
}
const CHART_TXT = { catAxisLabelFontFace: '+mn-lt', valAxisLabelFontFace: '+mn-lt', legendFontFace: '+mn-lt', titleFontFace: '+mn-lt',
  dataLabelFontFace: '+mn-lt', catAxisLabelColor: HEX.dk2, valAxisLabelColor: HEX.dk2, catAxisLabelFontSize: 12, valAxisLabelFontSize: 12,
  titleFontSize: 14, titleColor: HEX.dk1, dataLabelFontSize: 12, dataLabelColor: HEX.dk1, legendFontSize: 12,
  valGridLine: { color: 'E4DDD3', size: 0.5 }, catGridLine: { style: 'none' },
  // jawne formaty liczb - domyślny format bywa źle odczytywany przez polską wersję PowerPointa
  valAxisLabelFormatCode: '0', catLabelFormatCode: '0', dataLabelFormatCode: '0' };

// ===================================================================
// 1. Tytuł
let s = slide('Tytułowy ciemny', null, 'Wprowadzenie');
s.addText('Algorytm mrówkowy (ACO) dla problemu komiwojażera', { placeholder: 'title' });
s.addText([
  { text: 'Algorytmy inteligentne inspirowane naturą', options: { breakLine: true } },
  { text: '[imię i nazwisko], [imię i nazwisko]  ·  grupa [nr]', options: { fontSize: 15, color: 'BFAE9A' } },
], { placeholder: 'body' });
{
  const { path: p, ratio } = img('gui_iter100.png');
  const w = 4.9, h = w * ratio;
  s.addImage({ path: p, x: 8.0, y: (7.5 - h) / 2, w, h, rounding: false, altText: 'Aplikacja: trasa kolonii po 100 iteracjach', objectName: 'zrzut aplikacji' });
}
s.addNotes('Temat: zastosowanie algorytmu mrówkowego do problemu komiwojażera. Pokażę problem, algorytm (grupa, wariant, wzory), wizualizację w Pygame i wstępne wyniki porównania z innymi metodami.');

// 2. Problem
s = slide('Treść', 'Problem: najkrótsza trasa z mrowiska i z powrotem', 'Wprowadzenie');
T(s, [
  { text: 'Plansza: mrowisko i n punktów z pożywieniem', options: { bullet: true, breakLine: true } },
  { text: 'Trasa zaczyna się w mrowisku, odwiedza każdy punkt dokładnie raz i wraca', options: { bullet: true, breakLine: true } },
  { text: 'Cel: najmniejsza suma odległości euklidesowych', options: { bullet: true } },
], { x: 0.6, y: 1.55, w: 5.7, h: 1.6, paraSpaceAfter: 8 });
{
  const { path: p, ratio } = img('wzor_tsp.png');
  card(s, 0.6, 3.25, 5.7, 1.25);
  s.addImage({ path: p, x: 0.85, y: 3.25 + (1.25 - 5.2 * ratio) / 2, w: 5.2, h: 5.2 * ratio, altText: 'Wzór: długość trasy do minimalizacji', objectName: 'wzór TSP' });
}
T(s, '6,5·10¹¹', { x: 0.6, y: 4.8, w: 5.7, h: 0.95, fontSize: 54, bold: true, color: C.accent1, fontFace: 'Cambria' });
T(s, 'różnych tras już dla 15 punktów (n!/2) – problem NP-trudny, przegląd zupełny działa tylko do ok. 10 punktów', { x: 0.6, y: 5.8, w: 5.7, h: 0.9, fontSize: 15, color: C.text2 });
picture(s, 'gui_start.png', 6.75, 1.55, 6.0, 'Plansza w aplikacji: mrowisko (brązowe) i 15 punktów z pożywieniem');
s.addNotes('Problem komiwojażera w wersji z mrowiskiem. Liczba tras rośnie jak silnia, dla 15 punktów to ponad 650 miliardów tras, więc potrzebne są heurystyki.');

// 3. Uzasadnienie
s = slide('Treść', 'Dlaczego ten temat', 'Wprowadzenie');
[
  ['Trudny problem', 'TSP jest NP-trudny – dokładne metody szybko przestają wystarczać. To naturalne pole dla algorytmów inspirowanych naturą.'],
  ['Praktyczne zastosowania', 'Trasy dostaw i odbioru odpadów, kolejność wiercenia płytek PCB, ruch głowicy maszyn CNC.'],
  ['ACO powstał dla TSP', 'M. Dorigo pokazał pierwszy algorytm mrówkowy właśnie na TSP (1992) – łatwo porównać się z literaturą.'],
  ['Widać, jak działa', 'Mrowisko, pożywienie i feromon można narysować wprost, a wyniki zmierzyć względem optimum i klasycznych heurystyk.'],
].forEach(([h, d], i) => {
  const x = 0.6 + (i % 2) * 6.2, y = 1.6 + Math.floor(i / 2) * 2.65;
  card(s, x, y, 5.9, 2.35);
  circleNum(s, x + 0.35, y + 0.35, i + 1);
  T(s, h, { x: x + 1.1, y: y + 0.38, w: 4.5, h: 0.5, fontSize: 22, bold: true, fontFace: 'Cambria' });
  T(s, d, { x: x + 1.1, y: y + 0.95, w: 4.5, h: 1.25, fontSize: 16, color: C.text2 });
});
s.addNotes('Cztery powody wyboru tematu: trudność problemu, zastosowania, historyczny związek ACO z TSP oraz to, że działanie algorytmu dobrze się wizualizuje i mierzy.');

// 4. Inspiracja biologiczna
s = slide('Treść', 'Inspiracja: mrówki znajdują krótszą drogę', 'Algorytm');
card(s, 0.6, 1.6, 6.3, 4.9);
{
  // podwójny mostek: krótka i długa droga między mrowiskiem a pożywieniem
  const ax = 1.3, ay = 4.3, fx = 6.1, fy = 4.3;
  s.addShape(pres.shapes.LINE, { x: ax, y: ay - 1.9, w: 2.4, h: 1.9, flipV: true, line: { color: HEX.accent2, width: 1.5, transparency: 40 }, objectName: 'długa droga 1' });
  s.addShape(pres.shapes.LINE, { x: ax + 2.4, y: ay - 1.9, w: 2.4, h: 1.9, line: { color: HEX.accent2, width: 1.5, transparency: 40 }, objectName: 'długa droga 2' });
  s.addShape(pres.shapes.LINE, { x: ax, y: ay, w: fx - ax, h: 0, line: { color: HEX.accent2, width: 9 }, objectName: 'krótka droga' });
  s.addShape(pres.shapes.OVAL, { x: ax - 0.45, y: ay - 0.45, w: 0.9, h: 0.9, fill: { color: '96603A' }, line: { color: '5E3A1F', width: 2 }, objectName: 'mrowisko' });
  s.addShape(pres.shapes.OVAL, { x: fx - 0.35, y: fy - 0.35, w: 0.7, h: 0.7, fill: { color: HEX.accent3 }, line: { color: '24521F', width: 2 }, objectName: 'pożywienie' });
  T(s, 'mrowisko', { x: ax - 0.7, y: ay + 0.55, w: 1.4, h: 0.35, fontSize: 13, align: 'center', color: C.text2 });
  T(s, 'pożywienie', { x: fx - 0.7, y: fy + 0.55, w: 1.4, h: 0.35, fontSize: 13, align: 'center', color: C.text2 });
  T(s, 'długa droga – mało feromonu', { x: 2.2, y: 1.85, w: 3.0, h: 0.35, fontSize: 13, align: 'center', color: C.text2, italic: true });
  T(s, 'krótka droga – dużo feromonu', { x: 2.2, y: 3.75, w: 3.0, h: 0.35, fontSize: 14, align: 'center', bold: true, color: C.accent2 });
  T(s, 'Doświadczenie z podwójnym mostkiem (Goss i in., 1989)', { x: 0.9, y: 5.75, w: 5.7, h: 0.4, fontSize: 12, color: C.accent5, italic: true });
}
[
  ['Mrówka zostawia feromon', 'Inne mrówki chętniej wybierają ścieżki, na których feromonu jest więcej (stygmergia).'],
  ['Krótsza droga wygrywa', 'Na krótszej drodze mrówki szybciej wracają, więc gromadzi się na niej więcej feromonu.'],
  ['Feromon paruje', 'Rzadko używane, dłuższe ścieżki stopniowo zanikają – kolonia skupia się na najlepszej.'],
].forEach(([h, d], i) => {
  const y = 1.7 + i * 1.6;
  circleNum(s, 7.4, y, i + 1, C.accent2);
  T(s, h, { x: 8.2, y: y + 0.02, w: 4.5, h: 0.45, fontSize: 20, bold: true, fontFace: 'Cambria' });
  T(s, d, { x: 8.2, y: y + 0.5, w: 4.5, h: 0.95, fontSize: 15, color: C.text2 });
});
s.addNotes('Biologiczna podstawa: feromon i jego parowanie. Krótsza droga szybciej gromadzi feromon, bo mrówki częściej ją przechodzą. Algorytm przenosi ten mechanizm na trasy w grafie.');

// 5. Grupa algorytmu
s = slide('Treść', 'Grupa algorytmów i użyty wariant', 'Algorytm');
{
  const box = (x, y, w, text, style = 'normal') => {
    const fill = style === 'main' ? C.accent1 : style === 'path' ? 'F6E3D1' : C.background2;
    const color = style === 'main' ? C.background1 : C.text1;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h: 0.62, rectRadius: 0.1, fill: { color: fill },
      line: style === 'path' ? { color: HEX.accent1, width: 1.5 } : { type: 'none' }, objectName: text });
    s.addText(text, { isTextBox: true, x, y, w, h: 0.62, margin: 0.05, align: 'center', valign: 'middle', fontSize: 15,
      bold: style !== 'normal', color });
  };
  const line = (x1, y1, x2, y2, hi) => s.addShape(pres.shapes.LINE, { x: Math.min(x1, x2), y: y1, w: Math.abs(x2 - x1) || 0.001, h: y2 - y1,
    flipH: x2 < x1, line: { color: hi ? HEX.accent1 : 'BFB3A5', width: hi ? 2 : 1 }, objectName: 'połączenie' });
  // poziomy drzewa
  box(4.4, 1.5, 4.5, 'Algorytmy inspirowane naturą', 'path');
  const l2 = [[0.9, 'Ewolucyjne (GA, ES)'], [4.9, 'Inteligencja roju'], [8.9, 'Inne (SA, AIS)']];
  l2.forEach(([x, t], i) => { line(6.65, 2.12, x + 1.75, 2.6, i === 1); box(x, 2.6, 3.5, t, i === 1 ? 'path' : 'normal'); });
  const l3 = [[3.4, 'PSO'], [5.4, 'ABC'], [7.4, 'ACO – kolonia mrówek']];
  l3.forEach(([x, t], i) => { const w = i === 2 ? 2.8 : 1.7; line(6.65, 3.22, x + w / 2, 3.7, i === 2); box(x, 3.7, w, t, i === 2 ? 'path' : 'normal'); });
  const l4 = ['Ant System', 'Elitist AS', 'Rank-based AS', 'Ant Colony System', 'MAX–MIN AS'];
  l4.forEach((t, i) => { const x = 0.75 + i * 2.4; line(8.8, 4.32, x + 1.05, 4.85, i === 1); box(x, 4.85, 2.1, t, i === 1 ? 'main' : 'normal'); });
  T(s, '▲ wariant użyty w projekcie', { x: 2.55, y: 5.55, w: 3.0, h: 0.35, fontSize: 13, bold: true, color: C.accent1 });
  card(s, 0.6, 6.0, 12.1, 0.85, 'F6E3D1');
  T(s, [
    { text: 'Elitist Ant System', options: { bold: true } },
    { text: ' = Ant System + dodatkowy feromon na najlepszej dotąd trasie (waga e), u nas także z dolnym ograniczeniem feromonu τ_min. Metaheurystyka populacyjna i konstrukcyjna: każda mrówka buduje całe rozwiązanie.' },
  ], { x: 0.85, y: 6.08, w: 11.6, h: 0.7, fontSize: 14, valign: 'middle' });
}
s.addNotes('Klasyfikacja: algorytmy inspirowane naturą, grupa inteligencji roju, rodzina ACO. Wariant: Elitist Ant System (Dorigo 1992/1996). Wybraliśmy go, bo feromon odkładają wszystkie mrówki, co dobrze widać na planszy, a strategia elitarna przyspiesza zbieżność.');

// 6. Wzory
s = slide('Treść', 'Wzory algorytmu', 'Algorytm');
{
  card(s, 0.6, 1.55, 5.9, 3.0);
  T(s, 'Reguła wyboru następnego punktu', { x: 0.9, y: 1.75, w: 5.3, h: 0.45, fontSize: 20, bold: true, fontFace: 'Cambria' });
  const a = img('wzor_p.png');
  s.addImage({ path: a.path, x: 0.95, y: 2.4, w: 5.0, h: 5.0 * a.ratio, altText: 'Wzór na prawdopodobieństwo wyboru', objectName: 'wzór p' });
  T(s, 'wybór metodą ruletki spośród nieodwiedzonych punktów', { x: 0.9, y: 3.95, w: 5.3, h: 0.4, fontSize: 14, color: C.text2, italic: true });

  card(s, 6.8, 1.55, 5.9, 3.0);
  T(s, 'Aktualizacja feromonu po iteracji', { x: 7.1, y: 1.75, w: 5.3, h: 0.45, fontSize: 20, bold: true, fontFace: 'Cambria' });
  const b = img('wzor_tau.png');
  s.addImage({ path: b.path, x: 7.1, y: 2.35, w: 5.3, h: 5.3 * b.ratio, altText: 'Wzór aktualizacji feromonu', objectName: 'wzór tau' });
  const c = img('wzor_dtau.png');
  s.addImage({ path: c.path, x: 7.15, y: 3.45, w: 1.4, h: 1.4 * c.ratio, altText: 'Wzór na ilość feromonu od mrówki', objectName: 'wzór dtau' });
  T(s, 'parowanie + feromon od każdej mrówki + wzmocnienie najlepszej trasy', { x: 8.75, y: 3.5, w: 3.7, h: 0.8, fontSize: 14, color: C.text2, italic: true });

  const rows = [
    ['τ', 'feromon na krawędzi', 'α', 'waga feromonu (1)', 'ρ', 'parowanie (0,3)'],
    ['η = 1/d', 'widoczność', 'β', 'waga odległości (3)', 'Q', 'ilość feromonu (1)'],
    ['L_k', 'długość trasy mrówki k', 'm', 'liczba mrówek (20)', 'e', 'waga najlepszej trasy (1)'],
  ];
  const cell = (t, sym) => ({ text: t, options: { bold: sym, color: sym ? HEX.accent1 : HEX.dk1, fontSize: 15, fontFace: sym ? 'Cambria' : 'Calibri' } });
  s.addTable(rows.map((r) => r.map((t, i) => cell(t, i % 2 === 0))), {
    x: 0.6, y: 4.85, w: 12.1, colW: [1.1, 2.95, 0.7, 3.2, 0.7, 3.45], rowH: 0.48,
    border: { type: 'solid', color: 'E4DDD3', pt: 0.75 }, valign: 'middle', margin: 0.06, objectName: 'objaśnienie symboli',
  });
}
s.addNotes('Dwa kluczowe wzory. Prawdopodobieństwo wyboru rośnie z feromonem i maleje z odległością; alfa i beta ustalają, co jest ważniejsze. Po iteracji feromon paruje, każda mrówka dokłada Q/L_k, a najlepsza trasa dostaje dodatkowe e·Q/L_best. W nawiasach wartości domyślne.');

// 7. Iteracja
s = slide('Treść', 'Jedna iteracja algorytmu', 'Algorytm');
{
  const steps = [
    ['Budowa tras', 'każda z m mrówek startuje w mrowisku i wybiera punkty wg p_ij'],
    ['Parowanie', 'τ ← (1 − ρ)·τ na wszystkich krawędziach'],
    ['Odkładanie', 'każda mrówka dodaje Q / L_k na swojej trasie'],
    ['Wzmocnienie', 'najlepsza dotąd trasa dostaje e · Q / L_best'],
  ];
  steps.forEach(([h, d], i) => {
    const x = 0.6 + i * 3.15;
    card(s, x, 1.7, 2.75, 2.6);
    circleNum(s, x + 0.25, 1.95, i + 1);
    T(s, h, { x: x + 0.25, y: 2.65, w: 2.3, h: 0.45, fontSize: 20, bold: true, fontFace: 'Cambria' });
    T(s, d, { x: x + 0.25, y: 3.15, w: 2.3, h: 1.05, fontSize: 15, color: C.text2 });
    if (i < 3) s.addShape(pres.shapes.RIGHT_ARROW, { x: x + 2.8, y: 2.85, w: 0.3, h: 0.35, fill: { color: C.accent1 }, line: { type: 'none' }, objectName: 'strzałka' });
  });
  T(s, '↻  powtarzaj T razy (w eksperymentach T = 100); wynik: najlepsza znaleziona trasa', { x: 0.6, y: 4.5, w: 12.1, h: 0.45, fontSize: 16, color: C.accent1, bold: true });
  const params = [['m', '20'], ['α', '1'], ['β', '3'], ['ρ', '0,3'], ['e', '1'], ['τ₀', '1/(n·L_NN)']];
  T(s, 'Parametry domyślne', { x: 0.6, y: 5.25, w: 4, h: 0.4, fontSize: 14, color: C.text2 });
  params.forEach(([k, v], i) => {
    const x = 0.6 + i * 2.05;
    card(s, x, 5.7, 1.85, 1.0, 'F6E3D1');
    T(s, k, { x, y: 5.75, w: 1.85, h: 0.45, fontSize: 18, bold: true, align: 'center', color: C.accent1, fontFace: 'Cambria' });
    T(s, v, { x, y: 6.2, w: 1.85, h: 0.4, fontSize: 15, align: 'center' });
  });
}
s.addNotes('Iteracja ma dwa etapy: budowa tras przez wszystkie mrówki i aktualizacja feromonu. W kodzie to metody construct_tours i update_pheromone, co pozwoliło pokazać animację mrówek pomiędzy nimi. Feromon początkowy zależy od długości trasy najbliższego sąsiada.');

// 8. Wizualizacja
s = slide('Treść', 'Wizualizacja w Pygame: feromon skupia się na trasie', 'Wizualizacja');
picture(s, 'gui_iter3.png', 0.6, 1.5, 5.95, 'Po 3 iteracjach – feromon (fioletowy) rozłożony na wielu ścieżkach');
picture(s, 'gui_iter100.png', 6.75, 1.5, 5.95, 'Po 100 iteracjach – feromon na krawędziach krótkiej trasy (czerwona)');
[['7B3FA0', 'feromon (grubość ~ ilość)'], ['C0392B', 'najlepsza trasa'], ['96603A', 'mrowisko'], ['3E7D3A', 'pożywienie']].forEach(([col, t], i) => {
  const x = 0.6 + i * 3.1;
  s.addShape(pres.shapes.OVAL, { x, y: 5.95, w: 0.32, h: 0.32, fill: { color: col }, line: { type: 'none' }, objectName: 'legenda' });
  T(s, t, { x: x + 0.45, y: 5.93, w: 2.6, h: 0.4, fontSize: 15, valign: 'middle' });
});
T(s, 'Suwaki α, β, ρ i liczby mrówek działają na żywo · blokowanie ścieżek · porównanie algorytmów w aplikacji', { x: 0.6, y: 6.45, w: 12.1, h: 0.4, fontSize: 14, color: C.text2 });
s.addNotes('Plansza w aplikacji. Grubość i nieprzezroczystość fioletowych linii odpowiada ilości feromonu. Widać, że po kilku iteracjach feromon jest rozproszony, a po stu skupiony na jednej trasie.');

// 9. Wzór w działaniu
s = slide('Treść', 'Wzór w działaniu: tryb „Wybór” (klawisz W)', 'Wizualizacja');
picture(s, 'gui_wybor_start.png', 0.6, 1.5, 5.95, 'Iteracja 0: feromon równy – decyduje odległość');
picture(s, 'gui_wybor.png', 6.75, 1.5, 5.95, 'Iteracja 8: feromon przeważa');
card(s, 0.6, 5.65, 5.95, 1.2);
T(s, [
  { text: '51% : 40%', options: { bold: true, color: C.accent1, fontSize: 26, fontFace: 'Cambria', breakLine: true } },
  { text: 'odległości 73 i 79, β = 3:  (79/73)³ ≈ 1,27', options: { fontSize: 15, color: C.text2 } },
], { x: 0.85, y: 5.72, w: 5.5, h: 1.05 });
card(s, 6.75, 5.65, 5.95, 1.2);
T(s, [
  { text: '79% : 19%', options: { bold: true, color: C.accent2, fontSize: 26, fontFace: 'Cambria', breakLine: true } },
  { text: 'na krótszej krawędzi ok. 3× więcej feromonu', options: { fontSize: 15, color: C.text2 } },
], { x: 7.0, y: 5.72, w: 5.5, h: 1.05 });
s.addNotes('Po kliknięciu punktu aplikacja liczy p_ij dokładnie tym wzorem, którego używają mrówki, i rozpisuje go w tabeli. Na starcie decyduje odległość, po kilku iteracjach feromon. Na żywo: przesunąć suwak beta do zera – prawdopodobieństwa się wyrównują; alfa do zera – feromon przestaje działać.');

// 10. Panel wzorów i mrówki
s = slide('Treść', 'Panel wzorów i animacja mrówek', 'Wizualizacja');
picture(s, 'gui_wzory.png', 0.6, 1.5, 5.95, 'Klawisz I: grupa, wariant, wzory i bieżące parametry');
picture(s, 'gui_mrowki.png', 6.75, 1.5, 5.95, 'Klawisz A: mrówki przechodzą swoje trasy');
T(s, [
  { text: 'Panel „Algorytm i wzory” aktualizuje wartości parametrów razem z suwakami', options: { bullet: true, breakLine: true } },
  { text: 'W animacji feromon zmienia się dopiero, gdy wszystkie mrówki wrócą do mrowiska – jak w pseudokodzie', options: { bullet: true } },
], { x: 0.6, y: 5.65, w: 12.1, h: 1.1, paraSpaceAfter: 6, color: C.text2 });
s.addNotes('Dwa kolejne elementy wizualizacji: panel z grupą algorytmu i wzorami oraz animacja mrówek. Animacja pokazuje, że feromon aktualizuje się raz na iterację, po zbudowaniu wszystkich tras.');

// 11. Porównanie
s = slide('Treść', 'Porównanie z innymi metodami', 'Wyniki');
{
  const ns = [...new Set(large.map((r) => r[0]))];
  const series = ['ACO', 'Najbliższy sąsiad', '2-opt'].map((a) => ({ name: a, labels: ns, values: ns.map((n) => pick(large, n, a, 2)) }));
  s.addChart(pres.charts.LINE, series, {
    x: 0.6, y: 1.5, w: 7.6, h: 5.25, ...CHART_TXT, chartColors: [HEX.accent4, HEX.accent6, HEX.accent3], lineSize: 2.5, lineDataSymbolSize: 7,
    showTitle: true, title: 'Nadwyżka długości względem najlepszej trasy [%]', showLegend: true, legendPos: 'b',
    showCatAxisTitle: true, catAxisTitle: 'liczba punktów', catAxisTitleFontSize: 12, catAxisTitleColor: HEX.dk2, catAxisTitleFontFace: '+mn-lt',
    valAxisMinVal: 0, objectName: 'wykres porównania',
  });
  const stats = [
    [pl(acoSmallMean, 2).replace(',00', '') + '%', 'średnia nadwyżka ACO względem optimum (3–10 punktów)', C.accent4],
    ['15–24%', 'o tyle dłuższe są trasy najbliższego sąsiada dla 20–100 punktów', C.accent6],
    [`${Math.round(slowdown)}×`, 'tyle razy wolniejszy jest ACO od 2-opt przy 100 punktach (podobna jakość)', C.accent1],
  ];
  stats.forEach(([v, d, col], i) => {
    const y = 1.5 + i * 1.78;
    card(s, 8.55, y, 4.15, 1.58);
    T(s, v, { x: 8.8, y: y + 0.12, w: 3.7, h: 0.7, fontSize: 36, bold: true, color: col, fontFace: 'Cambria' });
    T(s, d, { x: 8.8, y: y + 0.82, w: 3.7, h: 0.7, fontSize: 14, color: C.text2 });
  });
}
s.addNotes('ACO porównano z przeglądem zupełnym, najbliższym sąsiadem i 2-opt. Dla małych instancji ACO jest średnio poniżej 1% od optimum. Dla dużych daje jakość podobną do 2-opt, ale jest wielokrotnie wolniejszy – zgodnie z literaturą, ACO bez lokalnego przeszukiwania nie wygrywa z 2-opt.');

// 12. Parametry i blokada
s = slide('Treść', 'Wpływ parametrów i zablokowanie ścieżki', 'Wyniki');
{
  const short = ['domyślne', 'β = 0', 'α = 0', 'ρ = 0,05', 'ρ = 0,8'];
  s.addChart(pres.charts.BAR, [{ name: 'długość', labels: short, values: conv.map((r) => Math.round(num(r[1]))) }], {
    x: 0.6, y: 1.5, w: 6.0, h: 4.3, barDir: 'col', ...CHART_TXT, chartColors: [HEX.accent2], showValue: true, dataLabelPosition: 'outEnd', showLegend: false, showTitle: true,
    title: 'Długość trasy po 150 iteracjach (30 punktów)', valAxisMinVal: 0, objectName: 'wykres parametrów',
  });
  T(s, 'Bez odległości (β = 0) trasa jest 2× dłuższa; bez feromonu (α = 0) o ok. 11% gorsza od 2-opt.', { x: 0.6, y: 5.95, w: 6.0, h: 0.8, fontSize: 15, color: C.text2 });
  s.addChart(pres.charts.BAR, [{ name: 'iteracje', labels: ['objazd', 'stary feromon', 'od zera'], values: block.map((r) => num(r[1])) }], {
    x: 6.9, y: 1.5, w: 5.8, h: 4.3, barDir: 'col', ...CHART_TXT, dataLabelFormatCode: '0.0', catAxisLabelRotate: 0, chartColors: [HEX.accent3], showValue: true, dataLabelPosition: 'outEnd',
    showLegend: false, showTitle: true, title: 'Iteracje po zablokowaniu ścieżki (20 punktów)', valAxisMinVal: 0, objectName: 'wykres blokady',
  });
  T(s, `Objazd od razu (${pl(block[0][1])} it.), ale do dobrej trasy ${pl(block[1][1])} it. przy starym feromonie wobec ${pl(block[2][1])} od zera – stagnacja.`, { x: 6.9, y: 5.95, w: 5.8, h: 0.8, fontSize: 15, color: C.text2 });
}
s.addNotes('Kluczowa jest informacja o odległości. Feromon poprawia wynik względem samej heurystyki. Po zablokowaniu ścieżki kolonia od razu omija blokadę, ale skupiony feromon spowalnia dojście do dobrej nowej trasy – to motywacja do wariantu MAX-MIN.');

// 13. Wnioski i plan
s = slide('Treść ciemna', 'Wnioski i dalsze prace', 'Podsumowanie');
{
  const col = (x, head, items, color) => {
    T(s, head, { x, y: 1.55, w: 5.8, h: 0.5, fontSize: 22, bold: true, color, fontFace: 'Cambria' });
    T(s, items.map((t, i) => ({ text: t, options: { bullet: true, breakLine: i < items.length - 1 } })),
      { x, y: 2.3, w: 5.8, h: 4.4, fontSize: 19, color: 'F3EEE7', paraSpaceAfter: 16 });
  };
  col(0.6, 'Wnioski', [
    'ACO znajduje trasy bliskie optymalnym (małe instancje: średnio < 1% od optimum)',
    'Bez lokalnego przeszukiwania jakość jak 2-opt, ale znacznie wolniej – zgodnie z literaturą',
    'Najważniejsza jest odległość (β > 0); feromon (α > 0) dodaje uczenie się kolonii',
    'Wizualizacja pokazuje wzory na żywo: prawdopodobieństwa, feromon, ruch mrówek',
  ], 'F0B37E');
  col(6.9, 'Dalej', [
    'ACO + 2-opt (lokalne ulepszanie tras mrówek)',
    'Wariant MAX–MIN Ant System i częściowy reset feromonu po blokadzie',
    'Instancje z biblioteki TSPLIB (np. berlin52) i więcej powtórzeń',
    'Tryb krok po kroku z etapami iteracji, zapis planszy',
  ], 'C9A6E0');
}
s.addNotes('Podsumowanie i plan na kolejne zajęcia.');

// 14. Demo
s = slide('Treść', 'Demo na żywo', 'Podsumowanie');
[
  ['R', 'losowanie planszy'], ['Spacja', 'start – feromon skupia się na trasie'], ['I', 'panel wzorów'],
  ['W', 'klik w punkt + suwak β – zmiana prawdopodobieństw'], ['K', 'kroki 1, 2, 3 – szansa każdego kroku trasy'],
  ['A', 'animacja mrówek'], ['B', 'zablokowanie odcinka – objazd'], ['P', 'porównanie algorytmów'],
].forEach(([k, d], i) => {
  const x = 0.6 + (i % 2) * 6.2, y = 1.6 + Math.floor(i / 2) * 1.3;
  card(s, x, y, 5.9, 1.05);
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: x + 0.25, y: y + 0.2, w: 1.45, h: 0.65, rectRadius: 0.08, fill: { color: C.text1 }, line: { type: 'none' }, objectName: `klawisz ${k}` });
  T(s, k, { x: x + 0.25, y: y + 0.2, w: 1.45, h: 0.65, fontSize: 18, bold: true, color: C.background1, align: 'center', valign: 'middle' });
  T(s, d, { x: x + 1.95, y: y + 0.2, w: 3.8, h: 0.65, fontSize: 16, valign: 'middle' });
});
T(s, 'Uruchomienie: uruchom.bat  lub  python aplikacja.py --okno', { x: 0.6, y: 6.6, w: 12.1, h: 0.35, fontSize: 15, color: C.text2, valign: 'middle' });
s.addNotes('Scenariusz pokazu, ok. 2 minuty. W razie problemów z komputerem w sali – zrzuty ekranu są na poprzednich slajdach.');

// ---------- zapis ----------
pres.writeFile({ fileName: OUT }).then(async (f) => {
  if (APPLY_THEME) await require(APPLY_THEME).applyTheme(f, THEME);
  console.log('Zapisano', f);
});
