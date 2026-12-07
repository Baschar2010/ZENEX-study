import { useMemo, useState, type ReactNode } from 'react';
import { BookOpenCheck, CheckCircle2, ChevronDown, FileText, GraduationCap, Info, ListChecks } from 'lucide-react';
import type { GeneratedDocument, GeneratedTask } from '../lib/types';
import { Badge, Button, Card, InlineNote } from './ui';
import { Markdown } from './Markdown';
import { formatDate } from '../lib/utils';

const KIND_LABEL: Record<GeneratedDocument['kind'], string> = {
  exam: 'Klassenarbeit',
  worksheet: 'Arbeitsblatt',
  studysheet: 'Lernzettel',
};

function TaskCard({ task, index }: { task: GeneratedTask; index: number }) {
  return (
    <article className="task-card">
      <div className="task-head">
        <span className="task-number">Aufgabe {index + 1}</span>
        <span className="task-points">{task.points} {task.points === 1 ? 'Punkt' : 'Punkte'}</span>
      </div>
      <div className="task-prompt"><Markdown text={task.prompt} /></div>
      {task.material ? (
        <div className="task-material">
          <span className="material-label">Material</span>
          <Markdown text={task.material} />
        </div>
      ) : null}
      {task.options?.length ? (
        <ul className="task-options">
          {task.options.map((option, optionIndex) => (
            <li key={optionIndex}><span className="option-letter">{String.fromCharCode(65 + optionIndex)}</span> {option}</li>
          ))}
        </ul>
      ) : null}
      {task.answerSpace === 'lines' ? (
        <div className="answer-lines" aria-label="Antwortzeilen">
          {Array.from({ length: Math.min(task.lines ?? 3, 8) }).map((_, lineIndex) => <span key={lineIndex} />)}
        </div>
      ) : null}
      {task.answerSpace === 'box' ? <div className="answer-box">Antwortfeld</div> : null}
      {task.table ? (
        <div className="table-scroll">
          <table className="data-table">
            <thead><tr>{task.table.headers.map((header, cellIndex) => <th key={cellIndex}>{header}</th>)}</tr></thead>
            <tbody>
              {(task.table.rows.length ? task.table.rows : [Array.from({ length: task.table.headers.length }, () => '')]).map((row, rowIndex) => (
                <tr key={rowIndex}>{row.map((cell, cellIndex) => <td key={cellIndex}>{cell || ' '}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </article>
  );
}

function SolutionList({ tasks }: { tasks: GeneratedTask[] }) {
  return (
    <div className="solution-list">
      {tasks.map((task) => (
        <div key={task.id} className="solution-item">
          <div className="solution-head">
            <strong>{task.id}</strong>
            <span className="muted">{task.points} P.</span>
          </div>
          <p className="solution-text">{task.solution}</p>
          {task.rubric.length ? (
            <ul className="solution-rubric">
              {task.rubric.map((entry, index) => <li key={index}>{entry}</li>)}
            </ul>
          ) : null}
        </div>
      ))}
    </div>
  );
}

export function GeneratedDocView({ doc, actions }: { doc: GeneratedDocument; actions?: ReactNode }) {
  const [showSolutions, setShowSolutions] = useState(false);
  const [showSelfCheck, setShowSelfCheck] = useState(false);

  const tasks = useMemo(() => {
    if (doc.exam) return doc.exam.sections.flatMap((section) => section.tasks);
    if (doc.worksheet) return doc.worksheet.sections.flatMap((section) => section.tasks);
    return [];
  }, [doc]);

  const title = doc.exam?.title ?? doc.worksheet?.title ?? doc.studysheet?.title ?? doc.title;

  return (
    <div className="doc-view">
      <div className="doc-hero">
        <div>
          <div className="doc-badges">
            <Badge tone="primary">{KIND_LABEL[doc.kind]}</Badge>
            <Badge tone={doc.source === 'ai' ? 'info' : 'neutral'}>{doc.source === 'ai' ? 'KI-generiert' : 'Offline-Vorlage'}</Badge>
            <Badge tone="neutral">{doc.difficulty}</Badge>
          </div>
          <h2 className="doc-title">{title}</h2>
          <p className="doc-meta">{doc.subject} · {doc.gradeLevel}{doc.schoolType ? ` · ${doc.schoolType}` : ''} · {formatDate(doc.createdAt)}</p>
        </div>
        {actions ? <div className="doc-actions">{actions}</div> : null}
      </div>

      {doc.source === 'offline' ? (
        <InlineNote tone="info" title="Vorlagenbasiert erstellt">
          Dieses Material wurde ohne KI aus der lokalen Wissensbasis zusammengestellt. Aufgaben, Zahlen und Lösungen vor dem Einsatz fachlich prüfen.
        </InlineNote>
      ) : (
        <InlineNote tone="warning" title="KI-generiert – bitte prüfen">
          KI kann Fehler machen. Prüfe Aufgaben und Musterlösungen, bevor du sie im Unterricht oder in einer Prüfung verwendest.
        </InlineNote>
      )}

      {doc.exam ? (
        <>
          <div className="doc-facts">
            <div><span>Dauer</span><strong>{doc.exam.durationMinutes} Min.</strong></div>
            <div><span>Gesamtpunkte</span><strong>{doc.exam.totalPoints}</strong></div>
            <div><span>Aufgaben</span><strong>{tasks.length}</strong></div>
            <div><span>Abschnitte</span><strong>{doc.exam.sections.length}</strong></div>
          </div>
          <Card className="doc-instructions">
            <div className="doc-instructions-head"><Info size={17} /> Hinweise zur Bearbeitung</div>
            <Markdown text={doc.exam.instructions} />
            {doc.exam.notes ? <p className="doc-note">{doc.exam.notes}</p> : null}
          </Card>
          <div className="grading-scale">
            <span className="grading-title">Bewertungsraster</span>
            <div className="grading-grid">
              {doc.exam.gradingScale.map((entry) => (
                <div key={entry.grade} className="grading-cell">
                  <strong>{entry.grade}</strong>
                  <span>ab {entry.minPercent} %</span>
                </div>
              ))}
            </div>
          </div>
          {doc.exam.sections.map((section, sectionIndex) => (
            <section key={sectionIndex} className="doc-section">
              <div className="doc-section-head">
                <span className="section-index">{sectionIndex + 1}</span>
                <div>
                  <h3>{section.title}</h3>
                  {section.description ? <p className="muted">{section.description}</p> : null}
                </div>
              </div>
              {section.tasks.map((task, taskIndex) => {
                const globalIndex = tasks.findIndex((item) => item.id === task.id);
                return <TaskCard key={task.id} task={task} index={globalIndex >= 0 ? globalIndex : taskIndex} />;
              })}
            </section>
          ))}
        </>
      ) : null}

      {doc.worksheet ? (
        <>
          {doc.worksheet.intro ? <p className="doc-intro">{doc.worksheet.intro}</p> : null}
          {doc.worksheet.sections.map((section, sectionIndex) => (
            <section key={sectionIndex} className="doc-section">
              <div className="doc-section-head">
                <span className="section-index">{sectionIndex + 1}</span>
                <div>
                  <h3>{section.title}</h3>
                  {section.description ? <p className="muted">{section.description}</p> : null}
                </div>
              </div>
              {section.tasks.map((task, taskIndex) => (
                <TaskCard key={task.id} task={task} index={taskIndex} />
              ))}
            </section>
          ))}
        </>
      ) : null}

      {doc.studysheet ? (
        <>
          {doc.studysheet.overview ? <p className="doc-intro">{doc.studysheet.overview}</p> : null}
          {doc.studysheet.sections.map((section, sectionIndex) => (
            <Card key={sectionIndex} className="study-card">
              <div className="study-head">
                <span className="section-index">{sectionIndex + 1}</span>
                <h3>{section.heading}</h3>
              </div>
              {section.content ? <Markdown text={section.content} /> : null}
              {section.bullets.length ? (
                <ul className="study-bullets">
                  {section.bullets.map((bullet, bulletIndex) => <li key={bulletIndex}>{bullet}</li>)}
                </ul>
              ) : null}
              {section.formulas?.length ? (
                <div className="formula-list">
                  {section.formulas.map((formula, formulaIndex) => (
                    <div key={formulaIndex} className="formula-row">
                      <span>{formula.term}</span>
                      <code>{formula.formula}</code>
                      {formula.note ? <small>{formula.note}</small> : null}
                    </div>
                  ))}
                </div>
              ) : null}
              {section.examples?.length ? (
                <div className="example-block">
                  {section.examples.map((example, exampleIndex) => (
                    <div key={exampleIndex} className="example-item">
                      <strong><GraduationCap size={15} /> {example.title}</strong>
                      <ol>{example.steps.map((step, stepIndex) => <li key={stepIndex}>{step}</li>)}</ol>
                    </div>
                  ))}
                </div>
              ) : null}
              {section.mnemonic ? <div className="mnemonic"><BookOpenCheck size={15} /> {section.mnemonic}</div> : null}
            </Card>
          ))}
          {doc.studysheet.keyTerms.length ? (
            <Card className="study-card">
              <h3 className="study-subtitle"><ListChecks size={17} /> Begriffe und Definitionen</h3>
              <dl className="term-list">
                {doc.studysheet.keyTerms.map((term, index) => (
                  <div key={index} className="term-item"><dt>{term.term}</dt><dd>{term.definition}</dd></div>
                ))}
              </dl>
            </Card>
          ) : null}
          {doc.studysheet.selfCheck.length ? (
            <Card className="study-card">
              <div className="card-header">
                <h3 className="study-subtitle"><CheckCircle2 size={17} /> Selbstkontrolle</h3>
                <Button size="sm" variant="soft" icon={<ChevronDown size={15} />} onClick={() => setShowSelfCheck((value) => !value)}>
                  {showSelfCheck ? 'Antworten verbergen' : 'Antworten zeigen'}
                </Button>
              </div>
              <ol className="self-check">
                {doc.studysheet.selfCheck.map((item, index) => (
                  <li key={index}>
                    <strong>{item.question}</strong>
                    {showSelfCheck ? <p>{item.answer}</p> : null}
                  </li>
                ))}
              </ol>
            </Card>
          ) : null}
        </>
      ) : null}

      {tasks.length ? (
        <Card className="solution-card">
          <div className="card-header">
            <div>
              <h3 className="card-title"><FileText size={17} /> Lösungen und Erwartungshorizont</h3>
              <p className="card-subtitle">Separat vom Aufgabenteil – zum Ausdrucken und Abgleichen.</p>
            </div>
            <Button size="sm" variant={showSolutions ? 'ghost' : 'soft'} onClick={() => setShowSolutions((value) => !value)}>
              {showSolutions ? 'Lösungen ausblenden' : 'Lösungen anzeigen'}
            </Button>
          </div>
          {showSolutions ? <SolutionList tasks={tasks} /> : null}
        </Card>
      ) : null}
    </div>
  );
}
