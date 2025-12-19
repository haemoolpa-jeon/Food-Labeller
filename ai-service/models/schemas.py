"""
Pydantic models for request/response schemas
"""
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime
from enum import Enum


# ============================================================================
# LABEL ANALYSIS MODELS
# ============================================================================

class ComplianceStatus(str, Enum):
    EXPORTABLE = "exportable"
    NOT_EXPORTABLE = "not_exportable"
    MANUAL_REVIEW = "manual_review"


class IngredientInfo(BaseModel):
    name: str
    percentage: Optional[float] = None
    is_banned: bool = False
    is_restricted: bool = False
    warnings: List[str] = []


class NutritionalFacts(BaseModel):
    serving_size: str
    servings_per_container: float
    calories: float
    total_fat: float
    saturated_fat: float
    trans_fat: float
    cholesterol: float
    sodium: float
    total_carbohydrate: float
    dietary_fiber: float
    sugars: float
    protein: float
    additional_nutrients: Optional[Dict[str, float]] = None


class ParsedLabelData(BaseModel):
    product_name: str
    ingredients: List[str]
    allergens: List[str]
    nutritional_facts: Optional[NutritionalFacts] = None
    manufacturer: Optional[str] = None
    country_of_origin: Optional[str] = None


class ComplianceResult(BaseModel):
    status: ComplianceStatus
    confidence: float = Field(ge=0.0, le=1.0)
    issues: List[str] = []
    ingredients: List[IngredientInfo] = []
    recommendations: List[str] = []
    regulation_references: List[str] = []


class LabelAnalysisResponse(BaseModel):
    analysis_id: str
    ocr_text: str
    ocr_confidence: float
    parsed_data: ParsedLabelData
    compliance: ComplianceResult
    draft_label_url: Optional[str] = None
    processing_time_ms: int
    created_at: datetime = Field(default_factory=datetime.now)


# ============================================================================
# MANUFACTURER IDENTIFICATION MODELS
# ============================================================================

class IdentificationMethod(str, Enum):
    TEXT_PATTERN = "text_pattern"
    LOGO_DETECTION = "logo_detection"
    REVERSE_SEARCH = "reverse_search"
    AI_EXTRACTION = "ai_extraction"
    FAILED = "failed"


class ManufacturerResult(BaseModel):
    manufacturer: Optional[str]
    confidence: float = Field(ge=0.0, le=1.0)
    method: IdentificationMethod
    address: Optional[str] = None
    website: Optional[str] = None
    additional_info: Dict[str, Any] = {}


# ============================================================================
# MARKET ANALYSIS MODELS
# ============================================================================

class TradeStatistics(BaseModel):
    year: int
    import_value_usd: float
    export_value_usd: float
    trade_balance: float
    growth_rate: float
    volume_metric_tons: Optional[float] = None


class MarketSize(BaseModel):
    year: int
    market_size_usd: float
    market_size_local: Optional[float] = None
    local_currency: Optional[str] = None
    growth_rate: float
    forecast_next_year: Optional[float] = None


class CompetitorInfo(BaseModel):
    country: str
    market_share: float
    export_value_usd: float
    key_products: List[str] = []


class TariffInformation(BaseModel):
    hs_code: str
    tariff_rate: float
    preferential_rate: Optional[float] = None
    trade_agreement: Optional[str] = None
    effective_date: Optional[datetime] = None


class MarketAnalysisResponse(BaseModel):
    analysis_id: str
    product_category: str
    target_country: str
    
    market_size: Optional[MarketSize] = None
    trade_statistics: List[TradeStatistics] = []
    top_competitors: List[CompetitorInfo] = []
    tariff_info: Optional[TariffInformation] = None
    
    market_trends: str = ""
    opportunities: List[str] = []
    challenges: List[str] = []
    recommendations: str = ""
    
    data_sources: List[str] = []
    confidence_score: float = Field(ge=0.0, le=1.0)
    generated_at: datetime = Field(default_factory=datetime.now)
    cached: bool = False


# ============================================================================
# ERROR MODELS
# ============================================================================

class ErrorResponse(BaseModel):
    error: Dict[str, Any]


class ErrorDetail(BaseModel):
    code: str
    message: str
    details: Optional[Dict[str, Any]] = None
    timestamp: datetime = Field(default_factory=datetime.now)
