import Link from "next/link";

import { STAGES, type Stage } from "../stages";

const SOURCE_BASE =
  "https://github.com/LOUWPII/churn-retention-engine/blob/main/";

function CodePanel({
  code,
  file,
  startLine = 1,
  title,
}: {
  code: string;
  file: string;
  startLine?: number;
  title: string;
}) {
  const lines = code.split("\n");
  const sourceUrl = `${SOURCE_BASE}${file}${startLine > 1 ? `#L${startLine}` : ""}`;

  return (
    <figure className="doc-code-card">
      <figcaption className="doc-code-heading">
        <div className="doc-code-file">
          <span className="code-file-icon" aria-hidden="true">
            {"</>"}
          </span>
          <div>
            <strong>{title}</strong>
            <span>{file}</span>
          </div>
        </div>
        <a href={sourceUrl} rel="noreferrer" target="_blank">
          Código fuente <span aria-hidden="true">↗</span>
        </a>
      </figcaption>
      <pre className="doc-code">
        <code>
          {lines.map((line, index) => (
            <span className="doc-code-line" key={`${index}-${line}`}>
              <span aria-hidden="true" className="doc-line-number">
                {startLine + index}
              </span>
              <span>{line || " "}</span>
            </span>
          ))}
        </code>
      </pre>
    </figure>
  );
}

function StageNavigation({ current }: { current: Stage }) {
  const currentIndex = STAGES.findIndex((stage) => stage.slug === current.slug);
  const previous = STAGES[currentIndex - 1];
  const next = STAGES[currentIndex + 1];

  return (
    <nav aria-label="Navegar entre etapas" className="stage-pagination">
      {previous ? (
        <Link className="stage-page-link" href={`/how-it-works/${previous.slug}`}>
          <span>← Etapa anterior</span>
          <strong>
            {previous.number} · {previous.shortTitle}
          </strong>
        </Link>
      ) : (
        <Link className="stage-page-link" href="/#metodo">
          <span>← Volver al overview</span>
          <strong>Las cuatro etapas</strong>
        </Link>
      )}
      {next ? (
        <Link
          className="stage-page-link stage-page-link--next"
          href={`/how-it-works/${next.slug}`}
        >
          <span>Siguiente etapa →</span>
          <strong>
            {next.number} · {next.shortTitle}
          </strong>
        </Link>
      ) : (
        <Link
          className="stage-page-link stage-page-link--next"
          href="/#metodo"
        >
          <span>Recorrido completo →</span>
          <strong>Volver al overview</strong>
        </Link>
      )}
    </nav>
  );
}

export default function StageDetail({ stage }: { stage: Stage }) {
  return (
    <>
      <header className="site-header">
        <Link aria-label="Inicio de Churn Engine" className="brand" href="/#inicio">
          <span aria-hidden="true" className="brand-mark">
            <span />
            <span />
            <span />
          </span>
          <span className="brand-name">
            churn<span>/</span>engine
          </span>
        </Link>
        <nav aria-label="Navegación principal" className="main-nav">
          <Link href="/#inicio">Overview</Link>
          <Link href="/#prediccion">Predict</Link>
          <Link href="/#insights">Model insights</Link>
          <Link aria-current="page" href="/#metodo">
            How it works
          </Link>
        </nav>
        <Link className="header-link" href="/#prediccion">
          Abrir demo <span aria-hidden="true">↗</span>
        </Link>
      </header>

      <main className="stage-page">
        <div className="stage-breadcrumb section-wrap">
          <Link href="/#metodo">How it works</Link>
          <span aria-hidden="true">/</span>
          <span>
            {stage.number} · {stage.shortTitle}
          </span>
        </div>

        <section className="stage-hero section-wrap">
          <div className="stage-hero-copy">
            <p className="eyebrow">
              <span className="eyebrow-line" />
              {stage.eyebrow}
              <span className="eyebrow-divider">/</span>
              ETAPA {stage.number}
            </p>
            <h1>{stage.title}</h1>
            <p className="stage-summary">{stage.summary}</p>
          </div>
          <aside className="stage-contract">
            <span className="micro-label">CONTRATO DE LA ETAPA</span>
            <div>
              <span>Entrada</span>
              <strong>{stage.input}</strong>
            </div>
            <div className="stage-contract-arrow" aria-hidden="true">
              ↓
            </div>
            <div>
              <span>Salida</span>
              <strong>{stage.output}</strong>
            </div>
          </aside>
        </section>

        <section aria-label="Flujo de esta etapa" className="stage-chain section-wrap">
          {stage.chain.map((item, index) => (
            <div className="stage-chain-item" key={`${item}-${index}`}>
              <span className="stage-chain-index">{String(index + 1).padStart(2, "0")}</span>
              <span>{item}</span>
              {index < stage.chain.length - 1 ? (
                <span aria-hidden="true" className="stage-chain-arrow">
                  →
                </span>
              ) : null}
            </div>
          ))}
        </section>

        <div className="stage-content section-wrap">
          <aside className="stage-toc">
            <p className="micro-label">EN ESTA ETAPA</p>
            <nav aria-label="Contenido de la etapa">
              {stage.sections.map((section, index) => (
                <a href={`#${section.id}`} key={section.id}>
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  {section.title.replace(/^\d+\.\s*/, "")}
                </a>
              ))}
            </nav>
            <Link className="stage-overview-link" href="/#metodo">
              ← Overview del proyecto
            </Link>
          </aside>

          <div className="stage-sections">
            {stage.sections.map((section, sectionIndex) => (
              <section
                className="stage-section"
                id={section.id}
                key={section.id}
              >
                <div className="stage-section-heading">
                  <span className="stage-section-index">
                    {stage.number}.{String(sectionIndex + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <p className="micro-label">IMPLEMENTACIÓN Y CONTEXTO</p>
                    <h2>{section.title.replace(/^\d+\.\s*/, "")}</h2>
                  </div>
                </div>
                <p className="stage-introduction">{section.introduction}</p>
                {section.points.length > 0 ? (
                  <ul className="stage-points">
                    {section.points.map((point) => (
                      <li key={point}>
                        <span aria-hidden="true">↳</span>
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
                {section.examples?.map((example) => (
                  <article className="code-example" key={example.title}>
                    <CodePanel
                      code={example.code}
                      file={example.file}
                      startLine={example.startLine}
                      title={example.title}
                    />
                    <div className="code-explanation">
                      <div>
                        <p className="micro-label">QUÉ HACE</p>
                        <ul>
                          {example.explanation.map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="integration-note">
                        <p className="micro-label">DÓNDE SE INTEGRA</p>
                        <p>{example.integration}</p>
                      </div>
                    </div>
                  </article>
                ))}
              </section>
            ))}

            <aside className="stage-takeaway">
              <span className="principle-mark" aria-hidden="true">
                i
              </span>
              <div>
                <p className="micro-label">IDEA CLAVE</p>
                <p>{stage.takeaway}</p>
              </div>
            </aside>

            <section className="stage-tests">
              <div>
                <p className="micro-label">SEGUIR EXPLORANDO</p>
                <h2>Archivos relacionados</h2>
                <p>
                  Abre el código fuente y los tests que cubren parte de este
                  flujo. La explicación de arriba describe responsabilidades e
                  integración; los archivos enlazados son la referencia completa.
                </p>
              </div>
              <div className="related-links">
                {Array.from(
                  new Map(
                    stage.sections.flatMap((section) =>
                      (section.examples ?? []).map((example) => [
                        example.file,
                        `${SOURCE_BASE}${example.file}`,
                      ]),
                    ),
                  ),
                ).map(([file, href]) => (
                  <a href={href} key={file} rel="noreferrer" target="_blank">
                    <span className="related-file-icon" aria-hidden="true">
                      {"</>"}
                    </span>
                    {file}
                    <span aria-hidden="true">↗</span>
                  </a>
                ))}
                {stage.relatedTests.map((test) => (
                  <a
                    href={test.href}
                    key={test.label}
                    rel="noreferrer"
                    target="_blank"
                  >
                    <span className="related-test-icon" aria-hidden="true">
                      ✓
                    </span>
                    {test.label}
                    <span aria-hidden="true">↗</span>
                  </a>
                ))}
              </div>
            </section>

            <StageNavigation current={stage} />
          </div>
        </div>
      </main>

      <footer className="site-footer">
        <div className="footer-brand">
          <span className="brand-mark brand-mark-small" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
          <span>Churn &amp; Retention Decision Engine</span>
        </div>
        <p>Demo de portafolio · No es una política de retención validada</p>
        <Link href="/#inicio">Volver arriba ↑</Link>
      </footer>
    </>
  );
}
