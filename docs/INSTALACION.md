# Instalación y configuración en otro computador

Esta guía te permite clonar y ejecutar el proyecto **Churn & Retention Decision Engine** en cualquier computador.

---

## 1. Requisitos previos

Antes de comenzar, instala lo siguiente:

- **Python 3.11 o superior**: [https://python.org](https://python.org)
- **uv** (gestor de paquetes y entornos de Python): [https://github.com/astral-sh/uv](https://github.com/astral-sh/uv)
- **Node.js 20.9 o superior y npm**: necesarios para el frontend Next.js.

Para instalar `uv` en Windows (PowerShell):

```powershell
irm https://astral.sh/uv/install.ps1 | iex
```

---

## 2. Clonar el repositorio

Abre una terminal y ejecuta:

```powershell
git clone https://github.com/LOUWPII/churn-retention-engine.git
cd churn-retention-engine
```

---

## 3. Instalar dependencias

Dentro de la carpeta del proyecto, crea el entorno virtual e instala todas las librerías necesarias:

```powershell
uv sync
```

Esto leerá los archivos `pyproject.toml` y `uv.lock` y preparará todo automáticamente.

---

## 4. Descargar el dataset (paso obligatorio)

El archivo de datos **no está incluido en el repositorio** (está en `.gitignore` por ser un archivo de datos crudos). Debes descargarlo manualmente:

```powershell
mkdir data
Invoke-WebRequest -Uri "https://raw.githubusercontent.com/IBM/telco-customer-churn-on-icp4d/master/data/Telco-Customer-Churn.csv" -OutFile data\telco_churn.csv
```

O descárgalo manualmente desde tu navegador y guárdalo como:

```
churn-retention-engine/data/telco_churn.csv
```

---

## 5. Entrenar los modelos

Ejecuta el pipeline de entrenamiento:

```powershell
uv run python -m src.train
```

Esto entrenará la Regresión Logística y LightGBM, elegirá el mejor threshold con validación cruzada, evaluará en test y registrará todo en MLflow.

---

## 6. Ver los resultados en MLflow

Para ver las métricas, parámetros y modelos guardados:

```powershell
uv run mlflow ui
```

Luego abre en tu navegador:

```text
http://localhost:5000
```

---

## 7. Generar gráficos diagnósticos (opcional)

Si quieres ver las gráficas de distribución, calibración y lift por decil:

```powershell
uv run python -m src.diagnostics
uv run python -m src.graficos
```

Los archivos se guardarán en la carpeta `reports/`.

---

## 8. Iniciar la demo web

La demo tiene dos procesos: FastAPI sirve predicciones y Next.js presenta la interfaz. Inícialos en dos terminales.

### Terminal 1 — FastAPI

Desde la raíz del proyecto, configura el acceso a la corrida local de MLflow:

```powershell
$env:MLFLOW_TRACKING_URI = "sqlite:///C:/ruta/al/proyecto/churn-retention-engine/mlflow.db"
$env:MODEL_RUN_ID = "<id-del-run>"
uv run uvicorn src.api:app --reload
```

La API queda disponible en `http://localhost:8000`.

### Terminal 2 — Next.js

```powershell
cd frontend
npm ci
$env:NEXT_PUBLIC_API_URL = "http://localhost:8000"
npm run dev
```

Abre `http://localhost:3000`. El navegador llama a FastAPI mediante HTTP. Para desarrollo local, FastAPI permite los orígenes de Next.js en los puertos `localhost:3000` y `127.0.0.1:3000`.

---

## 9. Estructura de carpetas

```
churn-retention-engine/
├── data/                 # Datos crudos (NO están en GitHub, debes descargarlos)
├── docs/                 # Documentación del proyecto
├── frontend/             # Interfaz Next.js
├── reports/              # Gráficos generados
├── src/
│   ├── explore.py        # Exploración inicial
│   ├── features.py       # Limpieza y división de datos
│   ├── train.py          # Entrenamiento, MLflow y evaluación
│   ├── decision.py       # Función de ganancia y threshold
│   ├── diagnostics.py    # Calibración de probabilidades
│   └── graficos.py       # Gráficos diagnósticos
├── pyproject.toml        # Dependencias del proyecto
├── uv.lock               # Versiones exactas de dependencias
└── .gitignore            # Archivos que no se suben a GitHub
```

---

## 10. ¿Qué NO está en el repositorio?

Los siguientes elementos **no se suben a GitHub** y deben crearse/descargarse en cada computador:

| Archivo/Carpeta | ¿Por qué no está? | Qué hacer |
|-----------------|-------------------|-----------|
| `data/`         | Datos crudos (pesados y sensibles) | Descargar manualmente (Paso 4) |
| `.venv/`        | Entorno virtual local | Crear automáticamente con `uv sync` |
| `mlruns/`       | Experimentos locales de MLflow | Se regenera al ejecutar `train.py` |
| `.venv/`        | Entorno de Python local | Crear automáticamente con `uv sync` |

---

## 11. Comandos rápidos (resumen)

```powershell
# Clonar
git clone https://github.com/LOUWPII/churn-retention-engine.git
cd churn-retention-engine

# Instalar dependencias
uv sync

# Descargar dataset
Invoke-WebRequest -Uri "https://raw.githubusercontent.com/IBM/telco-customer-churn-on-icp4d/master/data/Telco-Customer-Churn.csv" -OutFile data\telco_churn.csv

# Entrenar
uv run python -m src.train

# Ver resultados
uv run mlflow ui
```

---

## ¿Tienes problemas?

Si algo falla, verifica:

1. Que tienes Python 3.11+ instalado.
2. Que ejecutaste `uv sync` antes de correr los scripts.
3. Que el archivo `data/telco_churn.csv` existe y no está vacío.
4. Que estás dentro de la carpeta `churn-retention-engine` al ejecutar los comandos.
