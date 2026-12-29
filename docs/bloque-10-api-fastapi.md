# Bloque 10 — API de inferencia con FastAPI

**Proyecto:** Churn & Retention Decision Engine  
**Archivos principales:** `src/api.py`, `src/schemas.py`  
**Modelo:** pipeline de Regresión Logística registrado en MLflow

---

## 1. Objetivo

Exponer el modelo entrenado mediante una API HTTP. La aplicación recibe los atributos de un cliente, valida la solicitud, obtiene una probabilidad estimada de churn y la compara con el threshold asociado a la corrida del modelo.

La API no entrena el modelo al recibir una petición: lo carga al iniciar la aplicación y lo reutiliza para las predicciones.

---

## 2. Esquema de entrada con Pydantic

`src/schemas.py` define `CustomerData`, el contrato de entrada para `/predict`.

- Incluye las 19 variables predictoras usadas por el pipeline.
- Usa `Literal` para limitar los valores de variables categóricas.
- Define restricciones para variables numéricas, como `tenure >= 1` y cargos no negativos.
- No incluye `customerID`, porque es un identificador y no fue usado como predictor.
- No incluye `Churn`, porque es la variable objetivo que se desea estimar.

FastAPI utiliza este esquema para validar el cuerpo JSON y describirlo en la documentación interactiva.

---

## 3. Carga del modelo al iniciar (`lifespan`)

En `src/api.py`, la función `lifespan` carga el modelo y su threshold una vez durante el inicio de la aplicación:

1. `load_dotenv()` carga las variables locales del archivo `.env`.
2. `MODEL_RUN_ID` indica qué corrida de MLflow utilizar.
3. `mlflow.sklearn.load_model()` carga el pipeline desde `runs:/<run_id>/model`.
4. El threshold se lee de los parámetros de esa misma corrida.
5. Modelo y threshold se guardan en `app.state`.

El archivo `.env` es local y está excluido de Git mediante `.gitignore`. Su estructura es:

```text
MODEL_RUN_ID=<id_de_la_corrida_de_MLflow>
```

Para iniciar la API desde la raíz del proyecto:

```powershell
uv run uvicorn src.api:app --reload
```

Si falta la variable o MLflow no encuentra la corrida, la aplicación no podrá completar el inicio. En despliegue, `MODEL_RUN_ID` debe configurarse como variable de entorno del servicio; no se debe depender de un `.env` local.

---

## 4. Estado de aplicación e inyección de dependencias

El modelo y el threshold se guardan en `app.state`. Las dependencias `get_model` y `get_threshold` los obtienen desde el objeto `Request`, y FastAPI los inyecta en el endpoint.

Esto evita cargar el modelo en cada solicitud y mantiene junto el modelo con el threshold de su corrida.

La instancia es compartida por solicitudes atendidas dentro del mismo proceso de la API. Si se ejecutan varios procesos o workers, cada proceso carga su propia instancia en memoria; no es una única instancia compartida entre todos los procesos o servidores.

---

## 5. Endpoints implementados

### `GET /health`

Comprueba que la aplicación responde:

```json
{"status": "ok"}
```

### `POST /predict`

Recibe un JSON validado como `CustomerData`. La función crea un DataFrame de una fila, preservando los nombres de las características esperados por el pipeline, y llama a `predict_proba`.

La probabilidad de la clase churn se obtiene de la segunda columna (`[:, 1]`). Luego se compara con el threshold:

- Si `probabilidad >= threshold`, la clasificación es `"Churn"`.
- Si `probabilidad < threshold`, la clasificación es `"No Churn"`.

La respuesta actual tiene esta estructura:

```json
{
  "churn_probability": 0.3417,
  "threshold": 0.09,
  "prediction": "Churn"
}
```

La respuesta incluye el threshold de la corrida seleccionada. No recomienda una llamada ni un descuento: el modelo estima riesgo, no la efectividad de una intervención.

Para permitir que el frontend de Next.js haga solicitudes desde el navegador durante desarrollo, se habilitó CORS para `http://localhost:3000` y `http://127.0.0.1:3000`. Estos orígenes son de desarrollo local; un origen de despliegue deberá configurarse cuando se publique la demo.

---

## 6. Prueba manual realizada

Se inició Uvicorn y se probó `POST /predict` con el run calibrado `a28f6df2704f4137993c0dc6a634e4b6`. La API devolvió:

- Probabilidad estimada: aproximadamente `0.3417`.
- Clasificación: `"Churn"`, porque supera el threshold `0.09` de esa corrida.

Al comparar ese registro con su etiqueta real del test split, `Churn = 0`, por lo que este ejemplo fue un falso positivo. Una predicción individual no prueba por sí sola el rendimiento general; se interpreta junto con las métricas agregadas del conjunto de prueba.

---

## 7. Alcance y limitaciones actuales

- La API sirve exactamente el artefacto indicado por `MODEL_RUN_ID`; la corrida calibrada mencionada arriba sí incorpora el calibrador.
- La interpretación de `churn_probability` depende de cuál corrida esté configurada. No debe describirse como calibrada si se configura una corrida sin calibración.
- El threshold y las decisiones de ganancia de negocio dependen de supuestos documentados en el proyecto.
- La respuesta aún no contiene una acción de retención de negocio; definir una recomendación de llamada o descuento requeriría datos y supuestos adicionales.
- Además de la prueba manual, hay pruebas automatizadas para validación y respuestas del endpoint. Ver [Bloque 11 — Pruebas automatizadas](bloque-11-testing.md). Los tests del endpoint usan un modelo simulado; la prueba con el artefacto real de MLflow es separada.

---

## 8. Próximos pasos

1. Configurar los orígenes CORS del despliegue cuando el frontend tenga un dominio público.
2. Preparar Docker y desplegar la aplicación configurando `MODEL_RUN_ID` y el acceso al tracking/artifact store de MLflow.
3. Documentar el modelo y sus limitaciones en una model card.

La interfaz y su recorrido de código se describen en [Bloque 12 — Frontend y recorrido interactivo](bloque-12-frontend-how-it-works.md).
