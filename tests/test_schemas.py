import pytest
from pydantic import ValidationError

from src.schemas import CustomerData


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


def test_accepts_valid_customer_without_customer_id():
    customer = CustomerData(**VALID_CUSTOMER)

    assert customer.model_dump() == VALID_CUSTOMER


def test_rejects_missing_required_field():
    customer_data = VALID_CUSTOMER.copy()
    customer_data.pop("tenure")

    with pytest.raises(ValidationError):
        CustomerData(**customer_data)


@pytest.mark.parametrize(
    ("field_name", "invalid_value"),
    [
        ("gender", "Other"),
        ("Partner", "Maybe"),
        ("Dependents", "Maybe"),
        ("PhoneService", "Maybe"),
        ("MultipleLines", "Several"),
        ("InternetService", "Satellite"),
        ("OnlineSecurity", "Unknown"),
        ("OnlineBackup", "Unknown"),
        ("DeviceProtection", "Unknown"),
        ("TechSupport", "Unknown"),
        ("StreamingTV", "Unknown"),
        ("StreamingMovies", "Unknown"),
        ("Contract", "Monthly"),
        ("PaperlessBilling", "Maybe"),
        ("PaymentMethod", "Cash"),
    ],
)
def test_rejects_categorical_value_outside_domain(field_name, invalid_value):
    customer_data = VALID_CUSTOMER.copy()
    customer_data[field_name] = invalid_value

    with pytest.raises(ValidationError):
        CustomerData(**customer_data)


@pytest.mark.parametrize(
    ("field_name", "invalid_value"),
    [
        ("SeniorCitizen", 2),
        ("tenure", 0),
        ("MonthlyCharges", -1),
        ("TotalCharges", -1),
    ],
)
def test_rejects_numeric_value_outside_domain_or_bounds(field_name, invalid_value):
    customer_data = VALID_CUSTOMER.copy()
    customer_data[field_name] = invalid_value

    with pytest.raises(ValidationError):
        CustomerData(**customer_data)


def test_rejects_customer_id_as_unexpected_field():
    customer_data = VALID_CUSTOMER.copy()
    customer_data["customerID"] = "7590-VHVEG"

    with pytest.raises(ValidationError):
        CustomerData(**customer_data)
