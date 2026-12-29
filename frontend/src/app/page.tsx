import Image from "next/image";
import Link from "next/link";

import ApiStatus from "./components/api-status";
import PredictionForm from "./components/prediction-form";

const projectSteps = [
  {
    number: "01",
    title: "Datos",
    slug: "datos",
    description:
      "Se limpian cargos inválidos y se separan conjuntos de entrenamiento, validación y prueba.",
    detail: "pandas · split estratificado",
  },
  {
    number: "02",
    title: "Modelo",
    slug: "modelo",
    description:
      "Un pipeline transforma variables numéricas y categóricas antes de estimar el riesgo.",
    detail: "scikit-learn · calibración",
  },
  {
    number: "03",
    title: "Decisión",
    slug: "decision",
    description:
      "El threshold se selecciona con probabilidades OOF y supuestos de costos documentados.",
    detail: "OOF · threshold económico",
  },
  {
    number: "04",
    title: "Servicio",
    slug: "servicio",
    description:
      "FastAPI valida la solicitud, carga el artefacto de MLflow y devuelve riesgo y clasificación.",
    detail: "FastAPI · MLflow",
  },
];

const insights = [
  {
    title: "Distribución de riesgo",
    description:
      "Compara las probabilidades del modelo entre clientes que abandonaron y clientes que permanecieron. La línea señala el threshold.",
    image: "/insights/distribucion.png",
    alt: "Distribución de probabilidades predichas para clientes con churn y sin churn.",
  },
  {
    title: "Calibración",
    description:
      "Compara probabilidad predicha y frecuencia real por grupos. La diagonal representa calibración perfecta.",
    image: "/insights/calibracion.png",
    alt: "Curva de calibración del modelo comparada con la línea de calibración perfecta.",
  },
  {
    title: "Churn observado por decil",
    description:
      "Los deciles se ordenan de mayor a menor riesgo. Las barras muestran tasas observadas; no son ingresos retenidos.",
    image: "/insights/tasa-por-decil.png",
    alt: "Tasa real de churn observada en cada decil de riesgo.",
  },
];

export default function Home() {
  return (
    <>
      <header className="site-header">
        <a aria-label="Inicio de Churn Engine" className="brand" href="#inicio">
          <span aria-hidden="true" className="brand-mark">
            <span />
            <span />
            <span />
          </span>
          <span className="brand-name">
            churn<span>/</span>engine
          </span>
        </a>

        <nav aria-label="Navegación principal" className="main-nav">
          <a href="#inicio">Overview</a>
          <a href="#prediccion">Predict</a>
          <a href="#insights">Model insights</a>
          <a href="#metodo">How it works</a>
        </nav>

        <a className="header-link" href="#prediccion">
          Abrir demo <span aria-hidden="true">↗</span>
        </a>
      </header>

      <main>
        <section className="hero section-wrap" id="inicio">
          <div className="hero-copy">
            <div className="eyebrow">
              <span className="eyebrow-line" />
              PORTFOLIO PROJECT <span className="eyebrow-divider">/</span>{" "}
              MACHINE LEARNING
            </div>
            <h1>
              Entender el riesgo.
              <br />
              <span>Priorizar con contexto.</span>
            </h1>
            <p className="hero-description">
              Un motor de decisión que estima la probabilidad de churn y ayuda
              a explorar dónde se concentra el riesgo. La predicción informa;
              la decisión de retención sigue siendo humana.
            </p>
            <div className="hero-actions">
              <a className="button button-primary" href="#prediccion">
                Probar una predicción <span aria-hidden="true">↓</span>
              </a>
              <a className="button button-quiet" href="#metodo">
                Explorar el proyecto <span aria-hidden="true">↗</span>
              </a>
            </div>
            <div className="hero-footnote">
              <span className="tiny-check" aria-hidden="true">
                ✓
              </span>
              Evaluación con datos de prueba · Supuestos de negocio explícitos
            </div>
          </div>

          <aside className="system-card" aria-label="Estado del sistema">
            <div className="system-card-top">
              <span className="micro-label">SYSTEM OVERVIEW</span>
              <ApiStatus />
            </div>
            <div className="system-card-symbol" aria-hidden="true">
              <span className="symbol-ring symbol-ring-one" />
              <span className="symbol-ring symbol-ring-two" />
              <span className="symbol-core" />
            </div>
            <div className="system-card-title">
              <div>
                <span className="micro-label">DECISION SUPPORT</span>
                <h2>Churn risk model</h2>
              </div>
              <span className="version-badge">v1.0</span>
            </div>
            <div className="system-meta">
              <div>
                <span>Output</span>
                <strong>Probabilidad + clase</strong>
              </div>
              <div>
                <span>Tracking</span>
                <strong>MLflow run</strong>
              </div>
              <div>
                <span>Serving</span>
                <strong>FastAPI endpoint</strong>
              </div>
            </div>
            <div className="system-card-bottom">
              <span className="pulse-dot" />
              <span>Modelo y threshold se cargan desde la misma corrida</span>
            </div>
          </aside>
        </section>

        <section aria-label="Resumen del proyecto" className="summary-strip">
          <div>
            <span className="summary-value">01</span>
            <span className="summary-label">objetivo de negocio</span>
          </div>
          <div>
            <span className="summary-value">19</span>
            <span className="summary-label">variables de entrada</span>
          </div>
          <div>
            <span className="summary-value">OOF</span>
            <span className="summary-label">threshold selection</span>
          </div>
          <div>
            <span className="summary-value">API</span>
            <span className="summary-label">inferencia HTTP</span>
          </div>
        </section>

        <section className="content-section section-wrap" id="prediccion">
          <div className="section-heading">
            <div>
              <p className="eyebrow">
                <span className="eyebrow-line" />
                INTERACTIVE DEMO
              </p>
              <h2>Evalúa un perfil de cliente</h2>
              <p className="section-description">
                Completa los campos y envía el registro a FastAPI. El resultado
                aplica el threshold asociado al modelo servido.
              </p>
            </div>
            <span className="section-index">01 / 04</span>
          </div>
          <PredictionForm />
        </section>

        <section className="content-section section-wrap" id="insights">
          <div className="section-heading">
            <div>
              <p className="eyebrow">
                <span className="eyebrow-line" />
                MODEL INSIGHTS
              </p>
              <h2>Leer el comportamiento del modelo</h2>
              <p className="section-description">
                Estos gráficos corresponden al run calibrado de referencia
                registrado en MLflow. Describen evaluación; no prueban el efecto
                de una acción de retención.
              </p>
            </div>
            <span className="section-index">02 / 04</span>
          </div>

          <div className="charts-grid">
            {insights.map((insight, index) => (
              <figure className="chart-card" key={insight.title}>
                <div className="chart-card-top">
                  <span className="chart-number">
                    FIG 0{index + 1}
                  </span>
                  <span className="chart-menu" aria-hidden="true">
                    •••
                  </span>
                </div>
                <div className="chart-image">
                  <Image
                    alt={insight.alt}
                    height={600}
                    src={insight.image}
                    width={960}
                  />
                </div>
                <figcaption className="chart-caption">
                  <h3>{insight.title}</h3>
                  <p>{insight.description}</p>
                </figcaption>
              </figure>
            ))}
          </div>
          <p className="chart-footnote">
            Las visualizaciones son artefactos generados para un run concreto.
            Si cambia el run servido, hay que regenerarlas y verificar que
            coincidan.
          </p>
        </section>

        <section className="content-section section-wrap" id="metodo">
          <div className="section-heading">
            <div>
              <p className="eyebrow">
                <span className="eyebrow-line" />
                PROJECT WALKTHROUGH
              </p>
              <h2>De datos a inferencia</h2>
              <p className="section-description">
                Una ruta reproducible: las transformaciones y el modelo se
                registran, y la API usa el artefacto y threshold de una misma
                corrida.
              </p>
            </div>
            <span className="section-index">03 / 04</span>
          </div>

          <div className="flow-grid">
            {projectSteps.map((step, index) => (
              <Link
                className="flow-card flow-card-link"
                href={`/how-it-works/${step.slug}`}
                key={step.number}
              >
                <div className="flow-card-top">
                  <span>{step.number}</span>
                  {index < projectSteps.length - 1 ? (
                    <span aria-hidden="true" className="flow-arrow">
                      →
                    </span>
                  ) : null}
                </div>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
                <div className="flow-card-bottom">
                  <code>{step.detail}</code>
                  <span className="flow-card-explore">
                    Explorar código <span aria-hidden="true">↗</span>
                  </span>
                </div>
              </Link>
            ))}
          </div>

          <div className="principle-card">
            <div className="principle-mark" aria-hidden="true">
              i
            </div>
            <div>
              <p className="micro-label">INTERPRETACIÓN RESPONSABLE</p>
              <h3>Riesgo estimado no equivale a efecto de retención.</h3>
              <p>
                Los costos usados para elegir el threshold son escenarios
                ilustrativos. No contamos con evidencia de que una llamada o un
                descuento evite el churn de una persona concreta.
              </p>
            </div>
          </div>
        </section>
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
        <a href="#inicio">Volver arriba ↑</a>
      </footer>
    </>
  );
}
