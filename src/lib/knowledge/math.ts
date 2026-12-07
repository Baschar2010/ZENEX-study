import type { TopicEntry } from './types';
import { euro, fmt, makeTask } from './types';

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) [x, y] = [y, x % y];
  return x || 1;
}

function fraction(n: number, d: number): string {
  const g = gcd(n, d);
  return `${n / g}/${d / g}`;
}

export const mathTopics: TopicEntry[] = [
  {
    id: 'lineare-funktionen',
    subject: 'Mathematik',
    title: 'Lineare Funktionen',
    aliases: ['geraden', 'steigung', 'y=mx+b', 'lineare gleichung', 'funktionsgleichung'],
    gradeLevels: [7, 8, 9, 10],
    summary: 'Lineare Funktionen beschreiben Geraden. Die Steigung m gibt die Änderung pro Schritt an, b ist der y-Achsenabschnitt.',
    keyPoints: [
      'Die Funktionsgleichung lautet y = m·x + b.',
      'm ist die Steigung: m = (y2 − y1) / (x2 − x1).',
      'b ist der Schnittpunkt mit der y-Achse.',
      'Bei m > 0 steigt die Gerade, bei m < 0 fällt sie.',
      'Zwei Punkte genügen, um m und b zu bestimmen.',
    ],
    definitions: [
      { term: 'Steigung m', definition: 'Verhältnis der Höhenänderung zur horizontalen Änderung zwischen zwei Punkten.' },
      { term: 'y-Achsenabschnitt b', definition: 'Funktionswert an der Stelle x = 0, also der Schnittpunkt mit der y-Achse.' },
      { term: 'Nullstelle', definition: 'x-Wert, bei dem f(x) = 0 gilt.' },
    ],
    formulas: [
      { term: 'Funktionsgleichung', formula: 'y = m·x + b' },
      { term: 'Steigung aus zwei Punkten', formula: 'm = (y2 − y1) / (x2 − x1)' },
      { term: 'Nullstelle', formula: 'x = −b / m (m ≠ 0)' },
    ],
    examples: [
      {
        title: 'Gerade durch P(1|3) und Q(4|9)',
        steps: ['m = (9 − 3) / (4 − 1) = 2', 'b aus P: 3 = 2·1 + b, also b = 1', 'Gleichung: y = 2x + 1'],
      },
      {
        title: 'Nullstelle von y = 3x − 6',
        steps: ['0 = 3x − 6', '3x = 6', 'x = 2'],
      },
    ],
    mnemonic: '„Steigung ist Delta y durch Delta x“ – erst oben, dann unten rechnen.',
    misconceptions: [
      'b ist nicht die Steigung, sondern der Startwert auf der y-Achse.',
      'Beim Steigungsdreieck müssen die Punkte in derselben Reihenfolge eingesetzt werden.',
    ],
    quickQuestions: [
      { q: 'Welche Bedeutung hat b in y = m·x + b?', a: 'b ist der y-Achsenabschnitt, also der Funktionswert bei x = 0.', options: ['y-Achsenabschnitt', 'Steigung', 'Nullstelle', 'Definitionslücke'], type: 'multiple-choice' },
      { q: 'Wie berechnet man die Steigung aus zwei Punkten?', a: 'm = (y2 − y1) / (x2 − x1).', type: 'short-answer' },
      { q: 'Ist die Gerade y = −2x + 4 steigend oder fallend?', a: 'Sie ist fallend, weil die Steigung −2 negativ ist.', options: ['fallend', 'steigend', 'konstant', 'nicht definiert'], type: 'multiple-choice' },
    ],
    taskFactories: [
      (rng) => {
        const x1 = rng.int(-3, 1);
        const x2 = x1 + rng.int(2, 4);
        const m = rng.int(1, 4);
        const b = rng.int(-4, 5);
        const y1 = m * x1 + b;
        const y2 = m * x2 + b;
        return makeTask({
          type: 'calculation',
          points: 4,
          prompt: `Bestimme die Funktionsgleichung der Geraden durch die Punkte P(${x1}|${y1}) und Q(${x2}|${y2}). Gib auch die Steigung und den y-Achsenabschnitt an.`,
          solution: `m = (${y2} − ${y1}) / (${x2} − ${x1}) = ${m}. Einsetzen von P: ${y1} = ${m}·(${x1}) + b, also b = ${b}. Gleichung: y = ${m}x ${b >= 0 ? '+' : '−'} ${Math.abs(b)}.`,
          rubric: ['Steigungsformel korrekt aufgestellt (1 P.)', 'Steigung m richtig berechnet (1 P.)', 'b korrekt bestimmt (1 P.)', 'Gleichung korrekt notiert (1 P.)'],
          answerSpace: 'lines',
          lines: 6,
        });
      },
      (rng) => {
        const m = rng.int(-4, 5) || 2;
        const b = rng.int(-6, 6);
        const x0 = rng.int(-4, 5);
        return makeTask({
          type: 'calculation',
          points: 2,
          prompt: `Gegeben ist f(x) = ${m}x ${b >= 0 ? '+' : '−'} ${Math.abs(b)}. Berechne f(${x0}).`,
          solution: `f(${x0}) = ${m}·(${x0}) ${b >= 0 ? '+' : '−'} ${Math.abs(b)} = ${m * x0 + b}.`,
          rubric: ['x-Wert korrekt eingesetzt (1 P.)', 'Ergebnis richtig berechnet (1 P.)'],
          lines: 3,
        });
      },
      (rng) => {
        const base = rng.int(2, 6);
        const perKm = rng.int(12, 24) / 10;
        const km = rng.int(4, 15);
        const cost = base + perKm * km;
        return makeTask({
          type: 'transfer',
          points: 5,
          prompt: `Ein Taxi kostet ${euro(base)} Grundgebühr plus ${euro(perKm)} pro gefahrenem Kilometer.\n\na) Stelle die Kostenfunktion K(x) für x Kilometer auf.\nb) Berechne die Kosten für eine ${km} km lange Fahrt.`,
          solution: `a) K(x) = ${fmt(perKm, 2)}·x + ${fmt(base, 2)} (in Euro).\nb) K(${km}) = ${fmt(perKm, 2)}·${km} + ${fmt(base, 2)} = ${euro(cost)}.`,
          rubric: ['Kostenfunktion mit Steigung und Grundgebühr (2 P.)', 'x = km korrekt eingesetzt (1 P.)', 'Rechenweg nachvollziehbar (1 P.)', 'Ergebnis mit Einheit (1 P.)'],
          lines: 7,
        });
      },
      (rng) => {
        const m = rng.int(1, 5);
        return makeTask({
          type: 'multiple-choice',
          points: 2,
          prompt: `Eine Gerade hat die Gleichung y = ${m}x − 3. Welche Aussage ist richtig?`,
          options: [
            'Die Gerade schneidet die y-Achse bei −3 und steigt.',
            'Die Gerade schneidet die y-Achse bei 3 und fällt.',
            'Die Gerade verläuft durch den Ursprung.',
            'Die Steigung beträgt −3.',
          ],
          solution: 'Richtig ist die erste Aussage: b = −3 ist der y-Achsenabschnitt, m = ' + m + ' ist positiv, die Gerade steigt.',
          rubric: ['Richtige Aussage erkannt (2 P.)'],
          answerSpace: 'none',
        });
      },
    ],
  },
  {
    id: 'quadratische-funktionen',
    subject: 'Mathematik',
    title: 'Quadratische Funktionen',
    aliases: ['parabel', 'pq-formel', 'scheitelpunkt', 'quadratische gleichung', 'nullstellen'],
    gradeLevels: [9, 10, 11],
    summary: 'Quadratische Funktionen haben die Form f(x) = ax² + bx + c. Ihr Graph ist eine Parabel; Nullstellen und Scheitelpunkt sind zentrale Merkmale.',
    keyPoints: [
      'Der Faktor a bestimmt die Öffnung: a > 0 nach oben, a < 0 nach unten.',
      'Normalform: f(x) = ax² + bx + c.',
      'Scheitelpunktform: f(x) = a(x − d)² + e mit Scheitel S(d|e).',
      'Nullstellen über pq-Formel: x = −p/2 ± Wurzel((p/2)² − q).',
      'Die Diskriminante entscheidet über die Anzahl der Nullstellen.',
    ],
    definitions: [
      { term: 'Parabel', definition: 'Graph einer quadratischen Funktion; symmetrisch zur Senkrechten durch den Scheitelpunkt.' },
      { term: 'Scheitelpunkt', definition: 'Höchster oder tiefster Punkt der Parabel.' },
      { term: 'Diskriminante', definition: 'Ausdruck (p/2)² − q unter der Wurzel der pq-Formel.' },
    ],
    formulas: [
      { term: 'pq-Formel', formula: 'x = −p/2 ± Wurzel((p/2)² − q)' },
      { term: 'Scheitelpunktform', formula: 'f(x) = a(x − d)² + e; S(d|e)' },
      { term: 'Diskriminante', formula: 'D = (p/2)² − q' },
    ],
    examples: [
      {
        title: 'Nullstellen von f(x) = x² − 5x + 6',
        steps: ['p = −5, q = 6', 'x = 2,5 ± Wurzel(6,25 − 6)', 'x = 2,5 ± 0,5', 'x1 = 3, x2 = 2'],
      },
      {
        title: 'Scheitel von f(x) = (x − 2)² + 3',
        steps: ['Form a(x − d)² + e ablesen', 'd = 2, e = 3', 'Scheitelpunkt S(2|3)'],
      },
    ],
    mnemonic: 'pq-Formel: „Minus p halbe, plus minus Wurzel, halbes p zum Quadrat minus q.“',
    misconceptions: [
      'Das Vorzeichen von p wird in der pq-Formel oft falsch übernommen.',
      'Der Scheitelpunkt ist nicht (e|d), sondern (d|e).',
    ],
    quickQuestions: [
      { q: 'Wie lautet die pq-Formel?', a: 'x = −p/2 ± Wurzel((p/2)² − q).', type: 'short-answer' },
      { q: 'Was bedeutet a < 0 bei f(x) = ax² + bx + c?', a: 'Die Parabel ist nach unten geöffnet.', options: ['nach unten geöffnet', 'nach oben geöffnet', 'eine Gerade', 'verschoben'], type: 'multiple-choice' },
      { q: 'Wie viele Nullstellen hat eine Parabel mit D < 0?', a: 'Keine reelle Nullstelle.', type: 'short-answer' },
    ],
    taskFactories: [
      (rng) => {
        const r1 = rng.int(-4, 2);
        let r2 = rng.int(-1, 5);
        if (r2 === r1) r2 = r1 + 1;
        const p = -(r1 + r2);
        const q = r1 * r2;
        return makeTask({
          type: 'calculation',
          points: 4,
          prompt: `Bestimme die Nullstellen der Funktion f(x) = x² ${p >= 0 ? '+' : '−'} ${Math.abs(p)}x ${q >= 0 ? '+' : '−'} ${Math.abs(q)} mit der pq-Formel.`,
          solution: `p = ${p}, q = ${q}. x = ${fmt(-p / 2)} ± Wurzel((${fmt(p / 2)})² − (${q})) = ${fmt(-p / 2)} ± ${fmt(Math.abs((r2 - r1) / 2))}. Also x1 = ${Math.max(r1, r2)}, x2 = ${Math.min(r1, r2)}.`,
          rubric: ['p und q korrekt abgelesen (1 P.)', 'pq-Formel korrekt eingesetzt (1 P.)', 'Wurzel korrekt berechnet (1 P.)', 'Beide Nullstellen angegeben (1 P.)'],
          lines: 6,
        });
      },
      (rng) => {
        const d = rng.int(-4, 4);
        const e = rng.int(-3, 5);
        const a = rng.pick([1, -1, 2]);
        return makeTask({
          type: 'short-answer',
          points: 3,
          prompt: `Gegeben ist f(x) = ${a}(x ${d >= 0 ? '−' : '+'} ${Math.abs(d)})² ${e >= 0 ? '+' : '−'} ${Math.abs(e)}. Gib den Scheitelpunkt an und entscheide, ob die Parabel nach oben oder unten geöffnet ist.`,
          solution: `Scheitelpunkt S(${d}|${e}). Wegen a = ${a} ist die Parabel ${a > 0 ? 'nach oben' : 'nach unten'} geöffnet.`,
          rubric: ['Scheitelpunkt richtig abgelesen (2 P.)', 'Öffnung richtig bestimmt (1 P.)'],
          lines: 3,
        });
      },
      (rng) => {
        const x0 = rng.int(-4, 4);
        const p = rng.int(-5, 5);
        const q = rng.int(-6, 6);
        const value = x0 * x0 + p * x0 + q;
        return makeTask({
          type: 'calculation',
          points: 3,
          prompt: `Prüfe rechnerisch, ob der Punkt P(${x0}|${value}) auf der Parabel f(x) = x² ${p >= 0 ? '+' : '−'} ${Math.abs(p)}x ${q >= 0 ? '+' : '−'} ${Math.abs(q)} liegt.`,
          solution: `f(${x0}) = (${x0})² ${p >= 0 ? '+' : '−'} ${Math.abs(p)}·(${x0}) ${q >= 0 ? '+' : '−'} ${Math.abs(q)} = ${value}. Der Funktionswert stimmt mit der y-Koordinate überein, also liegt P auf der Parabel.`,
          rubric: ['x-Wert eingesetzt (1 P.)', 'Funktionswert korrekt berechnet (1 P.)', 'Vergleich und begründetes Urteil (1 P.)'],
          lines: 4,
        });
      },
      (rng) => {
        const a = rng.pick([1, 2, -1]);
        return makeTask({
          type: 'multiple-choice',
          points: 2,
          prompt: 'Welche Aussage über die Parabel f(x) = ' + a + 'x² + 3 ist richtig?',
          options: [
            a > 0 ? 'Sie ist nach oben geöffnet und hat den Scheitel (0|3).' : 'Sie ist nach unten geöffnet und hat den Scheitel (0|3).',
            'Sie hat zwei Nullstellen.',
            'Ihr Scheitelpunkt liegt bei (3|0).',
            'Sie ist eine Gerade mit der Steigung 3.',
          ],
          solution: `Der Scheitel liegt bei (0|3), weil kein lineares Glied vorhanden ist. Wegen a = ${a} ist die Parabel ${a > 0 ? 'nach oben' : 'nach unten'} geöffnet.`,
          rubric: ['Richtige Aussage erkannt (2 P.)'],
          answerSpace: 'none',
        });
      },
    ],
  },
  {
    id: 'prozentrechnung',
    subject: 'Mathematik',
    title: 'Prozentrechnung',
    aliases: ['prozent', 'rabatt', 'grundwert', 'prozentwert', 'zunahme', 'abnahme'],
    gradeLevels: [6, 7, 8, 9],
    summary: 'Prozentrechnung vergleicht einen Anteil mit einem Ganzen. Grundwert G, Prozentwert W und Prozentsatz p hängen über W = G · p/100 zusammen.',
    keyPoints: [
      'Grundwert G ist das Ganze (100 %).',
      'Prozentwert W ist der Anteil.',
      'Prozentsatz p gibt den Anteil in Prozent an.',
      'Rabatt und Zunahme lassen sich mit dem Faktor (1 ± p/100) berechnen.',
      'Bei „um p % erhöht“ wird der neue Wert auf 100 % + p % bezogen.',
    ],
    definitions: [
      { term: 'Grundwert', definition: 'Ausgangswert, der 100 % entspricht.' },
      { term: 'Prozentwert', definition: 'Anteil des Grundwerts, der zum Prozentsatz gehört.' },
      { term: 'Prozentsatz', definition: 'Anteil, ausgedrückt in Hundertsteln.' },
    ],
    formulas: [
      { term: 'Prozentwert', formula: 'W = G · p / 100' },
      { term: 'Prozentsatz', formula: 'p = W / G · 100' },
      { term: 'Grundwert', formula: 'G = W · 100 / p' },
      { term: 'Änderungsfaktor', formula: 'G_neu = G · (1 ± p/100)' },
    ],
    examples: [
      { title: '15 % von 240 €', steps: ['W = 240 · 15 / 100', 'W = 36', 'Ergebnis: 36 €'] },
      { title: 'Preis nach 20 % Rabatt', steps: ['Faktor = 0,8', '240 · 0,8 = 192', 'Neuer Preis: 192 €'] },
    ],
    mnemonic: '„G W P“ – Grundwert, Prozentwert, Prozentsatz: Das Ganze steht immer unter dem Bruchstrich.',
    misconceptions: [
      'Prozentpunkte und Prozent sind nicht dasselbe.',
      'Bei „20 % mehr“ darf man nicht einfach 20 % vom bereits erhöhten Wert abziehen, um den Ausgangswert zu erhalten.',
    ],
    quickQuestions: [
      { q: 'Wie viel sind 25 % von 80?', a: '20.', type: 'calculation' },
      { q: 'Ein Preis steigt um 10 %. Welcher Faktor beschreibt den neuen Preis?', a: 'Der Faktor 1,1.', options: ['1,1', '0,9', '10', '1,01'], type: 'multiple-choice' },
      { q: 'Was ist der Unterschied zwischen Prozent und Prozentpunkten?', a: 'Prozent beschreibt einen Anteil, Prozentpunkte die absolute Differenz zweier Prozentangaben.', type: 'short-answer' },
    ],
    taskFactories: [
      (rng) => {
        const g = rng.int(4, 40) * 20;
        const p = rng.int(1, 9) * 5;
        const w = (g * p) / 100;
        return makeTask({
          type: 'calculation',
          points: 2,
          prompt: `Berechne ${p} % von ${euro(g)}.`,
          solution: `W = ${g} · ${p}/100 = ${euro(w)}.`,
          rubric: ['Formel korrekt verwendet (1 P.)', 'Ergebnis mit Einheit (1 P.)'],
          lines: 2,
        });
      },
      (rng) => {
        const price = rng.int(8, 40) * 10;
        const p = rng.int(1, 4) * 5;
        const reduced = price * (1 - p / 100);
        return makeTask({
          type: 'transfer',
          points: 3,
          prompt: `Ein Rucksack kostet ${euro(price)}. Im Schlussverkauf gibt es ${p} % Rabatt. Wie viel kostet der Rucksack danach?`,
          solution: `Neuer Preis = ${price} · (1 − ${p}/100) = ${price} · ${fmt(1 - p / 100, 2)} = ${euro(reduced)}.`,
          rubric: ['Änderungsfaktor richtig gebildet (1 P.)', 'Rechnung korrekt (1 P.)', 'Ergebnis mit Einheit (1 P.)'],
          lines: 4,
        });
      },
      (rng) => {
        const original = rng.int(10, 50) * 10;
        const p = rng.int(1, 4) * 5;
        const finalPrice = original * (1 - p / 100);
        return makeTask({
          type: 'calculation',
          points: 4,
          prompt: `Nach ${p} % Rabatt kostet ein Fahrrad noch ${euro(finalPrice)}. Wie hoch war der ursprüngliche Preis?`,
          solution: `${finalPrice} = G · (1 − ${p}/100) = G · ${fmt(1 - p / 100, 2)}. Also G = ${finalPrice} / ${fmt(1 - p / 100, 2)} = ${euro(original)}.`,
          rubric: ['Gleichung mit Grundwert aufgestellt (2 P.)', 'Umformung korrekt (1 P.)', 'Ergebnis mit Einheit (1 P.)'],
          lines: 4,
        });
      },
      (rng) => {
        const p = rng.int(2, 4) * 5;
        return makeTask({
          type: 'multiple-choice',
          points: 2,
          prompt: `Ein Wert wird zuerst um ${p} % erhöht und danach um ${p} % gesenkt. Was gilt?`,
          options: [
            'Der Endwert ist kleiner als der Ausgangswert.',
            'Der Endwert ist wieder genau der Ausgangswert.',
            'Der Endwert ist größer als der Ausgangswert.',
            'Das lässt sich ohne Zahlen nicht entscheiden.',
          ],
          solution: `Der Faktor ist (1 + ${p}/100)·(1 − ${p}/100) = 1 − (${p}/100)². Das ist kleiner als 1, der Endwert ist also kleiner.`,
          rubric: ['Richtige Aussage erkannt (2 P.)'],
          answerSpace: 'none',
        });
      },
    ],
  },
  {
    id: 'zinsrechnung',
    subject: 'Mathematik',
    title: 'Zinsrechnung',
    aliases: ['zinsen', 'kapital', 'zinseszins', 'sparen', 'bank'],
    gradeLevels: [8, 9, 10],
    summary: 'Die Zinsrechnung ist eine Anwendung der Prozentrechnung. Das Kapital K entspricht dem Grundwert, die Zinsen Z dem Prozentwert.',
    keyPoints: [
      'Jahreszinsen: Z = K · p / 100.',
      'Zinseszins: K_n = K_0 · (1 + p/100)^n.',
      'Beim Zinseszins werden Zinsen im Folgejahr mitverzinst.',
      'Laufzeiten unter einem Jahr werden anteilig berechnet (Monate/12 bzw. Tage/360).',
    ],
    definitions: [
      { term: 'Kapital K', definition: 'Angelegter Geldbetrag.' },
      { term: 'Zinssatz p', definition: 'Jährlicher Zins in Prozent des Kapitals.' },
      { term: 'Zinseszins', definition: 'Zinsen, die in späteren Perioden selbst wieder Zinsen tragen.' },
    ],
    formulas: [
      { term: 'Jahreszinsen', formula: 'Z = K · p / 100' },
      { term: 'Zinseszins', formula: 'K_n = K_0 · (1 + p/100)^n' },
      { term: 'Monatszinsen', formula: 'Z = K · p/100 · m/12' },
    ],
    examples: [
      { title: 'Zinsen für 2.000 € bei 3 %', steps: ['Z = 2000 · 3/100', 'Z = 60 €'] },
      { title: 'Zinseszins über 2 Jahre', steps: ['K_2 = 2000 · 1,03²', 'K_2 = 2121,80 €', 'Zinsen insgesamt: 121,80 €'] },
    ],
    mnemonic: 'Zinsen sind „Miete fürs Geld“ – beim Zinseszins wächst die Miete mit.',
    misconceptions: [
      'Bei Zinseszins dürfen die Zinsen des ersten Jahres nicht einfach mit 2 multipliziert werden.',
      'Der Zinssatz ist jährlich, auch wenn monatlich gutgeschrieben wird.',
    ],
    quickQuestions: [
      { q: 'Wie lautet die Formel für Jahreszinsen?', a: 'Z = K · p / 100.', type: 'short-answer' },
      { q: 'Was bedeutet Zinseszins?', a: 'Bereits gutgeschriebene Zinsen werden in den Folgejahren mitverzinst.', type: 'short-answer' },
      { q: 'Bringt Zinseszins bei gleichem Zinssatz langfristig mehr als einfache Zinsen?', a: 'Ja, weil die Zinsen selbst wieder Zinsen erwirtschaften.', options: ['Ja', 'Nein', 'Nur bei negativen Zinsen', 'Nur im ersten Jahr'], type: 'multiple-choice' },
    ],
    taskFactories: [
      (rng) => {
        const k = rng.int(1, 20) * 500;
        const p = rng.int(1, 6) / 2 + 0.5;
        const z = (k * p) / 100;
        return makeTask({
          type: 'calculation',
          points: 2,
          prompt: `Berechne die Jahreszinsen für ein Kapital von ${euro(k)} bei einem Zinssatz von ${fmt(p, 1)} %.`,
          solution: `Z = ${k} · ${fmt(p, 1)}/100 = ${euro(z)}.`,
          rubric: ['Formel korrekt (1 P.)', 'Ergebnis mit Einheit (1 P.)'],
          lines: 3,
        });
      },
      (rng) => {
        const k = rng.int(10, 40) * 100;
        const p = rng.int(2, 6) / 2;
        const end = k * (1 + p / 100) ** 2;
        return makeTask({
          type: 'calculation',
          points: 4,
          prompt: `Ein Kapital von ${euro(k)} wird zwei Jahre lang mit ${fmt(p, 1)} % Zinseszins angelegt. Berechne das Kapital nach zwei Jahren und die insgesamt gutgeschriebenen Zinsen.`,
          solution: `K_2 = ${k} · (1 + ${fmt(p / 100, 3)})² = ${euro(end)}. Zinsen insgesamt = ${euro(end)} − ${euro(k)} = ${euro(end - k)}.`,
          rubric: ['Zinsfaktor korrekt (1 P.)', 'Zweijahresformel korrekt (1 P.)', 'Endkapital gerundet (1 P.)', 'Zinsen korrekt berechnet (1 P.)'],
          lines: 5,
        });
      },
      (rng) => {
        const k = rng.int(5, 30) * 100;
        const p = rng.int(2, 5);
        const m = rng.pick([3, 6, 9]);
        const z = (k * p * m) / (100 * 12);
        return makeTask({
          type: 'transfer',
          points: 3,
          prompt: `Für ${m} Monate wird ein Kapital von ${euro(k)} zu ${p} % Jahreszinsen angelegt. Wie viele Zinsen werden gutgeschrieben?`,
          solution: `Z = ${k} · ${p}/100 · ${m}/12 = ${euro(z)}.`,
          rubric: ['Jahreszins berechnet (1 P.)', 'Anteilige Monate berücksichtigt (1 P.)', 'Ergebnis mit Einheit (1 P.)'],
          lines: 4,
        });
      },
      () => makeTask({
        type: 'true-false',
        points: 2,
        prompt: 'Behauptung: Bei einfacher Verzinsung sind die Zinsen in jedem Jahr gleich hoch, bei Zinseszins steigen sie.',
        options: ['richtig', 'falsch'],
        solution: 'richtig. Bei einfacher Verzinsung wird immer vom gleichen Anfangskapital gerechnet; beim Zinseszins wächst die Basis.',
        rubric: ['Richtige Entscheidung (1 P.)', 'Begründung (1 P.)'],
        answerSpace: 'lines',
        lines: 2,
      }),
    ],
  },
  {
    id: 'satz-des-pythagoras',
    subject: 'Mathematik',
    title: 'Satz des Pythagoras',
    aliases: ['pythagoras', 'dreieck', 'hypotenuse', 'kathete', 'rechtwinklig'],
    gradeLevels: [8, 9, 10],
    summary: 'Im rechtwinkligen Dreieck gilt a² + b² = c². Dabei sind a und b die Katheten und c die Hypotenuse gegenüber dem rechten Winkel.',
    keyPoints: [
      'Die Hypotenuse liegt dem rechten Winkel gegenüber und ist die längste Seite.',
      'a² + b² = c² gilt nur in rechtwinkligen Dreiecken.',
      'Umstellen: a² = c² − b².',
      'Der Kehrsatz dient als Prüfung, ob ein Dreieck rechtwinklig ist.',
    ],
    definitions: [
      { term: 'Kathete', definition: 'Seite, die am rechten Winkel anliegt.' },
      { term: 'Hypotenuse', definition: 'Längste Seite gegenüber dem rechten Winkel.' },
    ],
    formulas: [
      { term: 'Satz des Pythagoras', formula: 'a² + b² = c²' },
      { term: 'Hypotenuse', formula: 'c = Wurzel(a² + b²)' },
      { term: 'Kathete', formula: 'a = Wurzel(c² − b²)' },
    ],
    examples: [
      { title: 'Katheten 3 cm und 4 cm', steps: ['c² = 3² + 4² = 9 + 16 = 25', 'c = 5 cm'] },
      { title: 'Hypotenuse 13, Kathete 5', steps: ['b² = 13² − 5² = 169 − 25 = 144', 'b = 12'] },
    ],
    mnemonic: '„Kathete hoch zwei plus Kathete hoch zwei gleich Hypotenuse hoch zwei.“',
    misconceptions: [
      'Die Hypotenuse wird häufig mit einer Kathete verwechselt.',
      'Quadratwurzel und Division durch 2 sind nicht dasselbe.',
    ],
    quickQuestions: [
      { q: 'In welchem Dreieck gilt der Satz des Pythagoras?', a: 'Nur in rechtwinkligen Dreiecken.', type: 'short-answer' },
      { q: 'Welche Seite ist die Hypotenuse?', a: 'Die längste Seite gegenüber dem rechten Winkel.', options: ['Die längste Seite gegenüber dem rechten Winkel', 'Die kürzeste Seite', 'Jede Seite', 'Die Seite am rechten Winkel'], type: 'multiple-choice' },
      { q: 'Wie prüft man, ob ein Dreieck rechtwinklig ist?', a: 'Mit dem Kehrsatz: Ist a² + b² = c², dann ist das Dreieck rechtwinklig.', type: 'short-answer' },
    ],
    taskFactories: [
      (rng) => {
        const triples = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15], [7, 24, 25]];
        const [a, b, c] = rng.pick(triples);
        return makeTask({
          type: 'calculation',
          points: 3,
          prompt: `Ein rechtwinkliges Dreieck hat die Katheten a = ${a} cm und b = ${b} cm. Berechne die Länge der Hypotenuse c.`,
          solution: `c² = ${a}² + ${b}² = ${a * a} + ${b * b} = ${c * c}. Also c = ${c} cm.`,
          rubric: ['Pythagoras korrekt angesetzt (1 P.)', 'Quadrate/Summe korrekt (1 P.)', 'Wurzel gezogen und Einheit (1 P.)'],
          lines: 4,
        });
      },
      (rng) => {
        const triples = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15]];
        const [a, b, c] = rng.pick(triples);
        return makeTask({
          type: 'calculation',
          points: 3,
          prompt: `In einem rechtwinkligen Dreieck ist die Hypotenuse c = ${c} cm lang, eine Kathete ist a = ${a} cm lang. Berechne die andere Kathete b.`,
          solution: `b² = c² − a² = ${c * c} − ${a * a} = ${b * b}. Also b = ${b} cm.`,
          rubric: ['Formel umgestellt (1 P.)', 'Werte korrekt eingesetzt (1 P.)', 'Ergebnis mit Einheit (1 P.)'],
          lines: 4,
        });
      },
      (rng) => {
        const [a, b, c] = rng.pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17]]);
        const height = a;
        const distance = b;
        return makeTask({
          type: 'transfer',
          points: 4,
          prompt: `Eine Leiter der Länge ${c} m steht an einer Hauswand. Ihr Fuß steht ${distance} m von der Wand entfernt. In welcher Höhe berührt die Leiter die Wand?`,
          solution: `Höhe² = ${c}² − ${distance}² = ${c * c} − ${b * b} = ${height * height}. Die Leiter berührt die Wand in ${height} m Höhe.`,
          rubric: ['Skizze/Modell erkannt (1 P.)', 'Pythagoras passend angesetzt (1 P.)', 'Rechnung korrekt (1 P.)', 'Antwortsatz mit Einheit (1 P.)'],
          lines: 5,
        });
      },
      () => makeTask({
        type: 'multiple-choice',
        points: 2,
        prompt: 'Welche Gleichung gilt in einem rechtwinkligen Dreieck mit Hypotenuse c?',
        options: ['a² + b² = c²', 'a + b = c', 'a² − b² = c²', 'a · b = c²'],
        solution: 'Richtig ist a² + b² = c².',
        rubric: ['Richtige Formel (2 P.)'],
        answerSpace: 'none',
      }),
    ],
  },
  {
    id: 'terme-gleichungen',
    subject: 'Mathematik',
    title: 'Terme und Gleichungen',
    aliases: ['gleichung', 'terme', 'umformen', 'äquivalenz', 'lineare gleichung'],
    gradeLevels: [6, 7, 8, 9],
    summary: 'Terme lassen sich vereinfachen, Gleichungen durch äquivalente Umformungen lösen. Ziel ist es, die Variable allein auf einer Seite zu isolieren.',
    keyPoints: [
      'Nur gleichartige Terme dürfen zusammengefasst werden.',
      'Bei Gleichungen müssen beide Seiten gleich behandelt werden.',
      'Klammern werden mit dem Distributivgesetz aufgelöst.',
      'Die Probe setzt die Lösung in die Ausgangsgleichung ein.',
    ],
    definitions: [
      { term: 'Term', definition: 'Rechnerischer Ausdruck aus Zahlen, Variablen und Rechenzeichen.' },
      { term: 'Äquivalente Gleichungen', definition: 'Gleichungen mit derselben Lösungsmenge.' },
      { term: 'Distributivgesetz', definition: 'a(b + c) = ab + ac.' },
    ],
    formulas: [
      { term: 'Distributivgesetz', formula: 'a(b + c) = ab + ac' },
      { term: 'Lineare Gleichung', formula: 'ax + b = 0; x = −b/a' },
    ],
    examples: [
      { title: '3x + 5 + 2x − 3', steps: ['Gleichartige Terme sortieren: 3x + 2x = 5x', '5 − 3 = 2', 'Ergebnis: 5x + 2'] },
      { title: '2x + 7 = 5x − 2', steps: ['7 + 2 = 5x − 2x', '9 = 3x', 'x = 3'] },
    ],
    mnemonic: '„Was du links tust, tust du auch rechts“ – Gleichungen bleiben nur im Gleichgewicht äquivalent.',
    misconceptions: [
      '3x und 3x² sind keine gleichartigen Terme.',
      'Beim Auflösen einer Klammer mit Minus davor ändern sich alle Vorzeichen.',
    ],
    quickQuestions: [
      { q: 'Vereinfache: 4x + 3 − 2x + 5.', a: '2x + 8.', type: 'short-answer' },
      { q: 'Was ist die Umkehrung der Addition?', a: 'Die Subtraktion.', type: 'short-answer' },
      { q: 'Darf man in 2x + 3 beide Terme zu 5x zusammenfassen?', a: 'Nein, 2x und 3 sind nicht gleichartig.', options: ['Nein', 'Ja', 'Nur bei x = 1', 'Nur bei negativen Zahlen'], type: 'multiple-choice' },
    ],
    taskFactories: [
      (rng) => {
        const a = rng.int(2, 6);
        const b = rng.int(2, 6);
        const c = rng.int(1, 6);
        const d = rng.int(1, 9);
        return makeTask({
          type: 'calculation',
          points: 2,
          prompt: `Vereinfache den Term ${a}x + ${c} + ${b}x − ${d}.`,
          solution: `${a}x + ${b}x = ${a + b}x; ${c} − ${d} = ${c - d}. Ergebnis: ${a + b}x ${c - d >= 0 ? '+' : '−'} ${Math.abs(c - d)}.`,
          rubric: ['Gleichartige Terme erkannt (1 P.)', 'Korrekt zusammengefasst (1 P.)'],
          lines: 2,
        });
      },
      (rng) => {
        const x = rng.int(-4, 5);
        const a = rng.int(2, 5);
        let c = rng.int(-2, 2);
        if (c === a) c = a - 1;
        if (c === 0) c = -1;
        const b = rng.int(-6, 8);
        const d = (a - c) * x + b;
        return makeTask({
          type: 'calculation',
          points: 4,
          prompt: `Löse die Gleichung ${a}x ${b >= 0 ? '+' : '−'} ${Math.abs(b)} = ${c}x ${d >= 0 ? '+' : '−'} ${Math.abs(d)} und führe die Probe durch.`,
          solution: `${a}x ${b >= 0 ? '+' : '−'} ${Math.abs(b)} = ${c}x ${d >= 0 ? '+' : '−'} ${Math.abs(d)}. Umformen: ${a - c}x = ${d - b}, also x = ${x}. Probe: linke Seite = ${a * x + b}, rechte Seite = ${c * x + d}. Beide Seiten sind gleich.`,
          rubric: ['Variable auf eine Seite gebracht (1 P.)', 'Konstanten richtig verschoben (1 P.)', 'x korrekt berechnet (1 P.)', 'Probe durchgeführt (1 P.)'],
          lines: 6,
        });
      },
      (rng) => {
        const x = rng.int(2, 12);
        const factor = rng.pick([2, 3, 4]);
        const sub = rng.int(3, 12);
        return makeTask({
          type: 'transfer',
          points: 3,
          prompt: `Das ${factor}-Fache einer Zahl, vermindert um ${sub}, ergibt ${factor * x - sub}. Bestimme die Zahl mit einer Gleichung.`,
          solution: `Ansatz: ${factor}x − ${sub} = ${factor * x - sub}. Dann ${factor}x = ${factor * x}, also x = ${x}.`,
          rubric: ['Gleichung korrekt aufgestellt (1 P.)', 'Umformung korrekt (1 P.)', 'Lösung benannt (1 P.)'],
          lines: 4,
        });
      },
      () => makeTask({
        type: 'multiple-choice',
        points: 2,
        prompt: 'Welcher Term ist äquivalent zu 3(x + 4)?',
        options: ['3x + 12', '3x + 4', 'x + 12', '3x + 7'],
        solution: 'Nach dem Distributivgesetz: 3·x + 3·4 = 3x + 12.',
        rubric: ['Richtiger Term (2 P.)'],
        answerSpace: 'none',
      }),
    ],
  },
  {
    id: 'wahrscheinlichkeit',
    subject: 'Mathematik',
    title: 'Wahrscheinlichkeitsrechnung',
    aliases: ['wahrscheinlichkeit', 'zufall', 'würfel', 'laplace', 'baumdiagramm', 'gegenereignis'],
    gradeLevels: [7, 8, 9, 10],
    summary: 'Die Wahrscheinlichkeit eines Ereignisses liegt zwischen 0 und 1. Bei Laplace-Experimenten gilt P(E) = günstige Ergebnisse / alle Ergebnisse.',
    keyPoints: [
      'P(E) liegt immer zwischen 0 und 1.',
      'Gegenereignis: P(nicht E) = 1 − P(E).',
      'Beim Baumdiagramm werden Wahrscheinlichkeiten entlang eines Pfades multipliziert.',
      'Entlang verschiedener Pfade werden Wahrscheinlichkeiten addiert.',
    ],
    definitions: [
      { term: 'Laplace-Experiment', definition: 'Zufallsexperiment, bei dem alle Ergebnisse gleich wahrscheinlich sind.' },
      { term: 'Gegenereignis', definition: 'Ereignis, das genau dann eintritt, wenn E nicht eintritt.' },
      { term: 'Pfadregel', definition: 'Wahrscheinlichkeiten entlang eines Pfades werden multipliziert.' },
    ],
    formulas: [
      { term: 'Laplace-Wahrscheinlichkeit', formula: 'P(E) = günstige Ergebnisse / mögliche Ergebnisse' },
      { term: 'Gegenereignis', formula: 'P(nicht E) = 1 − P(E)' },
    ],
    examples: [
      { title: 'Gerade Zahl beim Würfel', steps: ['Günstig: 2, 4, 6 → 3 Ergebnisse', 'Möglich: 6 Ergebnisse', 'P = 3/6 = 1/2'] },
      { title: 'Zwei rote Kugeln ohne Zurücklegen', steps: ['P(rot 1) = 3/5', 'P(rot 2 | rot 1) = 2/4', 'P = 3/5 · 2/4 = 3/10'] },
    ],
    mnemonic: '„Pfad multiplizieren, Summe addieren“ – entlang des Astes mal, Äste zusammen plus.',
    misconceptions: [
      'Beim Ziehen ohne Zurücklegen ändert sich die Gesamtzahl der Kugeln.',
      'Unabhängige Ereignisse werden multipliziert, nicht addiert.',
    ],
    quickQuestions: [
      { q: 'Wie groß ist die Wahrscheinlichkeit, mit einem Würfel eine 6 zu würfeln?', a: '1/6.', type: 'calculation' },
      { q: 'Wie lautet die Gegenwahrscheinlichkeit zu P(E) = 0,3?', a: '0,7.', type: 'calculation' },
      { q: 'Was gilt für die Summe der Wahrscheinlichkeiten aller Ergebnisse?', a: 'Sie ist 1 (100 %).', options: ['1', '0', '0,5', 'Unendlich'], type: 'multiple-choice' },
    ],
    taskFactories: [
      (rng) => {
        const event = rng.pick(['gerade Zahl', 'Zahl größer als 4', 'Primzahl', 'Zahl kleiner als 3']);
        const map: Record<string, { good: number; list: string }> = {
          'gerade Zahl': { good: 3, list: '2, 4, 6' },
          'Zahl größer als 4': { good: 2, list: '5, 6' },
          Primzahl: { good: 3, list: '2, 3, 5' },
          'Zahl kleiner als 3': { good: 2, list: '1, 2' },
        };
        const data = map[event];
        return makeTask({
          type: 'calculation',
          points: 3,
          prompt: `Ein fairer Würfel wird einmal geworfen. Berechne die Wahrscheinlichkeit für das Ereignis „${event}“ und gib sie als Bruch und in Prozent an.`,
          solution: `Günstige Ergebnisse: ${data.list} (${data.good} von 6). P = ${data.good}/6 = ${fraction(data.good, 6)} = ${fmt((data.good / 6) * 100)} %.`,
          rubric: ['Günstige Ergebnisse korrekt gezählt (1 P.)', 'Bruch richtig (1 P.)', 'Prozentangabe richtig (1 P.)'],
          lines: 3,
        });
      },
      (rng) => {
        const red = rng.int(3, 6);
        const blue = rng.int(2, 5);
        const total = red + blue;
        const p = (red / total) * ((red - 1) / (total - 1));
        return makeTask({
          type: 'transfer',
          points: 4,
          prompt: `In einer Urne liegen ${red} rote und ${blue} blaue Kugeln. Es werden zwei Kugeln ohne Zurücklegen gezogen. Berechne die Wahrscheinlichkeit, dass beide Kugeln rot sind.`,
          solution: `P(rot, rot) = ${red}/${total} · ${red - 1}/${total - 1} = ${fraction(red, total)} · ${fraction(red - 1, total - 1)} = ${fmt(p, 3)} (ca. ${fmt(p * 100)} %).`,
          rubric: ['Erste Wahrscheinlichkeit (1 P.)', 'Zweite Wahrscheinlichkeit ohne Zurücklegen (1 P.)', 'Pfadregel/Multiplikation (1 P.)', 'Ergebnis gerundet (1 P.)'],
          lines: 5,
        });
      },
      (rng) => {
        const a = rng.int(1, 6);
        const b = 7 - a;
        return makeTask({
          type: 'calculation',
          points: 3,
          prompt: `Zwei faire Würfel werden gleichzeitig geworfen. Wie groß ist die Wahrscheinlichkeit, dass die Augensumme ${a + b} beträgt?`,
          solution: `Es gibt 36 gleich wahrscheinliche Ergebnisse. Günstig sind (${a}|${b}) und (${b}|${a}), insgesamt 2 Ergebnisse. P = 2/36 = 1/18.`,
          rubric: ['Alle Ergebnisse erkannt: 36 (1 P.)', 'Günstige Ergebnisse gezählt (1 P.)', 'Bruch gekürzt (1 P.)'],
          lines: 4,
        });
      },
      () => makeTask({
        type: 'true-false',
        points: 2,
        prompt: 'Behauptung: Die Wahrscheinlichkeit eines Ereignisses kann auch 1,2 betragen.',
        options: ['falsch', 'richtig'],
        solution: 'falsch. Wahrscheinlichkeiten liegen immer zwischen 0 und 1 (bzw. 0 % und 100 %).',
        rubric: ['Richtige Entscheidung (1 P.)', 'Begründung (1 P.)'],
        answerSpace: 'lines',
        lines: 2,
      }),
    ],
  },
  {
    id: 'geometrie-flaechen-volumen',
    subject: 'Mathematik',
    title: 'Flächen und Volumen',
    aliases: ['geometrie', 'fläche', 'umfang', 'volumen', 'kreis', 'zylinder', 'dreieck', 'rechteck'],
    gradeLevels: [5, 6, 7, 8, 9, 10],
    summary: 'Flächen werden in Quadrat-Einheiten, Volumen in Kubik-Einheiten gemessen. Formeln für Dreieck, Kreis, Quader und Zylinder sind Grundlage vieler Anwendungen.',
    keyPoints: [
      'Dreieck: A = g·h/2.',
      'Kreis: A = π·r², U = 2·π·r.',
      'Quader: V = a·b·c, Oberfläche O = 2(ab + ac + bc).',
      'Zylinder: V = π·r²·h.',
      'Einheiten: 1 m² = 100 dm² = 10.000 cm²; 1 m³ = 1.000 dm³.',
    ],
    definitions: [
      { term: 'Flächeninhalt', definition: 'Größe einer zweidimensionalen Fläche.' },
      { term: 'Volumen', definition: 'Rauminhalt eines dreidimensionalen Körpers.' },
      { term: 'Radius', definition: 'Abstand vom Mittelpunkt zum Kreisrand.' },
    ],
    formulas: [
      { term: 'Dreieck', formula: 'A = g · h / 2' },
      { term: 'Kreisfläche', formula: 'A = π · r²' },
      { term: 'Kreisumfang', formula: 'U = 2 · π · r' },
      { term: 'Quader-Volumen', formula: 'V = a · b · c' },
      { term: 'Zylinder-Volumen', formula: 'V = π · r² · h' },
    ],
    examples: [
      { title: 'Dreieck mit g = 8 cm, h = 5 cm', steps: ['A = 8 · 5 / 2', 'A = 20 cm²'] },
      { title: 'Kreis mit r = 4 cm', steps: ['A = π · 4²', 'A ≈ 3,14 · 16 = 50,24 cm²'] },
    ],
    mnemonic: 'Fläche = „Länge mal Breite“, Volumen = „Länge mal Breite mal Höhe“.',
    misconceptions: [
      'Beim Dreieck wird die Halbierung vergessen.',
      'Radius und Durchmesser werden verwechselt (d = 2r).',
      'Flächen- und Längeneinheiten dürfen nicht gemischt werden.',
    ],
    quickQuestions: [
      { q: 'Wie lautet die Flächenformel eines Dreiecks?', a: 'A = g · h / 2.', type: 'short-answer' },
      { q: 'Wie hängen Durchmesser und Radius zusammen?', a: 'Der Durchmesser ist doppelt so groß wie der Radius: d = 2r.', type: 'short-answer' },
      { q: 'Wie viele cm² sind 1 m²?', a: '10.000 cm².', options: ['10.000', '100', '1.000', '100.000'], type: 'multiple-choice' },
    ],
    taskFactories: [
      (rng) => {
        const g = rng.int(4, 16);
        const h = rng.int(3, 12);
        return makeTask({
          type: 'calculation',
          points: 2,
          prompt: `Ein Dreieck hat die Grundseite g = ${g} cm und die Höhe h = ${h} cm. Berechne den Flächeninhalt.`,
          solution: `A = ${g} · ${h} / 2 = ${(g * h) / 2} cm².`,
          rubric: ['Formel korrekt (1 P.)', 'Ergebnis mit Einheit (1 P.)'],
          lines: 3,
        });
      },
      (rng) => {
        const r = rng.int(2, 8);
        const area = 3.14 * r * r;
        const circumference = 2 * 3.14 * r;
        return makeTask({
          type: 'calculation',
          points: 4,
          prompt: `Ein Kreis hat den Radius r = ${r} cm. Berechne Flächeninhalt und Umfang (π ≈ 3,14).`,
          solution: `A = 3,14 · ${r}² = ${fmt(area)} cm². U = 2 · 3,14 · ${r} = ${fmt(circumference)} cm.`,
          rubric: ['Kreisfläche korrekt (1 P.)', 'Einheit cm² (1 P.)', 'Umfang korrekt (1 P.)', 'Einheit cm (1 P.)'],
          lines: 5,
        });
      },
      (rng) => {
        const a = rng.int(2, 6);
        const b = rng.int(3, 8);
        const c = rng.int(2, 5);
        const volume = a * b * c;
        return makeTask({
          type: 'transfer',
          points: 4,
          prompt: `Ein quaderförmiges Aquarium ist ${a} dm lang, ${b} dm breit und ${c} dm hoch. Berechne das Volumen in Litern (1 dm³ = 1 l).`,
          solution: `V = ${a} · ${b} · ${c} = ${volume} dm³ = ${volume} l.`,
          rubric: ['Formel korrekt (1 P.)', 'Werte eingesetzt (1 P.)', 'Volumen berechnet (1 P.)', 'Umrechnung in Liter (1 P.)'],
          lines: 4,
        });
      },
      (rng) => {
        const r = rng.int(2, 5);
        const h = rng.int(4, 10);
        const volume = 3.14 * r * r * h;
        return makeTask({
          type: 'calculation',
          points: 3,
          prompt: `Eine Konservendose ist zylinderförmig mit r = ${r} cm und h = ${h} cm. Berechne das Volumen (π ≈ 3,14).`,
          solution: `V = 3,14 · ${r}² · ${h} = ${fmt(volume)} cm³.`,
          rubric: ['Formel korrekt (1 P.)', 'Werte eingesetzt (1 P.)', 'Ergebnis mit Einheit (1 P.)'],
          lines: 4,
        });
      },
    ],
  },
  {
    id: 'bruchrechnung',
    subject: 'Mathematik',
    title: 'Bruchrechnung',
    aliases: ['brüche', 'bruch', 'nenner', 'zähler', 'erweitern', 'kürzen'],
    gradeLevels: [5, 6, 7, 8],
    summary: 'Brüche beschreiben Teile eines Ganzen. Beim Addieren werden Nenner gleichnamig gemacht, beim Multiplizieren Zähler mal Zähler und Nenner mal Nenner gerechnet.',
    keyPoints: [
      'Der Nenner gibt an, in wie viele Teile geteilt wird.',
      'Der Zähler zählt die Teile.',
      'Addieren/Subtrahieren nur mit gleichem Nenner.',
      'Multiplizieren: Zähler·Zähler, Nenner·Nenner.',
      'Dividieren durch einen Bruch = mit dem Kehrwert multiplizieren.',
    ],
    definitions: [
      { term: 'Zähler', definition: 'Obere Zahl eines Bruchs; Anzahl der Teile.' },
      { term: 'Nenner', definition: 'Untere Zahl; Anzahl der Teile des Ganzen.' },
      { term: 'Kürzen', definition: 'Zähler und Nenner durch denselben Teiler dividieren.' },
    ],
    formulas: [
      { term: 'Addition', formula: 'a/b + c/d = (ad + bc) / bd' },
      { term: 'Multiplikation', formula: 'a/b · c/d = ac / bd' },
      { term: 'Division', formula: 'a/b : c/d = a/b · d/c' },
    ],
    examples: [
      { title: '1/3 + 1/4', steps: ['Hauptnenner 12', '4/12 + 3/12 = 7/12'] },
      { title: '2/3 · 3/4', steps: ['(2·3)/(3·4) = 6/12', 'Gekürzt: 1/2'] },
    ],
    mnemonic: '„Beim Plus und Minus gleichnamig, beim Mal einfach geradeaus.“',
    misconceptions: [
      'Beim Addieren werden Zähler und Nenner nicht einzeln addiert.',
      'Bei der Division wird nicht durch den Kehrwert des ersten Bruchs geteilt.',
    ],
    quickQuestions: [
      { q: 'Was ist 1/2 + 1/4?', a: '3/4.', type: 'calculation' },
      { q: 'Wie kürzt man 6/8 vollständig?', a: '3/4 (Teilen durch 2).', type: 'short-answer' },
      { q: 'Was ist 2/3 · 3/5?', a: '6/15 = 2/5.', type: 'calculation' },
    ],
    taskFactories: [
      (rng) => {
        const b = rng.int(3, 7);
        const a = rng.int(1, b - 1);
        const c = rng.int(1, b - 1);
        const sum = a + c;
        return makeTask({
          type: 'calculation',
          points: 2,
          prompt: `Berechne ${a}/${b} + ${c}/${b} und kürze das Ergebnis vollständig.`,
          solution: `${a}/${b} + ${c}/${b} = ${sum}/${b}${gcd(sum, b) > 1 ? ` = ${fraction(sum, b)}` : ''}.`,
          rubric: ['Nenner beibehalten (1 P.)', 'Ergebnis gekürzt (1 P.)'],
          lines: 2,
        });
      },
      (rng) => {
        const a = rng.int(1, 5);
        const b = rng.int(2, 6);
        const c = rng.int(1, 5);
        const d = rng.int(2, 6);
        const num = a * c;
        const den = b * d;
        return makeTask({
          type: 'calculation',
          points: 3,
          prompt: `Multipliziere ${a}/${b} · ${c}/${d} und kürze vollständig.`,
          solution: `${a}/${b} · ${c}/${d} = ${num}/${den}${gcd(num, den) > 1 ? ` = ${fraction(num, den)}` : ''}.`,
          rubric: ['Zähler multipliziert (1 P.)', 'Nenner multipliziert (1 P.)', 'Vollständig gekürzt (1 P.)'],
          lines: 4,
        });
      },
      () => makeTask({
        type: 'multiple-choice',
        points: 2,
        prompt: 'Welcher Bruch ist größer: 3/4 oder 5/7?',
        options: ['3/4', '5/7', 'Beide sind gleich groß', 'Das lässt sich nicht vergleichen'],
        solution: '3/4 = 21/28 und 5/7 = 20/28. Also ist 3/4 größer.',
        rubric: ['Richtiger Vergleich (2 P.)'],
        answerSpace: 'none',
      }),
      (rng) => {
        const b = rng.int(2, 4) * 2;
        const eaten = rng.int(1, b - 1);
        const left = b - eaten;
        return makeTask({
          type: 'transfer',
          points: 3,
          prompt: `Ein Kuchen ist in ${b} gleich große Stücke geteilt. ${eaten} Stücke werden gegessen. Welcher Bruchteil des Kuchens ist noch übrig? Kürze, wenn möglich.`,
          solution: `Übrig sind ${left}/${b}${gcd(left, b) > 1 ? ` = ${fraction(left, b)}` : ''}.`,
          rubric: ['Anteil korrekt gebildet (2 P.)', 'Gekürzt (1 P.)'],
          lines: 3,
        });
      },
    ],
  },
  {
    id: 'dreisatz',
    subject: 'Mathematik',
    title: 'Dreisatz',
    aliases: ['proportional', 'antiproportional', 'schlussrechnung', 'verhältnis'],
    gradeLevels: [6, 7, 8],
    summary: 'Der Dreisatz löst Verhältnisaufgaben über drei Schritte: bekannte Beziehung, Schluss auf eine Einheit, Hochrechnung auf die gesuchte Größe.',
    keyPoints: [
      'Proportional: mehr Menge → mehr Wert (gleicher Faktor).',
      'Antiproportional: mehr Arbeiter → weniger Zeit (Produkt konstant).',
      'Erst auf die Einheit schließen, dann auf den Zielwert.',
      'Einheiten immer mitschreiben und prüfen.',
    ],
    definitions: [
      { term: 'Proportionale Zuordnung', definition: 'Verdoppelt sich die eine Größe, verdoppelt sich auch die andere.' },
      { term: 'Antiproportionale Zuordnung', definition: 'Verdoppelt sich die eine Größe, halbiert sich die andere.' },
    ],
    formulas: [
      { term: 'Proportional', formula: 'x = (b · c) / a bei a → b, c → x' },
      { term: 'Antiproportional', formula: 'x = (a · b) / c bei a → b, c → x' },
    ],
    examples: [
      { title: '5 Hefte kosten 10 €, 8 Hefte?', steps: ['5 Hefte = 10 €', '1 Heft = 2 €', '8 Hefte = 16 €'] },
      { title: '4 Maschinen brauchen 12 Tage, 6 Maschinen?', steps: ['4 · 12 = 48 Maschinentage', '48 / 6 = 8 Tage'] },
    ],
    mnemonic: '„Je mehr, desto mehr“ (proportional) gegen „je mehr, desto weniger“ (antiproportional).',
    misconceptions: [
      'Nicht jede Zuordnung ist proportional; erst prüfen, ob das Produkt oder der Quotient konstant bleibt.',
      'Der Zwischenschritt auf die Einheit ist kein Pflichtritual, macht aber Fehler sichtbar.',
    ],
    quickQuestions: [
      { q: 'Woran erkennt man eine proportionale Zuordnung?', a: 'Der Quotient der Werte ist konstant; doppelte Menge bedeutet doppelten Wert.', type: 'short-answer' },
      { q: '5 kg kosten 20 €. Was kosten 8 kg?', a: '32 €.', type: 'calculation' },
      { q: 'Ist „mehr Arbeiter, weniger Zeit“ proportional oder antiproportional?', a: 'Antiproportional.', options: ['antiproportional', 'proportional', 'weder noch', 'beides'], type: 'multiple-choice' },
    ],
    taskFactories: [
      (rng) => {
        const n = rng.int(2, 8);
        const price = rng.int(2, 9) * 2;
        const m = rng.int(3, 12);
        const total = (price / n) * m;
        return makeTask({
          type: 'calculation',
          points: 3,
          prompt: `${n} Hefte kosten ${euro(price)}. Wie viel kosten ${m} Hefte?`,
          solution: `1 Heft kostet ${euro(price / n)}. ${m} Hefte kosten ${m} · ${euro(price / n)} = ${euro(total)}.`,
          rubric: ['Auf eine Einheit geschlossen (1 P.)', 'Hochgerechnet (1 P.)', 'Ergebnis mit Einheit (1 P.)'],
          lines: 3,
        });
      },
      (rng) => {
        const workers = rng.int(2, 6);
        const days = rng.int(4, 12);
        const more = workers + rng.int(1, 4);
        const result = (workers * days) / more;
        return makeTask({
          type: 'transfer',
          points: 3,
          prompt: `${workers} Bauarbeiter benötigen für eine Mauer ${days} Tage. Wie lange brauchen ${more} Bauarbeiter bei gleicher Leistung?`,
          solution: `Arbeitsaufwand: ${workers} · ${days} = ${workers * days} Arbeitertage. Neue Zeit: ${workers * days} / ${more} = ${fmt(result)} Tage.`,
          rubric: ['Antiproportionalität erkannt (1 P.)', 'Produkt konstant angesetzt (1 P.)', 'Ergebnis mit Einheit (1 P.)'],
          lines: 4,
        });
      },
      (rng) => {
        const persons = rng.int(2, 6);
        const liters = persons * rng.int(1, 2);
        const target = persons + rng.int(1, 4);
        const needed = (liters / persons) * target;
        return makeTask({
          type: 'calculation',
          points: 2,
          prompt: `Für ${persons} Personen werden ${liters} l Saft benötigt. Wie viel Saft braucht man für ${target} Personen?`,
          solution: `Pro Person: ${fmt(liters / persons)} l. Für ${target} Personen: ${target} · ${fmt(liters / persons)} = ${fmt(needed)} l.`,
          rubric: ['Einheitswert (1 P.)', 'Ergebnis (1 P.)'],
          lines: 2,
        });
      },
      () => makeTask({
        type: 'multiple-choice',
        points: 2,
        prompt: 'Welche Zuordnung ist antiproportional?',
        options: ['Anzahl der Pumpen – benötigte Zeit zum Leerpumpen', 'Menge der Äpfel – Preis', 'Gefahrene Stunden – Strecke bei gleicher Geschwindigkeit', 'Anzahl der Seiten – benötigte Zeit beim Lesen'],
        solution: 'Mehr Pumpen benötigen weniger Zeit: antiproportional. Die anderen Beispiele sind proportional.',
        rubric: ['Richtige Zuordnung (2 P.)'],
        answerSpace: 'none',
      }),
    ],
  },
  {
    id: 'potenzen-exponentielles-wachstum',
    subject: 'Mathematik',
    title: 'Potenzen und exponentielles Wachstum',
    aliases: ['potenzgesetze', 'exponentialgleichung', 'exponentielles wachstum', 'zinseszins', 'wachstumsfaktor'],
    gradeLevels: [10],
    summary: 'Potenzen vereinfachen Terme. Bei exponentiellem Wachstum wird in gleichen Zeitabschnitten jeweils mit demselben Faktor multipliziert.',
    keyPoints: ['a^m · a^n = a^(m+n)', 'a^m : a^n = a^(m−n) für a ≠ 0', 'Wachstumsfaktor q = 1 + p/100, Abnahmefaktor q = 1 − p/100', 'K_n = K_0 · q^n; q und n müssen zur Zeiteinheit passen.'],
    definitions: [
      { term: 'Wachstumsfaktor q', definition: 'Multiplikativer Faktor pro Zeitabschnitt; bei Wachstum um p Prozent ist q = 1 + p/100.' },
      { term: 'Zinseszins', definition: 'Zinsen werden zum Kapital addiert und in den folgenden Zeitabschnitten mitverzinst.' },
      { term: 'Exponentielles Wachstum', definition: 'In gleichen Zeitabschnitten wird eine Größe jeweils mit demselben Faktor multipliziert.' },
    ],
    formulas: [
      { term: 'Potenzgesetz', formula: 'a^m · a^n = a^(m+n); a^m : a^n = a^(m−n)' },
      { term: 'Wachstum', formula: 'K_n = K_0 · q^n; q = 1 + p/100' },
      { term: 'Abnahme', formula: 'K_n = K_0 · q^n; q = 1 − p/100' },
    ],
    examples: [
      { title: 'Zinseszins', steps: ['K_0 = 1.000 €, p = 5 %, q = 1,05', 'Nach 2 Jahren: K_2 = 1.000 · 1,05²', 'K_2 = 1.102,50 €'] },
      { title: 'Potenzgesetz', steps: ['x³ · x² = x^(3+2)', 'Ergebnis: x⁵'] },
    ],
    mnemonic: 'Beim Wachstum bleibt der Faktor pro Zeitabschnitt gleich; Prozentpunkte nicht jedes Jahr addieren.',
    misconceptions: ['Bei Zinseszins werden die Zinsen mitverzinst.', 'Ein Prozent Wachstum bedeutet q = 1,01, nicht q = 0,01.', 'Die Zeiteinheit im Exponenten muss zur Einheit des Wachstumsfaktors passen.'],
    quickQuestions: [
      { q: 'Wie lautet der Wachstumsfaktor bei 3 % Zunahme?', a: 'q = 1,03.', type: 'short-answer' },
      { q: 'Wie viel sind 2.000 € nach einem Jahr bei 4 % Zinseszins?', a: '2.080 €.', type: 'calculation' },
      { q: 'Vereinfache a⁴ · a³.', a: 'a⁷.', type: 'short-answer' },
    ],
    taskFactories: [
      (rng) => {
        const principal = rng.int(5, 25) * 100;
        const percent = rng.int(2, 6);
        const years = rng.int(2, 4);
        const factor = 1 + percent / 100;
        const end = principal * factor ** years;
        return makeTask({
          type: 'calculation', points: 4,
          prompt: `Ein Guthaben von ${euro(principal)} wird ${years} Jahre lang jährlich mit ${percent} % verzinst. Berechne das Endkapital mit Zinseszins.`,
          solution: `q = 1 + ${percent}/100 = ${fmt(factor, 2)}.\nK_${years} = ${euro(principal)} · ${fmt(factor, 2)}^${years} = ${euro(end)}.`,
          rubric: ['Wachstumsfaktor korrekt bestimmt (1 P.)', 'Zinseszinsformel korrekt (1 P.)', 'Potenz berechnet (1 P.)', 'Endkapital mit Einheit (1 P.)'], lines: 5,
        });
      },
      (rng) => {
        const m = rng.int(2, 5);
        const n = rng.int(1, 4);
        return makeTask({ type: 'short-answer', points: 2, prompt: `Vereinfache den Term x^${m} · x^${n}.`, solution: `x^${m} · x^${n} = x^(${m}+${n}) = x^${m + n}.`, rubric: ['Exponenten addiert (1 P.)', 'Term korrekt vereinfacht (1 P.)'], lines: 3 });
      },
    ],
  },
  {
    id: 'trigonometrie-rechtwinkliges-dreieck',
    subject: 'Mathematik',
    title: 'Trigonometrie im rechtwinkligen Dreieck',
    aliases: ['sinus', 'kosinus', 'cosinus', 'tangens', 'trigonometrie', 'steigungswinkel'],
    gradeLevels: [10],
    summary: 'Sinus, Kosinus und Tangens verknüpfen Seiten und Winkel eines rechtwinkligen Dreiecks. Gegen- und Ankathete beziehen sich auf den betrachteten spitzen Winkel.',
    keyPoints: ['sin(α) = Gegenkathete / Hypotenuse', 'cos(α) = Ankathete / Hypotenuse', 'tan(α) = Gegenkathete / Ankathete', 'Der Taschenrechner muss für Gradmaße auf DEG stehen.'],
    definitions: [
      { term: 'Hypotenuse', definition: 'Die dem rechten Winkel gegenüberliegende, längste Seite.' },
      { term: 'Gegenkathete', definition: 'Die dem betrachteten Winkel gegenüberliegende Kathete.' },
      { term: 'Ankathete', definition: 'Die am betrachteten Winkel anliegende Kathete, nicht die Hypotenuse.' },
    ],
    formulas: [
      { term: 'Sinus', formula: 'sin(α) = Gegenkathete / Hypotenuse' },
      { term: 'Kosinus', formula: 'cos(α) = Ankathete / Hypotenuse' },
      { term: 'Tangens', formula: 'tan(α) = Gegenkathete / Ankathete' },
    ],
    examples: [{ title: 'Winkel berechnen', steps: ['Gegenkathete = 3 cm, Ankathete = 4 cm', 'tan(α) = 3/4 = 0,75', 'α = arctan(0,75) ≈ 36,9°'] }],
    mnemonic: 'SOH-CAH-TOA: Sinus Gegen/Hypotenuse, Kosinus An/Hypotenuse, Tangens Gegen/An.',
    misconceptions: ['Gegen- und Ankathete hängen vom betrachteten Winkel ab.', 'Beim Winkelmaß Gradmodus (DEG) verwenden.', 'Zwischenergebnisse nicht zu früh runden.'],
    quickQuestions: [
      { q: 'Welche Seiten stehen in tan(α)?', a: 'Gegenkathete durch Ankathete.', type: 'short-answer' },
      { q: 'Eine Gegenkathete ist 3 cm, die Hypotenuse 5 cm. Wie groß ist sin(α)?', a: 'sin(α) = 3/5 = 0,6.', type: 'calculation' },
    ],
    taskFactories: [
      (rng) => {
        const opposite = rng.int(3, 12);
        const adjacent = rng.int(4, 15);
        const angle = Math.atan(opposite / adjacent) * 180 / Math.PI;
        return makeTask({ type: 'calculation', points: 3, prompt: `In einem rechtwinkligen Dreieck sind Gegenkathete ${opposite} cm und Ankathete ${adjacent} cm. Berechne den Winkel α auf eine Nachkommastelle.`, solution: `tan(α) = ${opposite}/${adjacent}.\nα = arctan(${fmt(opposite / adjacent, 3)}) ≈ ${fmt(angle, 1)}°.`, rubric: ['Passendes Verhältnis Tangens (1 P.)', 'Umkehrfunktion arctan (1 P.)', 'Ergebnis in Grad (1 P.)'], lines: 4 });
      },
      (rng) => {
        const opposite = rng.int(3, 8);
        const hypotenuse = opposite + rng.int(2, 7);
        const adjacent = Math.sqrt(hypotenuse ** 2 - opposite ** 2);
        return makeTask({ type: 'calculation', points: 3, prompt: `In einem rechtwinkligen Dreieck ist die Hypotenuse ${hypotenuse} cm und die Gegenkathete zu α ${opposite} cm. Berechne die Ankathete auf eine Nachkommastelle.`, solution: `Mit dem Satz des Pythagoras: a² = ${hypotenuse}² − ${opposite}² = ${hypotenuse ** 2 - opposite ** 2}.\na = √${hypotenuse ** 2 - opposite ** 2} ≈ ${fmt(adjacent, 1)} cm.`, rubric: ['Pythagoras richtig umgestellt (1 P.)', 'Wurzel gezogen (1 P.)', 'Länge mit Einheit (1 P.)'], lines: 4 });
      },
    ],
  },
  {
    id: 'wahrscheinlichkeit-baumdiagramm',
    subject: 'Mathematik',
    title: 'Mehrstufige Zufallsexperimente',
    aliases: ['baumdiagramm', 'pfadregel', 'zweistufige zufallsexperimente', 'produktregel', 'summenregel'],
    gradeLevels: [10],
    summary: 'Baumdiagramme bilden mehrstufige Zufallsexperimente ab. Entlang eines Pfades werden Wahrscheinlichkeiten multipliziert, verschiedene passende Pfade addiert.',
    keyPoints: ['Produktregel: Wahrscheinlichkeiten entlang eines Pfades multiplizieren.', 'Summenregel: Wahrscheinlichkeiten disjunkter passender Pfade addieren.', 'Mit Zurücklegen bleiben die Wahrscheinlichkeiten gleich.', 'Ohne Zurücklegen ändern sich die Anzahlen nach jeder Ziehung.'],
    definitions: [
      { term: 'Pfad', definition: 'Eine Folge von Ergebnissen vom Start bis zu einem Endpunkt im Baumdiagramm.' },
      { term: 'Produktregel', definition: 'Die Wahrscheinlichkeit eines vollständigen Pfades ist das Produkt der Zweigwahrscheinlichkeiten.' },
      { term: 'Summenregel', definition: 'Die Wahrscheinlichkeit eines Ereignisses ist die Summe der Wahrscheinlichkeiten seiner disjunkten Pfade.' },
    ],
    formulas: [
      { term: 'Produktregel', formula: 'P(A und B) = P(A) · P(B|A)' },
      { term: 'Summenregel', formula: 'P(E) = Summe der Wahrscheinlichkeiten aller zu E gehörenden disjunkten Pfade' },
    ],
    examples: [{ title: 'Zweimal eine rote Kugel ohne Zurücklegen', steps: ['Urne: 3 rote, 2 blaue Kugeln', 'P(rot, dann rot) = 3/5 · 2/4', 'P = 6/20 = 0,3 = 30 %'] }],
    mnemonic: 'Entlang des Weges multiplizieren, passende Wege zusammenzählen.',
    misconceptions: ['Ohne Zurücklegen ändern sich Zähler und Gesamtzahl.', 'Die Summenregel gilt für disjunkte Pfade.', '„Mindestens einmal“ umfasst mehrere Pfade.'],
    quickQuestions: [
      { q: 'Wie berechnet man die Wahrscheinlichkeit eines vollständigen Pfades?', a: 'Die Zweigwahrscheinlichkeiten entlang des Pfades multiplizieren.', type: 'short-answer' },
      { q: 'In einer Urne sind 2 rote und 3 blaue Kugeln. P(zweimal rot mit Zurücklegen)?', a: '2/5 · 2/5 = 4/25 = 16 %.', type: 'calculation' },
    ],
    taskFactories: [
      (rng) => {
        const red = rng.int(2, 5);
        const blue = rng.int(2, 5);
        const total = red + blue;
        const numerator = red * (red - 1);
        const denominator = total * (total - 1);
        const probability = numerator / denominator;
        return makeTask({ type: 'calculation', points: 3, prompt: `In einer Urne liegen ${red} rote und ${blue} blaue Kugeln. Es werden zwei Kugeln ohne Zurücklegen gezogen. Berechne die Wahrscheinlichkeit für zweimal Rot.`, solution: `P(R,R) = ${red}/${total} · ${red - 1}/${total - 1} = ${numerator}/${denominator} = ${fmt(probability * 100, 1)} %.`, rubric: ['Erste Ziehung richtig (1 P.)', 'Wahrscheinlichkeit ohne Zurücklegen angepasst (1 P.)', 'Pfad multipliziert und Ergebnis angegeben (1 P.)'], lines: 4 });
      },
      (rng) => {
        const red = rng.int(2, 5);
        const blue = rng.int(2, 5);
        const total = red + blue;
        const probability = 1 - (blue / total) ** 2;
        return makeTask({ type: 'calculation', points: 3, prompt: `In einer Urne liegen ${red} rote und ${blue} blaue Kugeln. Es wird zweimal mit Zurücklegen gezogen. Berechne die Wahrscheinlichkeit, mindestens einmal Rot zu ziehen.`, solution: `Gegenereignis: zweimal Blau.\nP(mindestens einmal Rot) = 1 − (${blue}/${total})² = ${fmt(probability * 100, 1)} %.`, rubric: ['Gegenereignis erkannt (1 P.)', 'Gegenwahrscheinlichkeit korrekt berechnet (1 P.)', 'Ergebnis in Prozent (1 P.)'], lines: 4 });
      },
    ],
  },
];
