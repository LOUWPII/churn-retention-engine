from fastapi import FastAPI
from src.schemas import CustomerData

app = FastAPI(
    title="Churn retention engine",
    description="This is a churn retention engine that predicts customer churn and transforms probabilities into usable insights for retention strategies.",
    version="0.1.0"
)


@app.get("/health") 
def health_check() -> dict[str, str]: 
    return {"status": "ok"}


@app.post("/predict")
def predict_churn(customer: CustomerData) -> dict:
    """
    Endpoint to predict customer churn based on input data.
    
    Args:
        customer (CustomerData): Input data containing customer features.
        
    Returns:
        dict: Prediction results including churn probability and retention insights.
    """

    # Validar y parsear los datos de entrada usando el modelo Pydantic
    
    # Here you would typically load your trained model and make predictions
    # For demonstration purposes, we'll return a mock response
    mock_response = {
        "churn_probability": 0.75,
        "retention_strategy": "Offer a discount to retain the customer."
    }
    return mock_response