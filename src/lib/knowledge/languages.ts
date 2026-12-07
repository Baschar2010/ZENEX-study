import type { TopicEntry } from './types';
import { makeTask } from './types';

export const germanTopics: TopicEntry[] = [
  {
    id: 'rechtschreibung',
    subject: 'Deutsch',
    title: 'Rechtschreibung',
    aliases: ['das oder dass', 'großschreibung', 'dehnung', 'schärfung', 'fehler'],
    gradeLevels: [5, 6, 7, 8, 9, 10],
    summary: 'Sichere Rechtschreibung beruht auf wenigen Grundregeln: Großschreibung von Nomen und Satzanfängen, Unterscheidung von das/dass sowie Dehnung und Schärfung.',
    keyPoints: [
      'Nomen werden großgeschrieben, ebenso Satzanfänge und Anredepronomen in Briefen.',
      '„das“ ist Artikel oder Relativpronomen, „dass“ eine Konjunktion.',
      'Nach langem Vokal steht oft Dehnungs-h, nach kurzem Vokal häufig Doppelkonsonant.',
      'Getrennt- und Zusammenschreibung folgt der Betonung und der Wortart.',
    ],
    definitions: [
      { term: 'Dehnung', definition: 'Lang ausgesprochener Vokal, oft mit Dehnungs-h oder Doppelvokal.' },
      { term: 'Schärfung', definition: 'Kurzer Vokal, häufig gefolgt von Doppelkonsonant.' },
      { term: 'Konjunktion', definition: 'Bindewort, das Sätze oder Satzteile verbindet.' },
    ],
    examples: [
      { title: 'das oder dass?', steps: ['„Das Buch, das ich lese“ → Relativpronomen, mit s.', '„Ich hoffe, dass du kommst“ → Konjunktion, mit ss.', 'Ersatzprobe: Kann man „dieses“ einsetzen? Dann „das“.'] },
    ],
    mnemonic: '„Kannst du ‚dieses‘ sagen, schreibst du ‚das‘ mit einem s.“',
    misconceptions: [
      '„dass“ ist nicht automatisch falsch, wenn es sich auf etwas bezieht – die Ersatzprobe entscheidet.',
      'Nach einem kurzen Vokal steht nicht immer ein Doppelkonsonant; Ausnahmen prüfen.',
    ],
    quickQuestions: [
      { q: 'Welche Schreibung ist richtig: „Ich hoffe, ___ du kommst.“?', a: 'dass – hier ist es eine Konjunktion.', options: ['dass', 'das', 'daß', 'daß es'], type: 'multiple-choice' },
      { q: 'Warum schreibt man „laufen“ mit au?', a: 'Weil „au“ ein Diphthong ist, der als ein Laut geschrieben wird.', type: 'short-answer' },
      { q: 'Welche Ersatzprobe hilft bei das/dass?', a: 'Die Ersatzprobe mit „dieses“: Passt „dieses“, schreibt man „das“.', type: 'short-answer' },
      { q: 'Schreibe das Nomen im Satz groß: „wir gehen ins kino“.', a: '„Wir gehen ins Kino.“ – Satzanfang und Nomen werden großgeschrieben.', type: 'short-answer' },
      { q: 'Wie schreibt man „Fussball“ nach aktueller Rechtschreibung?', a: 'Fußball – mit ß nach langem Vokal.', options: ['Fußball', 'Fussball', 'Fussbal', 'FUSSBALL'], type: 'multiple-choice' },
      { q: 'Welche Wörter schreibt man zusammen?', a: 'Zusammensetzungen wie „Haustür“ werden zusammengeschrieben.', type: 'short-answer' },
    ],
    taskFactories: [
      (rng) => {
        const sentences = [
          { wrong: 'Ich hoffe, das du pünktlich kommst.', right: 'Ich hoffe, dass du pünktlich kommst.', reason: 'Konjunktion „dass“' },
          { wrong: 'Das Buch, dass auf dem Tisch liegt, gehört mir.', right: 'Das Buch, das auf dem Tisch liegt, gehört mir.', reason: 'Relativpronomen „das“ (Ersatzprobe: dieses)' },
          { wrong: 'Wir gehen heute ins kino.', right: 'Wir gehen heute ins Kino.', reason: 'Nomen „Kino“ wird großgeschrieben' },
          { wrong: 'Sie hat den bus verpasst.', right: 'Sie hat den Bus verpasst.', reason: 'Nomen „Bus“ wird großgeschrieben' },
        ];
        const item = rng.pick(sentences);
        return makeTask({
          type: 'short-answer',
          points: 2,
          prompt: `Korrigiere den folgenden Satz und begründe die Korrektur:\n„${item.wrong}“`,
          solution: `Richtig: „${item.right}“ – ${item.reason}.`,
          rubric: ['Fehler erkannt und korrigiert (1 P.)', 'Begründung mit Regel (1 P.)'],
          lines: 3,
        });
      },
      (rng) => {
        const pairs = [
          { word: 'Straße', rule: 'ß nach langem Vokal' },
          { word: 'Fluss', rule: 'ss nach kurzem Vokal' },
          { word: 'fahren', rule: 'Dehnungs-h nach langem Vokal' },
          { word: 'Sonne', rule: 'Doppelkonsonant nach kurzem Vokal' },
          { word: 'Bahn', rule: 'Dehnungs-h nach langem Vokal' },
        ];
        const item = rng.pick(pairs);
        return makeTask({
          type: 'short-answer',
          points: 2,
          prompt: `Erkläre die Schreibung des Wortes „${item.word}“ mit der passenden Rechtschreibregel.`,
          solution: `${item.word}: ${item.rule}.`,
          rubric: ['Regel korrekt benannt (1 P.)', 'Bezug zum Wort (1 P.)'],
          lines: 3,
        });
      },
    ],
  },
  {
    id: 'grammatik',
    subject: 'Deutsch',
    title: 'Grammatik: Satzglieder und Zeitformen',
    aliases: ['satzglieder', 'subjekt', 'prädikat', 'objekt', 'zeitformen', 'aktiv', 'passiv'],
    gradeLevels: [5, 6, 7, 8, 9, 10],
    summary: 'Satzglieder lassen sich durch die Umstellprobe bestimmen. Zeitformen zeigen, wann ein Geschehen stattfindet; Aktiv und Passiv verschieben den Fokus auf Handelnde oder Betroffene.',
    keyPoints: [
      'Subjekt: wer oder was? – Prädikat: was tut das Subjekt?',
      'Akkusativobjekt: wen oder was? – Dativobjekt: wem?',
      'Die Umstellprobe macht Satzglieder sichtbar.',
      'Zeitformen: Präsens, Präteritum, Perfekt, Plusquamperfekt, Futur I/II.',
      'Passiv: Das Betroffene steht im Vordergrund; gebildet mit „werden“ + Partizip II.',
    ],
    definitions: [
      { term: 'Subjekt', definition: 'Satzglied, das angibt, wer oder was handelt.' },
      { term: 'Prädikat', definition: 'Verb des Satzes, das die Handlung ausdrückt.' },
      { term: 'Passiv', definition: 'Perspektive auf das Betroffene; das Handeln wird nicht zwingend genannt.' },
    ],
    examples: [
      { title: 'Satzglieder bestimmen', steps: ['Satz: „Der Schüler liest das Buch.“', 'Subjekt: Der Schüler', 'Prädikat: liest', 'Akkusativobjekt: das Buch'] },
      { title: 'Aktiv → Passiv', steps: ['Aktiv: „Die Lehrerin erklärt die Regel.“', 'Passiv: „Die Regel wird von der Lehrerin erklärt.“'] },
    ],
    mnemonic: '„Wer? Was tut? Wen oder was?“ – Subjekt, Prädikat, Objekt.',
    misconceptions: [
      'Das Subjekt steht nicht immer am Satzanfang.',
      'Das Perfekt wird mit haben oder sein gebildet – nicht immer mit haben.',
    ],
    quickQuestions: [
      { q: 'Wie fragt man nach dem Subjekt?', a: 'Wer oder was?', options: ['Wer oder was?', 'Wen oder was?', 'Wem?', 'Wessen?'], type: 'multiple-choice' },
      { q: 'Bilde das Präteritum von „gehen“ (er).', a: 'er ging.', type: 'short-answer' },
      { q: 'Wie lautet das Passiv von „Der Handwerker repariert das Dach.“?', a: 'Das Dach wird (von dem Handwerker) repariert.', type: 'short-answer' },
      { q: 'Welche Zeitform: „Ich habe gelernt“?', a: 'Perfekt.', options: ['Perfekt', 'Präteritum', 'Präsens', 'Futur I'], type: 'multiple-choice' },
      { q: 'Was ist das Prädikat in „Die Kinder spielen im Garten“?', a: 'spielen.', type: 'short-answer' },
      { q: 'Welches Satzglied antwortet auf „wem“?', a: 'Das Dativobjekt.', type: 'short-answer' },
    ],
  },
  {
    id: 'kommasetzung',
    subject: 'Deutsch',
    title: 'Kommasetzung',
    aliases: ['komma', 'nebensatz', 'aufzählung', 'apposition'],
    gradeLevels: [6, 7, 8, 9, 10],
    summary: 'Kommas strukturieren Sätze. Sie trennen Nebensätze, Aufzählungen, Einschübe und Anreden.',
    keyPoints: [
      'Nebensätze werden durch Komma abgetrennt.',
      'Aufzählungen erhalten Kommas, aber kein Komma vor „und“ in einer einfachen Aufzählung.',
      'Einschübe und Appositionen stehen zwischen Kommas.',
      'Anreden und Ausrufe werden abgetrennt.',
    ],
    definitions: [
      { term: 'Nebensatz', definition: 'Teilsatz mit finitem Verb an letzter Position, der einen Hauptsatz ergänzt.' },
      { term: 'Apposition', definition: 'Beisatz, der ein Nomen näher bestimmt, z. B. „mein Bruder, ein Lehrer“.' },
    ],
    examples: [
      { title: 'Nebensatz', steps: ['„Ich bleibe zu Hause, weil es regnet.“', 'Der weil-Satz ist ein Nebensatz und wird mit Komma abgetrennt.'] },
      { title: 'Aufzählung', steps: ['„Ich kaufe Äpfel, Birnen und Trauben.“', 'Kommas zwischen den Gliedern, kein Komma vor „und“.'] },
    ],
    mnemonic: '„Nebensatz? Komma!“ – auch wenn der Nebensatz vorne steht.',
    misconceptions: [
      'Vor „und“ steht nicht automatisch kein Komma: Bei vollständigen Hauptsätzen kann eines nötig sein.',
      'Ein Komma ersetzt keinen Punkt; Hauptsätze können getrennt werden.',
    ],
    quickQuestions: [
      { q: 'Setze das Komma: „Ich freue mich weil du kommst.“', a: '„Ich freue mich, weil du kommst.“', type: 'short-answer' },
      { q: 'Wird ein Nebensatz immer mit Komma abgetrennt?', a: 'Ja, Nebensätze werden mit Komma abgetrennt.', options: ['Ja', 'Nein', 'Nur am Satzanfang', 'Nur nach „dass“'], type: 'multiple-choice' },
      { q: 'Setze die Kommas: „Mein Bruder ein Lehrer hilft mir.“', a: '„Mein Bruder, ein Lehrer, hilft mir.“ – die Apposition steht zwischen Kommas.', type: 'short-answer' },
      { q: 'Wo steht das Komma bei „Ich kaufe Brot Milch und Käse“?', a: '„Ich kaufe Brot, Milch und Käse.“ – Komma zwischen den Aufzählungsgliedern.', type: 'short-answer' },
    ],
  },
  {
    id: 'textanalyse',
    subject: 'Deutsch',
    title: 'Textanalyse und Interpretation',
    aliases: ['analyse', 'interpretation', 'erzähler', 'gedicht', 'argumentation', 'erörterung'],
    gradeLevels: [7, 8, 9, 10, 11],
    summary: 'Textanalyse untersucht Inhalt, Sprache und Struktur eines Textes und verknüpft Beobachtungen mit einer Deutung. Erörterungen argumentieren These, Begründung, Beispiel und Gegenargument.',
    keyPoints: [
      'Einleitung: Titel, Autor, Textsorte, Thema, Deutungshypothese.',
      'Hauptteil: Inhaltsangabe, sprachliche Mittel mit Beleg und Wirkung, Struktur.',
      'Schluss: Zusammenfassung und begründete Stellungnahme.',
      'Argumentationsstruktur: Behauptung – Begründung – Beispiel – Folgerung.',
      'Zitate werden belegt und in den eigenen Satz eingebunden.',
    ],
    definitions: [
      { term: 'Deutungshypothese', definition: 'Annahme über die zentrale Aussage eines Textes, die im Verlauf geprüft wird.' },
      { term: 'Sprachliche Mittel', definition: 'Stilistische Gestaltungsmittel wie Metapher, Anapher oder Ironie.' },
      { term: 'Erörterung', definition: 'Argumentierende Textform, die eine Frage systematisch abwägt.' },
    ],
    examples: [
      { title: 'Sprachliches Mittel analysieren', steps: ['Beobachtung: „Der Himmel weint.“', 'Mittel: Personifikation', 'Wirkung: Trauer wird bildhaft dargestellt', 'Beleg mit Zeilenangabe'] },
    ],
    mnemonic: '„Behauptung – Begründung – Beispiel – Schluss“ (BBBS) für starke Argumente.',
    misconceptions: [
      'Eine Inhaltsangabe enthält keine eigene Meinung.',
      'Sprachliche Mittel werden nicht nur benannt, sondern in ihrer Wirkung erklärt.',
    ],
    quickQuestions: [
      { q: 'Was gehört in die Einleitung einer Textanalyse?', a: 'Titel, Autor, Textsorte, Thema und eine Deutungshypothese.', type: 'short-answer' },
      { q: 'Wie ist ein Argument aufgebaut?', a: 'Behauptung, Begründung, Beispiel und Folgerung.', type: 'short-answer' },
      { q: 'Was ist eine Metapher?', a: 'Ein sprachliches Bild, bei dem ein Wort in übertragenem Sinn verwendet wird.', options: ['Ein bildlicher Ausdruck', 'Eine Wiederholung am Satzanfang', 'Eine Übertreibung', 'Ein Gegensatz'], type: 'multiple-choice' },
      { q: 'Darf eine Inhaltsangabe die eigene Meinung enthalten?', a: 'Nein, sie bleibt sachlich und beschränkt sich auf den Inhalt.', type: 'short-answer' },
      { q: 'Was bewirkt eine Anapher?', a: 'Die Wiederholung am Satzanfang betont und rhythmisiert den Text.', type: 'short-answer' },
      { q: 'Was ist eine Antithese?', a: 'Ein bewusster Gegensatz, z. B. „arm und reich“.', type: 'short-answer' },
    ],
  },
];

export const englishTopics: TopicEntry[] = [
  {
    id: 'englisch-tenses',
    subject: 'Englisch',
    title: 'Tenses: Zeitformen',
    aliases: ['present simple', 'past simple', 'present perfect', 'future', 'progressive', 'zeitformen'],
    gradeLevels: [5, 6, 7, 8, 9, 10],
    summary: 'English tenses show when something happens and whether it is ongoing, finished or connected to the present.',
    keyPoints: [
      'Present simple: habits and facts (he plays).',
      'Present progressive: actions happening now (he is playing).',
      'Past simple: finished actions with a time reference (he played).',
      'Present perfect: past action with relevance now (he has played).',
      'Signal words help: yesterday → past simple, since/for → present perfect.',
    ],
    definitions: [
      { term: 'Present perfect', definition: 'have/has + past participle; connects past and present.' },
      { term: 'Progressive', definition: 'be + verb-ing; describes an ongoing action.' },
      { term: 'Signal word', definition: 'A word that indicates which tense is appropriate.' },
    ],
    examples: [
      { title: 'Present perfect vs past simple', steps: ['I have lost my key. (result now: I cannot enter)', 'I lost my key yesterday. (finished time)', 'Since 2020 / for three years → present perfect'] },
    ],
    mnemonic: '„Yesterday goes with past simple; just/already/yet go with present perfect.“',
    misconceptions: [
      'Do not use present perfect with a finished time expression like yesterday.',
      'Third person singular adds -s in present simple.',
    ],
    quickQuestions: [
      { q: 'Complete: She ___ (go) to school every day.', a: 'goes – present simple, third person singular.', type: 'short-answer' },
      { q: 'Which tense: „I have just finished my homework.“?', a: 'Present perfect.', options: ['Present perfect', 'Past simple', 'Present progressive', 'Future'], type: 'multiple-choice' },
      { q: 'Complete: They ___ (play) football at the moment.', a: 'are playing – present progressive.', type: 'short-answer' },
      { q: 'Complete: We ___ (visit) London last year.', a: 'visited – past simple with a finished time.', type: 'short-answer' },
      { q: 'What is the past participle of „write“?', a: 'written.', type: 'short-answer' },
      { q: 'Which signal word fits present perfect?', a: 'since.', options: ['since', 'yesterday', 'last week', 'in 2010'], type: 'multiple-choice' },
    ],
    taskFactories: [
      (rng) => {
        const items = [
          { sentence: 'He ___ (watch) TV every evening.', answer: 'watches', reason: 'present simple, third person singular' },
          { sentence: 'They ___ (not / finish) the project yet.', answer: 'have not finished', reason: 'present perfect with „yet“' },
          { sentence: 'When I arrived, she ___ (read) a book.', answer: 'was reading', reason: 'past progressive for an action in progress' },
          { sentence: 'If it rains tomorrow, we ___ (stay) at home.', answer: 'will stay', reason: 'conditional I: if + present, will + infinitive' },
        ];
        const item = rng.pick(items);
        return makeTask({
          type: 'short-answer',
          points: 2,
          prompt: `Fill in the correct form: ${item.sentence}`,
          solution: `${item.answer} – ${item.reason}.`,
          rubric: ['Correct verb form (1 P.)', 'Correct tense meaning (1 P.)'],
          lines: 2,
        });
      },
    ],
  },
  {
    id: 'englisch-grammar',
    subject: 'Englisch',
    title: 'Grammar: Conditionals and Passive',
    aliases: ['conditional', 'if clauses', 'passive', 'reported speech', 'grammar'],
    gradeLevels: [7, 8, 9, 10, 11],
    summary: 'Conditionals express conditions and their results; the passive shifts focus from the doer to the action or object.',
    keyPoints: [
      'Conditional I: if + present simple, will + infinitive (real possibility).',
      'Conditional II: if + past simple, would + infinitive (unreal present).',
      'Conditional III: if + past perfect, would have + past participle (unreal past).',
      'Passive: be + past participle; the doer can be added with „by“.',
    ],
    definitions: [
      { term: 'Conditional', definition: 'If-sentence linking a condition to a result.' },
      { term: 'Passive voice', definition: 'Form that focuses on the action or object rather than the doer.' },
    ],
    formulas: [
      { term: 'Conditional I', formula: 'If + present simple, will + infinitive' },
      { term: 'Conditional II', formula: 'If + past simple, would + infinitive' },
      { term: 'Conditional III', formula: 'If + past perfect, would have + past participle' },
    ],
    examples: [
      { title: 'Active → passive', steps: ['Active: The teacher explains the rule.', 'Passive: The rule is explained (by the teacher).', 'Tense stays the same: present simple → is + past participle.'] },
    ],
    mnemonic: '„If-sentences: first real, second imagined, third regretted.“',
    misconceptions: [
      'Do not use „will“ in the if-clause of Conditional I.',
      'The passive needs the correct form of „be“ for the tense.',
    ],
    quickQuestions: [
      { q: 'Complete: If I ___ (have) more time, I would learn Spanish.', a: 'had – Conditional II.', type: 'short-answer' },
      { q: 'Turn into passive: „The chef cooks the meal.“', a: 'The meal is cooked by the chef.', type: 'short-answer' },
      { q: 'Which conditional: „If it had rained, we would have stayed home.“?', a: 'Conditional III.', options: ['Conditional III', 'Conditional I', 'Conditional II', 'None'], type: 'multiple-choice' },
      { q: 'Complete: If you heat ice, it ___ (melt).', a: 'melts – zero conditional / general truth.', type: 'short-answer' },
      { q: 'What is the passive of „They built the house in 1990“?', a: 'The house was built in 1990.', type: 'short-answer' },
      { q: 'Complete: She would call you if she ___ (know) your number.', a: 'knew – Conditional II.', type: 'short-answer' },
    ],
  },
  {
    id: 'englisch-vocabulary',
    subject: 'Englisch',
    title: 'Vocabulary: School and Environment',
    aliases: ['vocabulary', 'vokabeln', 'words', 'environment', 'school'],
    gradeLevels: [5, 6, 7, 8, 9, 10],
    summary: 'Topic vocabulary for school life, environment and everyday communication, including useful collocations and linking words.',
    keyPoints: [
      'Learn words in phrases, not in isolation (make a decision, take part in).',
      'Linking words structure texts: however, therefore, moreover, although.',
      'False friends: „actually“ means „eigentlich“, not „aktuell“.',
      'Environment collocations: renewable energy, carbon footprint, climate change.',
    ],
    definitions: [
      { term: 'Collocation', definition: 'A natural word combination, e.g. „make progress“.' },
      { term: 'False friend', definition: 'A word that looks similar to a German word but has a different meaning.' },
    ],
    examples: [
      { title: 'Useful linking words', steps: ['Addition: moreover, furthermore', 'Contrast: however, although', 'Cause: because, since', 'Result: therefore, as a result'] },
    ],
    mnemonic: '„Learn chunks, not single words.“',
    misconceptions: [
      '„gift“ in German means poison in English, not present.',
      '„become“ means werden, not bekommen (get/receive).',
    ],
    quickQuestions: [
      { q: 'What does „environment“ mean?', a: 'Umwelt.', options: ['Umwelt', 'Umgebungslärm', 'Erziehung', 'Energie'], type: 'multiple-choice' },
      { q: 'Translate: „erneuerbare Energie“.', a: 'renewable energy.', type: 'short-answer' },
      { q: 'What is a „carbon footprint“?', a: 'The amount of carbon dioxide produced by a person or activity.', type: 'short-answer' },
      { q: 'Which linking word shows contrast?', a: 'however.', options: ['however', 'moreover', 'therefore', 'because'], type: 'multiple-choice' },
      { q: 'Translate: „an einer AG teilnehmen“.', a: 'take part in a club / after-school activity.', type: 'short-answer' },
      { q: 'What does „actually“ mean?', a: 'eigentlich / tatsächlich – not „aktuell“.', type: 'short-answer' },
    ],
  },
];
