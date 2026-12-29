import pytest
from fastapi.testclient import TestClient

from src.api import app, get_model, get_threshold


class FakeModel:
    """Modelo pequeño para probar la API sin cargar un artefacto de MLflow."""

    def predict_proba(self, features):
        assert len(features) == 1
        assert "Churn" not in features.columns
        return [[0.88, 0.12]]


VALID_CUSTOMER = {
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


@pytest.fixture
def client():
    app.dependency_overrides[get_model] = lambda: FakeModel()
    app.dependency_overrides[get_threshold] = lambda: 0.09

    test_client = TestClient(app)
    yield test_client

    app.dependency_overrides.clear()
    test_client.close()


def test_health_endpoint_returns_ok(client):
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_predict_endpoint_returns_probability_and_classification(client):
    response = client.post("/predict", json=VALID_CUSTOMER)

    assert response.status_code == 200
    assert response.json()["churn_probability"] == 0.12
    assert response.json()["threshold"] == 0.09
    assert response.json()["prediction"] == "Churn"
    assert "retention_strategy" not in response.json()


def test_predict_endpoint_rejects_invalid_input(client):
    customer_data = VALID_CUSTOMER.copy()
    customer_data["gender"] = "Other"

    response = client.post("/predict", json=customer_data)

    assert response.status_code == 422


def test_cors_allows_local_nextjs_origin(client):
    response = client.options(
        "/predict",
        headers={
            "Origin": "http://localhost:3000",
            "Access-Control-Request-Method": "POST",
        },
    )

    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == "http://localhost:3000"
