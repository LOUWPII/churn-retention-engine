"use client";

import { useState, type FormEvent } from "react";

type FormValues = {
  gender: string;
  SeniorCitizen: string;
  Partner: string;
  Dependents: string;
  tenure: string;
  PhoneService: string;
  MultipleLines: string;
  InternetService: string;
  OnlineSecurity: string;
  OnlineBackup: string;
  DeviceProtection: string;
  TechSupport: string;
  StreamingTV: string;
  StreamingMovies: string;
  Contract: string;
  PaperlessBilling: string;
  PaymentMethod: string;
  MonthlyCharges: string;
  TotalCharges: string;
};

type Field = {
  key: keyof FormValues;
  label: string;
  options?: string[];
  min?: number;
  step?: number;
};

type PredictionResponse = {
  churn_probability: number;
  threshold: number;
  prediction: "Churn" | "No Churn";
};

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

const EXAMPLE_CUSTOMER: FormValues = {
  gender: "Male",
  SeniorCitizen: "0",
  Partner: "No",
  Dependents: "No",
  tenure: "46",
  PhoneService: "Yes",
  MultipleLines: "Yes",
  InternetService: "Fiber optic",
  OnlineSecurity: "Yes",
  OnlineBackup: "No",
  DeviceProtection: "No",
  TechSupport: "No",
  StreamingTV: "Yes",
  StreamingMovies: "No",
  Contract: "Month-to-month",
  PaperlessBilling: "Yes",
  PaymentMethod: "Credit card (automatic)",
  MonthlyCharges: "89.15",
  TotalCharges: "4245.55",
};

const FIELD_GROUPS: { title: string; fields: Field[] }[] = [
  {
    title: "Perfil del cliente",
    fields: [
      { key: "gender", label: "Género", options: ["Female", "Male"] },
      {
        key: "SeniorCitizen",
        label: "Cliente senior",
        options: ["0", "1"],
      },
      { key: "Partner", label: "¿Tiene pareja?", options: ["Yes", "No"] },
      {
        key: "Dependents",
        label: "¿Tiene dependientes?",
        options: ["Yes", "No"],
      },
      { key: "tenure", label: "Antigüedad (meses)", min: 1, step: 1 },
    ],
  },
  {
    title: "Servicios contratados",
    fields: [
      {
        key: "PhoneService",
        label: "Servicio telefónico",
        options: ["Yes", "No"],
      },
      {
        key: "MultipleLines",
        label: "Líneas múltiples",
        options: ["No", "Yes", "No phone service"],
      },
      {
        key: "InternetService",
        label: "Servicio de internet",
        options: ["DSL", "Fiber optic", "No"],
      },
      {
        key: "OnlineSecurity",
        label: "Seguridad en línea",
        options: ["No", "Yes", "No internet service"],
      },
      {
        key: "OnlineBackup",
        label: "Respaldo en línea",
        options: ["No", "Yes", "No internet service"],
      },
      {
        key: "DeviceProtection",
        label: "Protección de dispositivo",
        options: ["No", "Yes", "No internet service"],
      },
      {
        key: "TechSupport",
        label: "Soporte técnico",
        options: ["No", "Yes", "No internet service"],
      },
      {
        key: "StreamingTV",
        label: "Streaming de TV",
        options: ["No", "Yes", "No internet service"],
      },
      {
        key: "StreamingMovies",
        label: "Streaming de películas",
        options: ["No", "Yes", "No internet service"],
      },
    ],
  },
  {
    title: "Contrato y facturación",
    fields: [
      {
        key: "Contract",
        label: "Tipo de contrato",
        options: ["Month-to-month", "One year", "Two year"],
      },
      {
        key: "PaperlessBilling",
        label: "Facturación sin papel",
        options: ["Yes", "No"],
      },
      {
        key: "PaymentMethod",
        label: "Método de pago",
        options: [
          "Electronic check",
          "Mailed check",
          "Bank transfer (automatic)",
          "Credit card (automatic)",
        ],
      },
      {
        key: "MonthlyCharges",
        label: "Cargo mensual",
        min: 0,
        step: 0.01,
      },
      {
        key: "TotalCharges",
        label: "Cargos acumulados",
        min: 0,
        step: 0.01,
      },
    ],
  },
];

export default function PredictionForm() {
  const [form, setForm] = useState<FormValues>(EXAMPLE_CUSTOMER);
  const [result, setResult] = useState<PredictionResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function updateField(key: keyof FormValues, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setError(null);
    setResult(null);

    const payload = {
      ...form,
      SeniorCitizen: Number(form.SeniorCitizen),
      tenure: Number(form.tenure),
      MonthlyCharges: Number(form.MonthlyCharges),
      TotalCharges: Number(form.TotalCharges),
    };

    try {
      const response = await fetch(`${API_BASE_URL}/predict`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const responseBody = await response.json();

      if (!response.ok) {
        const detail = Array.isArray(responseBody.detail)
          ? responseBody.detail.map((item: { msg: string }) => item.msg).join(" ")
          : responseBody.detail;
        throw new Error(detail || "FastAPI no pudo procesar la solicitud.");
      }

      setResult(responseBody as PredictionResponse);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "No se pudo completar la solicitud.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function restoreExample() {
    setForm(EXAMPLE_CUSTOMER);
    setResult(null);
    setError(null);
  }

  const percentage = result
    ? new Intl.NumberFormat("es", {
        style: "percent",
        maximumFractionDigits: 1,
      }).format(result.churn_probability)
    : null;
  const thresholdPercentage = result
    ? new Intl.NumberFormat("es", {
        style: "percent",
        maximumFractionDigits: 0,
      }).format(result.threshold)
    : null;

  return (
    <div className="prediction-layout">
      <form className="prediction-form" onSubmit={handleSubmit}>
        <div className="form-topline">
          <div>
            <p className="micro-label">ENTRADA DEL MODELO</p>
            <h3>Datos del cliente</h3>
          </div>
          <button
            className="text-button"
            onClick={restoreExample}
            type="button"
          >
            Restaurar ejemplo
          </button>
        </div>

        {FIELD_GROUPS.map((group) => (
          <fieldset className="field-group" key={group.title}>
            <legend>{group.title}</legend>
            <div className="fields-grid">
              {group.fields.map((field) => (
                <label className="field" htmlFor={field.key} key={field.key}>
                  <span>{field.label}</span>
                  {field.options ? (
                    <select
                      id={field.key}
                      name={field.key}
                      onChange={(event) =>
                        updateField(field.key, event.target.value)
                      }
                      required
                      value={form[field.key]}
                    >
                      {field.options.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      id={field.key}
                      max={field.key === "tenure" ? 72 : undefined}
                      min={field.min}
                      name={field.key}
                      onChange={(event) =>
                        updateField(field.key, event.target.value)
                      }
                      required
                      step={field.step}
                      type="number"
                      value={form[field.key]}
                    />
                  )}
                </label>
              ))}
            </div>
          </fieldset>
        ))}

        <div className="form-actions">
          <p>Los datos se envían a FastAPI para una predicción individual.</p>
          <button className="button button-primary" disabled={isSubmitting}>
            {isSubmitting ? "Calculando…" : "Calcular riesgo"}
            <span aria-hidden="true">↗</span>
          </button>
        </div>
      </form>

      <aside className="result-panel" aria-live="polite">
        <div className="result-panel-heading">
          <span className="result-icon" aria-hidden="true">
            ↗
          </span>
          <div>
            <p className="micro-label">SALIDA DEL MODELO</p>
            <h3>Resultado</h3>
          </div>
        </div>

        {result && percentage && thresholdPercentage ? (
          <div className="prediction-result">
            <span
              className={`prediction-pill ${
                result.prediction === "Churn" ? "prediction-pill--risk" : ""
              }`}
            >
              {result.prediction}
            </span>
            <p className="result-caption">Probabilidad estimada de churn</p>
            <p className="probability-value">{percentage}</p>
            <div
              aria-label={`Probabilidad ${percentage}; threshold ${thresholdPercentage}`}
              className="risk-meter"
              role="img"
            >
              <span
                className="risk-meter-fill"
                style={{
                  width: `${Math.min(result.churn_probability * 100, 100)}%`,
                }}
              />
              <span
                className="risk-meter-threshold"
                style={{ left: `${Math.min(result.threshold * 100, 100)}%` }}
              />
            </div>
            <div className="meter-labels">
              <span>0%</span>
              <span>Threshold: {thresholdPercentage}</span>
              <span>100%</span>
            </div>
            <p className="result-note">
              La clasificación compara esta probabilidad con el threshold de la
              corrida. Es una estimación de riesgo, no una recomendación de
              intervención.
            </p>
          </div>
        ) : error ? (
          <div className="result-message result-message--error" role="alert">
            <strong>No se pudo obtener la predicción</strong>
            <p>{error}</p>
            <small>
              Comprueba que FastAPI esté ejecutándose y que la URL configurada
              sea correcta.
            </small>
          </div>
        ) : (
          <div className="result-message">
            <span className="empty-chart" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
              <i />
            </span>
            <strong>La salida aparecerá aquí</strong>
            <p>Completa el formulario y envíalo al endpoint `/predict`.</p>
          </div>
        )}

        <div className="endpoint-note">
          <span className="method-chip">POST</span>
          <code>/predict</code>
          <span>FastAPI</span>
        </div>
      </aside>
    </div>
  );
}
