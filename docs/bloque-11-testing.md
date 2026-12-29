# Bloque 11 — Pruebas automatizadas

**Proyecto:** Churn & Retention Decision Engine  
**Herramientas:** `pytest`, `FastAPI TestClient` y `httpx`  
**Ubicación:** `tests/`

---

## 1. Objetivo

Las pruebas verifican comportamientos concretos del proyecto: reglas de decisión, validación de entradas, transformaciones de datos y respuestas de la API. También hay una prueba de integración opcional que carga el artefacto real desde MLflow.

Las pruebas no demuestran que el modelo vaya a retener clientes ni que sus métricas sean suficientes para un negocio real. Los costos y la efectividad de retención siguen siendo supuestos del proyecto.

---

## 2. Pruebas por archivo

### `tests/test_decision.py`

Comprueba la regla `probability >= threshold`:

- Por debajo del threshold, devuelve `"No Churn"`.
- En el threshold o por encima, devuelve `"Churn"`.

### `tests/test_schemas.py`

Comprueba el contrato Pydantic `CustomerData`:

- Acepta un cliente válido sin requerir `customerID`.
- Rechaza un campo obligatorio ausente.
- Rechaza categorías fuera de los dominios permitidos.
- Rechaza valores numéricos fuera de dominio o de los límites definidos.
- Rechaza `customerID` como campo adicional, debido a `extra="forbid"`.

### `tests/test_features.py`

Comprueba las funciones de `src/features.py` con DataFrames pequeños:

- `clean_data` elimina `customerID`, convierte `TotalCharges` a número y codifica `Churn` como `1/0`.
- Descarta filas con `TotalCharges` vacío.
- `split_data` no comparte filas entre train, validation y test.
- La división es reproducible con los mismos datos y la misma semilla.

### `tests/test_api.py`

Usa `FastAPI TestClient` y un `FakeModel`:

- `GET /health` devuelve HTTP `200` y `{"status": "ok"}`.
- `POST /predict` responde con probabilidad y clasificación para una entrada válida.
- Una categoría inválida recibe HTTP `422`.
- El preflight de CORS permite el origen local `http://localhost:3000`.

El modelo simulado permite probar el contrato del endpoint sin iniciar MLflow. Estas pruebas **no** verifican la carga del modelo real.

### `tests/test_mlflow_integration.py`

Prueba opcional de integración con el artefacto real:

- Comprueba que el run existe y terminó con estado `FINISHED`.
- Comprueba que el threshold esté entre `0` y `1`.
- Carga el modelo desde `runs:/<run_id>/model`.
- Verifica que `predict_proba` produzca dos probabilidades finitas, válidas y cuya suma sea aproximadamente `1`.

La prueba se omite si no están configuradas `MODEL_RUN_ID` y `MLFLOW_TRACKING_URI`. Por eso no depende de que cada entorno —por ejemplo, GitHub Actions— tenga acceso al MLflow local.

---

## 3. Ejecución

Para ejecutar las pruebas unitarias, de datos y API:

```powershell
uv run python -m pytest -q
```

Para incluir la prueba con el artefacto real, configura las dos variables en la sesión actual de PowerShell y ejecuta la suite:

```powershell
$env:MLFLOW_TRACKING_URI = "sqlite:///C:/ruta/al/proyecto/churn-retention-engine/mlflow.db"
$env:MODEL_RUN_ID = "<id-del-run>"
uv run python -m pytest -q
```

También se pueden definir esas variables en un `.env` local. El archivo `.env`, la base de MLflow y sus artefactos están excluidos de Git; por tanto, un clon limpio no contiene automáticamente el run ni el modelo local.

---

## 4. Resultado registrado

Con `MLFLOW_TRACKING_URI` apuntando a la base SQLite local y `MODEL_RUN_ID` configurado con la corrida calibrada `a28f6df2704f4137993c0dc6a634e4b6`, la ejecución completa terminó con:

```text
34 passed
```

Sin esas variables, la prueba de integración se omite; las otras 33 pruebas pueden ejecutarse de manera independiente del artefacto local.

FastAPI/Starlette emitió un aviso de deprecación relacionado con `httpx` en `TestClient`. No impidió la ejecución ni el resultado exitoso.

---

## 5. Alcance pendiente

- `.github/workflows/tests.yml` configura GitHub Actions para ejecutar las pruebas en cada `push` y pull request, usando Python 3.11, `uv.lock` y `pytest`.
- La primera ejecución remota queda pendiente hasta que el workflow se suba al repositorio y GitHub lo ejecute.
- La prueba de integración carga el modelo directamente desde MLflow; no prueba el arranque de FastAPI junto con ese artefacto real.
- No hay todavía una prueba de humo contra una aplicación desplegada.
- No se ha definido un umbral de aceptación de métricas para bloquear automáticamente un modelo.

La prueba de integración se omite en GitHub Actions mientras el workflow no tenga acceso a `MODEL_RUN_ID`, `MLFLOW_TRACKING_URI` y al artefacto de MLflow. El acceso a ese artefacto debe resolverse por separado en un entorno de integración o despliegue.
