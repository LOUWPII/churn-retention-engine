from src.api import aux_suggested_decision

def test_probability_below_threshold_returns_no_churn():
    result = aux_suggested_decision(0.08, 0.09)
    assert result == "No Churn"

def test_probability_above_threshold_returns_churn():
    result = aux_suggested_decision(0.10, 0.09)
    assert result == "Churn"

def test_probability_equals_threshold_returns_churn():
    result = aux_suggested_decision(0.09, 0.09)
    assert result == "Churn"
