import type { TopicEntry } from './types';
import { euro, fmt, makeTask } from './types';

export const physicsTopics: TopicEntry[] = [
  {
    id: 'mechanik',
    subject: 'Physik',
    title: 'Mechanik: Kraft, Arbeit und Geschwindigkeit',
    aliases: ['geschwindigkeit', 'kraft', 'arbeit', 'dichte', 'newton', 'bewegung'],
    gradeLevels: [7, 8, 9, 10],
    summary: 'Die Mechanik beschreibt Bewegungen und Kräfte. Geschwindigkeit, Kraft, Arbeit und Dichte werden über einfache Formeln verknüpft.',
    keyPoints: [
      'Geschwindigkeit v = s / t (Strecke durch Zeit).',
      'Kraft F = m · a; Gewichtskraft F_G = m · g mit g ≈ 10 N/kg.',
      'Arbeit W = F · s, wenn Kraft und Weg in dieselbe Richtung zeigen.',
      'Dichte ρ = m / V.',
      'Einheiten: 1 m/s = 3,6 km/h.',
    ],
    definitions: [
      { term: 'Geschwindigkeit', definition: 'Zurückgelegte Strecke pro Zeit.' },
      { term: 'Kraft', definition: 'Ursache für die Änderung von Bewegung oder Form; Einheit Newton (N).' },
      { term: 'Dichte', definition: 'Masse pro Volumen; Einheit g/cm³ oder kg/m³.' },
    ],
    formulas: [
      { term: 'Geschwindigkeit', formula: 'v = s / t' },
      { term: 'Gewichtskraft', formula: 'F_G = m · g (g ≈ 10 N/kg)' },
      { term: 'Arbeit', formula: 'W = F · s (Einheit Joule)' },
      { term: 'Dichte', formula: 'ρ = m / V' },
    ],
    examples: [
      { title: '120 km in 2 h', steps: ['v = 120 km / 2 h', 'v = 60 km/h'] },
      { title: 'Masse 5 kg, g = 10 N/kg', steps: ['F_G = 5 · 10', 'F_G = 50 N'] },
    ],
    mnemonic: '„v gleich s durch t“ – Weg oben, Zeit unten.',
    misconceptions: [
      'Gewicht (Kraft in N) und Masse (in kg) sind nicht dasselbe.',
      'Bei der Arbeit müssen Kraft und Weg parallel sein, sonst zählt nur der Anteil.',
    ],
    quickQuestions: [
      { q: 'Mit welcher Formel berechnet man die Geschwindigkeit?', a: 'v = s / t.', type: 'short-answer' },
      { q: 'Welche Einheit hat die Kraft?', a: 'Newton (N).', options: ['Newton', 'Joule', 'Watt', 'Pascal'], type: 'multiple-choice' },
      { q: 'Was ist die Gewichtskraft eines Körpers mit 2 kg (g = 10 N/kg)?', a: '20 N.', type: 'calculation' },
    ],
    taskFactories: [
      (rng) => {
        const s = rng.int(10, 60) * 10;
        const h = rng.int(2, 6) / 2;
        const v = s / h;
        return makeTask({
          type: 'calculation',
          points: 2,
          prompt: `Ein Radfahrer legt ${s} km in ${fmt(h, 1)} Stunden zurück. Berechne seine mittlere Geschwindigkeit in km/h.`,
          solution: `v = ${s} / ${fmt(h, 1)} = ${fmt(v, 1)} km/h.`,
          rubric: ['Formel korrekt (1 P.)', 'Ergebnis mit Einheit (1 P.)'],
          lines: 2,
        });
      },
      (rng) => {
        const m = rng.int(2, 20) * 5;
        const a = rng.int(2, 10);
        const f = m * a;
        return makeTask({
          type: 'calculation',
          points: 3,
          prompt: `Ein Körper der Masse ${m} kg wird mit ${a} m/s² beschleunigt. Berechne die dafür nötige Kraft.`,
          solution: `F = m · a = ${m} · ${a} = ${f} N.`,
          rubric: ['Formel F = m·a (1 P.)', 'Werte eingesetzt (1 P.)', 'Ergebnis mit Einheit N (1 P.)'],
          lines: 3,
        });
      },
      (rng) => {
        const mass = rng.int(2, 20) * 5;
        const volume = rng.int(1, 10);
        const density = mass / volume;
        return makeTask({
          type: 'transfer',
          points: 3,
          prompt: `Ein Stoff hat eine Masse von ${mass} g und ein Volumen von ${volume} cm³. Berechne die Dichte in g/cm³.`,
          solution: `ρ = m / V = ${mass} / ${volume} = ${fmt(density)} g/cm³.`,
          rubric: ['Formel korrekt (1 P.)', 'Werte eingesetzt (1 P.)', 'Einheit angegeben (1 P.)'],
          lines: 3,
        });
      },
      (rng) => {
        const mass = rng.int(2, 15) * 5;
        const g = 10;
        const height = rng.int(2, 8);
        const work = mass * g * height;
        return makeTask({
          type: 'transfer',
          points: 4,
          prompt: `Ein Koffer der Masse ${mass} kg wird ${height} m hochgehoben (g = 10 N/kg). Berechne die Hubarbeit in Joule.`,
          solution: `F_G = ${mass} · 10 = ${mass * g} N. W = F · s = ${mass * g} · ${height} = ${work} J.`,
          rubric: ['Gewichtskraft berechnet (1 P.)', 'Formel W = F·s (1 P.)', 'Werte korrekt (1 P.)', 'Ergebnis mit Einheit (1 P.)'],
          lines: 4,
        });
      },
    ],
  },
  {
    id: 'elektrizitaet',
    subject: 'Physik',
    title: 'Elektrizitätslehre',
    aliases: ['strom', 'spannung', 'widerstand', 'ohm', 'leistung', 'stromkreis', 'kirchhoff'],
    gradeLevels: [8, 9, 10],
    summary: 'Stromkreis, Ohmsches Gesetz und elektrische Leistung beschreiben, wie Spannung, Stromstärke und Widerstand zusammenhängen.',
    keyPoints: [
      'Ohmsches Gesetz: U = R · I.',
      'Leistung: P = U · I.',
      'Elektrische Energie: E = P · t (in kWh für Kosten).',
      'Reihenschaltung: gleiche Stromstärke, Spannungen addieren sich.',
      'Parallelschaltung: gleiche Spannung, Ströme addieren sich.',
    ],
    definitions: [
      { term: 'Spannung U', definition: 'Elektrische Spannung in Volt (V); treibt den Strom an.' },
      { term: 'Stromstärke I', definition: 'Ladungsmenge pro Zeit; Einheit Ampere (A).' },
      { term: 'Widerstand R', definition: 'Hemmung des Stromflusses; Einheit Ohm (Ω).' },
    ],
    formulas: [
      { term: 'Ohmsches Gesetz', formula: 'U = R · I' },
      { term: 'Elektrische Leistung', formula: 'P = U · I' },
      { term: 'Energie', formula: 'E = P · t' },
    ],
    examples: [
      { title: 'U = 12 V, R = 4 Ω', steps: ['I = U / R', 'I = 12 / 4 = 3 A'] },
      { title: '230 V, 2 A', steps: ['P = 230 · 2', 'P = 460 W'] },
    ],
    mnemonic: '„URI“ – U = R · I, das Ohmsche Gesetz als Merkwort.',
    misconceptions: [
      'Die Stromstärke bleibt in einer Reihenschaltung überall gleich.',
      'kWh ist eine Energieeinheit, nicht eine Leistungseinheit.',
    ],
    quickQuestions: [
      { q: 'Wie lautet das Ohmsche Gesetz?', a: 'U = R · I.', type: 'short-answer' },
      { q: 'Welche Einheit hat die elektrische Leistung?', a: 'Watt (W).', options: ['Watt', 'Volt', 'Ampere', 'Ohm'], type: 'multiple-choice' },
      { q: 'Was gilt in einer Reihenschaltung für die Stromstärke?', a: 'Sie ist an allen Stellen gleich groß.', type: 'short-answer' },
    ],
    taskFactories: [
      (rng) => {
        const u = rng.int(2, 24) * 2;
        const r = rng.int(2, 12) * 2;
        const i = u / r;
        return makeTask({
          type: 'calculation',
          points: 2,
          prompt: `An einem Widerstand von ${r} Ω liegt eine Spannung von ${u} V. Berechne die Stromstärke.`,
          solution: `I = U / R = ${u} / ${r} = ${fmt(i)} A.`,
          rubric: ['Formel umgestellt (1 P.)', 'Ergebnis mit Einheit (1 P.)'],
          lines: 3,
        });
      },
      (rng) => {
        const u = rng.pick([12, 24, 230]);
        const i = u === 230 ? rng.int(1, 10) / 10 : rng.int(1, 5);
        const p = u * i;
        return makeTask({
          type: 'calculation',
          points: 3,
          prompt: `Ein Gerät wird mit ${u} V betrieben, dabei fließt ein Strom von ${fmt(i, 1)} A. Berechne die Leistung.`,
          solution: `P = U · I = ${u} · ${fmt(i, 1)} = ${fmt(p, 1)} W.`,
          rubric: ['Formel richtig (1 P.)', 'Werte eingesetzt (1 P.)', 'Ergebnis mit Einheit (1 P.)'],
          lines: 3,
        });
      },
      (rng) => {
        const p = rng.pick([100, 200, 500, 800, 1000, 2000]);
        const hours = rng.int(1, 5);
        const kwh = (p * hours) / 1000;
        const cost = kwh * 0.35;
        return makeTask({
          type: 'transfer',
          points: 4,
          prompt: `Ein Gerät mit ${p} W läuft ${hours} Stunden. Berechne die verbrauchte Energie in kWh und die Kosten bei 0,35 €/kWh.`,
          solution: `E = ${p} W · ${hours} h = ${p * hours} Wh = ${fmt(kwh)} kWh. Kosten = ${fmt(kwh)} · 0,35 = ${euro(cost)}.`,
          rubric: ['Leistung in kW umgerechnet (1 P.)', 'Energie in kWh (1 P.)', 'Kosten berechnet (1 P.)', 'Einheiten korrekt (1 P.)'],
          lines: 4,
        });
      },
      () => makeTask({
        type: 'multiple-choice',
        points: 2,
        prompt: 'Zwei Widerstände sind parallel geschaltet. Welche Aussage ist richtig?',
        options: ['An beiden liegt dieselbe Spannung an.', 'Durch beide fließt derselbe Strom.', 'Der Gesamtwiderstand ist größer als jeder Einzelwiderstand.', 'Die Spannungen addieren sich.'],
        solution: 'In einer Parallelschaltung liegt an allen Zweigen dieselbe Spannung an.',
        rubric: ['Richtige Aussage (2 P.)'],
        answerSpace: 'none',
      }),
    ],
  },
  {
    id: 'optik',
    subject: 'Physik',
    title: 'Optik',
    aliases: ['licht', 'reflexion', 'brechung', 'linse', 'spiegel', 'schatten'],
    gradeLevels: [6, 7, 8, 9],
    summary: 'Optik beschreibt die Ausbreitung, Reflexion und Brechung von Licht sowie die Abbildung durch Linsen.',
    keyPoints: [
      'Licht breitet sich geradlinig aus (Schattenbildung).',
      'Reflexionsgesetz: Einfallswinkel = Ausfallswinkel.',
      'Beim Übergang zwischen Medien wird Licht gebrochen.',
      'Sammellinsen bündeln paralleles Licht im Brennpunkt.',
      'Die Lichtgeschwindigkeit im Vakuum beträgt etwa 300.000 km/s.',
    ],
    definitions: [
      { term: 'Reflexion', definition: 'Zurückwerfen von Licht an einer Oberfläche.' },
      { term: 'Brechung', definition: 'Richtungsänderung des Lichts beim Übergang in ein anderes Medium.' },
      { term: 'Brennpunkt', definition: 'Punkt, in dem parallele Strahlen nach einer Sammellinse zusammenlaufen.' },
    ],
    formulas: [
      { term: 'Reflexionsgesetz', formula: 'Einfallswinkel = Ausfallswinkel' },
      { term: 'Lichtgeschwindigkeit (Vakuum)', formula: 'c ≈ 300.000 km/s' },
    ],
    examples: [
      { title: 'Schatten', steps: ['Lichtquelle ist punktförmig', 'Licht breitet sich geradlinig aus', 'Undurchsichtiger Körper erzeugt Kern- und Halbschatten'] },
    ],
    mnemonic: '„Einfallswinkel gleich Ausfallswinkel“ – Spiegel halten sich an das Gesetz.',
    misconceptions: [
      'Das Bild im ebenen Spiegel ist seitenverkehrt, aber nicht kleiner.',
      'Brechung passiert nur beim Übergang zwischen Medien, nicht im selben Medium.',
    ],
    quickQuestions: [
      { q: 'Wie lautet das Reflexionsgesetz?', a: 'Einfallswinkel = Ausfallswinkel.', type: 'short-answer' },
      { q: 'Warum entsteht ein Schatten?', a: 'Weil Licht sich geradlinig ausbreitet und undurchsichtige Körper es blockieren.', type: 'short-answer' },
      { q: 'Welche Linse bündelt paralleles Licht?', a: 'Eine Sammellinse (Konvexlinse).', options: ['Sammellinse', 'Zerstreuungslinse', 'Planplatte', 'Hohlspiegel'], type: 'multiple-choice' },
      { q: 'Wie schnell ist Licht im Vakuum ungefähr?', a: 'Etwa 300.000 km/s.', options: ['300.000 km/s', '30.000 km/s', '3.000 km/s', '300 km/s'], type: 'multiple-choice' },
    ],
  },
  {
    id: 'energie',
    subject: 'Physik',
    title: 'Energie und Energieumwandlung',
    aliases: ['energie', 'leistung', 'wirkungsgrad', 'energieerhaltung', 'erneuerbar'],
    gradeLevels: [7, 8, 9, 10],
    summary: 'Energie kann umgewandelt, aber nicht erzeugt oder zerstört werden. Der Wirkungsgrad beschreibt, wie viel Nutzenergie übrig bleibt.',
    keyPoints: [
      'Energieerhaltung: Energie geht nicht verloren, sie wird umgewandelt.',
      'Einheit der Energie: Joule (J) oder Kilowattstunde (kWh).',
      'Wirkungsgrad η = Nutzenergie / zugeführte Energie.',
      'Leistung ist Energie pro Zeit: P = E / t.',
    ],
    definitions: [
      { term: 'Wirkungsgrad', definition: 'Verhältnis von nutzbarer Energie zu zugeführter Energie, oft in Prozent.' },
      { term: 'Leistung', definition: 'Umgesetzte Energie pro Zeit; Einheit Watt.' },
    ],
    formulas: [
      { term: 'Wirkungsgrad', formula: 'η = E_nutz / E_zu' },
      { term: 'Leistung', formula: 'P = E / t' },
      { term: 'Energie', formula: 'E = P · t' },
    ],
    examples: [
      { title: 'Glühlampe 60 W, 5 h', steps: ['E = 60 W · 5 h = 300 Wh', 'E = 0,3 kWh'] },
      { title: 'Wirkungsgrad 40 %', steps: ['Von 100 J zugeführter Energie werden 40 J genutzt', '60 J gehen als Wärme verloren'] },
    ],
    mnemonic: '„Energie wird nie weniger – sie wechselt nur die Form.“',
    misconceptions: [
      'Energie wird nicht „verbraucht“, sondern umgewandelt.',
      'Ein hoher Wirkungsgrad bedeutet nicht automatisch hohe Leistung.',
    ],
    quickQuestions: [
      { q: 'Was besagt der Energieerhaltungssatz?', a: 'Energie kann weder erzeugt noch zerstört, nur umgewandelt werden.', type: 'short-answer' },
      { q: 'Wie berechnet man den Wirkungsgrad?', a: 'η = Nutzenergie / zugeführte Energie.', type: 'short-answer' },
      { q: 'Welche Einheit hat Energie?', a: 'Joule (J) bzw. Kilowattstunde (kWh).', options: ['Joule', 'Watt', 'Newton', 'Volt'], type: 'multiple-choice' },
    ],
    taskFactories: [
      (rng) => {
        const p = rng.pick([60, 100, 250, 500, 1000]);
        const t = rng.int(2, 8);
        const energy = (p * t) / 1000;
        return makeTask({
          type: 'calculation',
          points: 3,
          prompt: `Ein Gerät mit der Leistung ${p} W wird ${t} Stunden betrieben. Berechne die umgesetzte Energie in kWh.`,
          solution: `E = P · t = ${p} W · ${t} h = ${p * t} Wh = ${fmt(energy)} kWh.`,
          rubric: ['Formel korrekt (1 P.)', 'Wh berechnet (1 P.)', 'In kWh umgerechnet (1 P.)'],
          lines: 3,
        });
      },
      (rng) => {
        const supplied = rng.int(2, 10) * 100;
        const efficiency = rng.pick([0.25, 0.4, 0.6, 0.75, 0.8]);
        const useful = supplied * efficiency;
        return makeTask({
          type: 'calculation',
          points: 3,
          prompt: `Eine Maschine nimmt ${supplied} J Energie auf und hat einen Wirkungsgrad von ${fmt(efficiency * 100)} %. Berechne die Nutzenergie und die Verlustenergie.`,
          solution: `Nutzenergie = ${supplied} · ${fmt(efficiency, 2)} = ${fmt(useful)} J. Verlust = ${supplied} − ${fmt(useful)} = ${fmt(supplied - useful)} J.`,
          rubric: ['Nutzenergie berechnet (1 P.)', 'Verlust berechnet (1 P.)', 'Einheit Joule (1 P.)'],
          lines: 4,
        });
      },
    ],
  },
];
