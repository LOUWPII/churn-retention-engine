# Standard library
from contextlib import asynccontextmanager
import os
from dotenv import load_dotenv
from typing import Annotated


# Third-party APIs
from fastapi import Depends, FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
import mlflow
import pandas as pd

# Internal modules
from src.schemas import CustomerData

load_dotenv()

# Carga inicial del modelo y el threshold de decisión desde MLflow al iniciar la aplicación FastAPI
@asynccontextmanager
async def lifespan(app: FastAPI):
    # Obtener el run_id del modelo desde las variables de entorno
    run_id = os.environ["MODEL_RUN_ID"]
    
    # Cargar el modelo y el threshold desde MLflow
    run = mlflow.get_run(run_id)
    model_uri = f"runs:/{run_id}/model"

    # Añadir el modelo y el threshold al estado de la aplicación
    app.state.model = mlflow.sklearn.load_model(model_uri)
    app.state.threshold = float(run.data.params["threshold"])

    # Pausa la ejecución del lifespan hasta que la aplicación FastAPI se cierre
    yield


app = FastAPI(
    title="Churn retention engine",
    description="This is a churn retention engine that predicts customer churn and transforms probabilities into usable insights for retention strategies.",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


# Inyección de dependencias para obtener el modelo y el threshold
def get_model(request: Request):
    return request.app.state.model


def get_threshold(request: Request) -> float:
    return request.app.state.threshold


ModelDep = Annotated[object, Depends(get_model)]
ThresholdDep = Annotated[float, Depends(get_threshold)]


# --- Funciones auxiliares ---
def aux_suggested_decision(probability: float, threshold: float) -> str:
    """
    Suggests a decision based on the churn probability and threshold.

    Args:
        probability (float): The predicted churn probability.
        threshold (float): The decision threshold.

    Returns:
        str: Suggested decision ("Churn" or "No Churn").
    """
    return "Churn" if probability >= threshold else "No Churn"


# --- Endpoints ---
@app.get("/health")
def health_check() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/predict")
def predict_churn(
    customer: CustomerData,
    model: ModelDep,
    threshold: ThresholdDep,
) -> dict:
    """
    Endpoint to predict customer churn based on input data.

    Args:
        customer (CustomerData): Input data containing customer features.
        model (ModelDep): Injected Scikit-Learn model from app state.
        threshold (ThresholdDep): Injected decision threshold from app state.

    Returns:
        dict: Prediction results including churn probability and retention insights.
    """
    features = pd.DataFrame([customer.model_dump()])
    prob = float(model.predict_proba(features)[0][1])

    response = {
        "churn_probability": prob,
        "threshold": threshold,
        "prediction": aux_suggested_decision(prob, threshold),
    }
    return response
