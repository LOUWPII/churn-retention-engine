import os

import mlflow
import numpy as np
import pandas as pd
import pytest
from dotenv import load_dotenv

load_dotenv()


CUSTOMER = {
    "gender": "Male",
    "SeniorCitizen": 0,
    "Partner": "No",
    "Dependents": "No",
    "tenure": 46,
    "PhoneService": "Yes",
    "MultipleLines": "Yes",
    "InternetService": "Fiber optic",
    "OnlineSecurity": "Yes",
    "OnlineBackup": "No",
    "DeviceProtection": "No",
    "TechSupport": "No",
    "StreamingTV": "Yes",
    "StreamingMovies": "No",
    "Contract": "Month-to-month",
    "PaperlessBilling": "Yes",
    "PaymentMethod": "Credit card (automatic)",
    "MonthlyCharges": 89.15,
    "TotalCharges": 4245.55,
}


def test_real_mlflow_model_loads_and_returns_probability():
    run_id = os.getenv("MODEL_RUN_ID")
    tracking_uri = os.getenv("MLFLOW_TRACKING_URI")
    if not run_id or not tracking_uri:
        pytest.skip(
            "Configura MODEL_RUN_ID y MLFLOW_TRACKING_URI para probar el artefacto real."
        )

    original_tracking_uri = mlflow.get_tracking_uri()
    mlflow.set_tracking_uri(tracking_uri)
    try:
        run = mlflow.get_run(run_id)
        assert run.info.status == "FINISHED"

        threshold = float(run.data.params["threshold"])
        assert 0 <= threshold <= 1

        model = mlflow.sklearn.load_model(f"runs:/{run_id}/model")
        probabilities = model.predict_proba(pd.DataFrame([CUSTOMER]))

        assert probabilities.shape == (1, 2)
        assert np.isfinite(probabilities).all()
        assert np.all((probabilities >= 0) & (probabilities <= 1))
        assert probabilities[0].sum() == pytest.approx(1.0)
    finally:
        mlflow.set_tracking_uri(original_tracking_uri)
