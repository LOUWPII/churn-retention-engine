from typing import Literal
from pydantic import BaseModel, Field

class CustomerData(BaseModel):
    """Esquema de datos de entrada para predicción de churn."""

    gender: Literal["Female", "Male"] = Field(..., description="Género del cliente")
    SeniorCitizen: Literal[0, 1] = Field(..., description="Indica si el cliente es senior (1) o no (0)")
    Partner: Literal["Yes", "No"] = Field(..., description="Indica si el cliente tiene pareja")
    Dependents: Literal["Yes", "No"] = Field(..., description="Indica si el cliente tiene dependientes")
    tenure: int = Field(..., ge=1, description="Número de meses que el cliente ha estado con la compañía")
    PhoneService: Literal["Yes", "No"] = Field(..., description="Indica si el cliente tiene servicio de teléfono")
    MultipleLines: Literal["Yes", "No", "No phone service"] = Field(..., description="Indica si el cliente tiene múltiples líneas de teléfono")
    InternetService: Literal["DSL", "Fiber optic", "No"] = Field(..., description="Tipo de servicio de internet del cliente")
    OnlineSecurity: Literal["Yes", "No", "No internet service"] = Field(..., description="Indica si el cliente tiene seguridad en línea")
    OnlineBackup: Literal["Yes", "No", "No internet service"] = Field(..., description="Indica si el cliente tiene respaldo en línea")
    DeviceProtection: Literal["Yes", "No", "No internet service"] = Field(..., description="Indica si el cliente tiene protección de dispositivo")
    TechSupport: Literal["Yes", "No", "No internet service"] = Field(..., description="Indica si el cliente tiene soporte técnico")
    StreamingTV: Literal["Yes", "No", "No internet service"] = Field(..., description="Indica si el cliente tiene servicio de streaming de TV")
    StreamingMovies: Literal["Yes", "No", "No internet service"] = Field(..., description="Indica si el cliente tiene servicio de streaming de películas")
    Contract: Literal["Month-to-month", "One year", "Two year"] = Field(..., description="Tipo de contrato del cliente")
    PaperlessBilling: Literal["Yes", "No"] = Field(..., description="Indica si el cliente tiene facturación sin papel")
    PaymentMethod: Literal["Electronic check", "Mailed check", "Bank transfer (automatic)", "Credit card (automatic)"] = Field(..., description="Método de pago del cliente")
    MonthlyCharges: float = Field(..., ge=0, description="Cargos mensuales del cliente")
    TotalCharges: float = Field(..., ge=0, description="Total de cargos del cliente")