# Bloque 1 — Entorno y dependencias reproducibles

**Fecha:** 16 de diciembre de 2026  
**Proyecto:** Churn & Retention Decision Engine  
**Ruta del proyecto:** `churn-retention-engine/`  
**Autor de la documentación:** Mentor de AI/ML Engineering  

---

## Objetivo del bloque

Inicializar el proyecto Python con una versión de Python fijada, instalar la primera dependencia (`pandas`) y verificar que el entorno funciona. Nada de código de ML todavía: solo sentar la base reproducible antes de tocar datos ni modelos.

---

## Comandos ejecutados en PowerShell

```powershell
# Ir a la carpeta del espacio de trabajo
cd C:\Users\PIPE\Desktop\ML_LLM_PLAN\MLAI

# Crear la carpeta del proyecto
New-Item -ItemType Directory -Path .\churn-retention-engine

# Entrar en ella
Set-Location .\churn-retention-engine

# Inicializar proyecto con Python 3.11
uv init --python 3.11

# Añadir solo pandas (la primera librería que necesitamos)
uv add pandas

# Verificar que pandas se importa correctamente en el entorno del proyecto
uv run python -c "import pandas; print(pandas.__version__)"
```

### Salida registrada

```
Initialized project `churn-retention-engine`
Using CPython 3.11.9 interpreter at: C:\Users\PIPE\AppData\Local\Programs\Python\Python311\python.exe
Creating virtual environment at: .venv
Resolved 6 packages in 377ms
Prepared 4 packages in 4.86s
Installed 4 packages in 665ms
 + numpy==2.4.6
 + pandas==3.1.2
 + python-dateutil==4.0.0
 + tzdata==2026.6
3.1.2
```

---

## ¿Qué es `uv`?

Es un gestor de proyectos, entornos y paquetes Python moderno y rápido. En la práctica, reemplaza en este proyecto a `pip`, `venv`, `requirements.txt` y `pip freeze`.

En ML Engineering no basta con que el código funcione en tu computadora. Tiene que ser posible reconstruir el mismo entorno en otra máquina, en un servidor o dentro de Docker, con las mismas versiones de librerías. `uv` lo permite al mantener dos archivos clave:

- **`pyproject.toml`**: declara qué necesita el proyecto (dependencias, versión de Python).
- **`uv.lock`**: fija las versiones exactas instaladas, incluyendo las dependencias transitivas (por ejemplo, `numpy` que necesita `pandas`).

---

## Qué creó `uv init` y `uv add`

| Archivo/Carpeta | ¿Qué es? | ¿Para qué sirve en este proyecto? |
|---|---|---|
| `pyproject.toml` | Configuración del proyecto | Declara que usamos Python 3.11 y que dependemos de `pandas`. Se edita cada vez que añadimos una librería nueva. |
| `uv.lock` | Archivo de bloqueo generado por `uv` | Fija versiones exactas. No se edita a mano. Garantiza que tú y cualquier otra persona instalen lo mismo. |
| `.venv` | Entorno virtual | Carpeta oculta donde viven los paquetes instalados. Nunca se sube a Git. |
| `.gitignore` | Archivo de ignorados de Git | Evita subir `.venv`, archivos temporales y otros que no pertenecen al código. |
| `main.py` | Script de ejemplo de `uv init` | Puede borrarse o reusarse después; por ahora no tiene función en el proyecto de churn. |

---

## ¿Por qué usamos `uv` y no `pip` directamente?

1. **Reproducibilidad:** `uv add` actualiza `pyproject.toml` y genera `uv.lock` automáticamente. Con `pip install` manual es fácil olvidar versiones o perder el rastro.
2. **Entornos aislados:** Crea `.venv` automáticamente y `uv run` ejecuta comandos dentro de ese entorno sin activarlo manualmente.
3. **Rápido y determinista:** Resuelve dependencias rápidamente e instala versiones consistentes.

En producción, si no fijas versiones, una actualización silenciosa de `pandas` puede cambiar el comportamiento de tu modelo sin que lo notes. El `uv.lock` evita ese riesgo.

---

## ¿Y `uvicorn`?

**Aún no lo instalamos.** `uvicorn` es el servidor que ejecuta aplicaciones FastAPI. Lo instalaremos cuando lleguemos al bloque de la API (`src/api.py`). Ahora solo necesitamos `pandas` para leer y explorar el dataset.

---

## Concepto clave para tu aprendizaje

**Dependencias reproducibles.** En ML Engineering, el código es solo una parte del sistema. El entorno (versión de Python y librerías) es parte del producto. Si cambias la versión de una librería sin registrarlo, puedes obtener resultados diferentes sin saber por qué. Siempre registra qué instalaste y fija las versiones.

---

## Próximo paso (cuando me autorices)

Descargar el dataset de Telco Churn y crear `src/explore.py` para inspeccionar dimensiones, porcentaje de churn, nulos y tipos de datos, especialmente la columna `TotalCharges`.