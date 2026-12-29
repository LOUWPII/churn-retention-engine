from typing import Literal
from pydantic import BaseModel, Field, ConfigDict

class CustomerData(BaseModel):
    """Esquema de datos de entrada para predicción de churn."""

    #Rechaza campos adicionales a los definidos
    model_config = ConfigDict(extra="forbid")

    #Feature 1
    gender: Literal["Female", "Male"] = Field(..., description="Género del cliente")
    #Feature 2
    SeniorCitizen: Literal[0, 1] = Field(..., description="Indica si el cliente es senior (1) o no (0)")
    #Feature 3
    Partner: Literal["Yes", "No"] = Field(..., description="Indica si el cliente tiene pareja")
    #Feature 4
    Dependents: Literal["Yes", "No"] = Field(..., description="Indica si el cliente tiene dependientes")
    #Feature 5
    tenure: int = Field(..., ge=1, description="Número de meses que el cliente ha estado con la compañía")
    #Feature 6
    PhoneService: Literal["Yes", "No"] = Field(..., description="Indica si el cliente tiene servicio de teléfono")
    #Feature 7
    MultipleLines: Literal["Yes", "No", "No phone service"] = Field(..., description="Indica si el cliente tiene múltiples líneas de teléfono")
    #Feature 8
    InternetService: Literal["DSL", "Fiber optic", "No"] = Field(..., description="Tipo de servicio de internet del cliente")
    #Feature 9
    OnlineSecurity: Literal["Yes", "No", "No internet service"] = Field(..., description="Indica si el cliente tiene seguridad en línea")
    #Feature 10
    OnlineBackup: Literal["Yes", "No", "No internet service"] = Field(..., description="Indica si el cliente tiene respaldo en línea")
    #Feature 11
    DeviceProtection: Literal["Yes", "No", "No internet service"] = Field(..., description="Indica si el cliente tiene protección de dispositivo")
    #Feature 12
    TechSupport: Literal["Yes", "No", "No internet service"] = Field(..., description="Indica si el cliente tiene soporte técnico")
    #Feature 13
    StreamingTV: Literal["Yes", "No", "No internet service"] = Field(..., description="Indica si el cliente tiene servicio de streaming de TV")
    #Feature 14
    StreamingMovies: Literal["Yes", "No", "No internet service"] = Field(..., description="Indica si el cliente tiene servicio de streaming de películas")
    #Feature 15
    Contract: Literal["Month-to-month", "One year", "Two year"] = Field(..., description="Tipo de contrato del cliente")
    #Feature 16
    PaperlessBilling: Literal["Yes", "No"] = Field(..., description="Indica si el cliente tiene facturación sin papel")
    #Feature 17
    PaymentMethod: Literal["Electronic check", "Mailed check", "Bank transfer (automatic)", "Credit card (automatic)"] = Field(..., description="Método de pago del cliente")
    #Feature 18
    MonthlyCharges: float = Field(..., ge=0, description="Cargos mensuales del cliente")
    #Feature 19
    TotalCharges: float = Field(..., ge=0, description="Total de cargos del cliente")