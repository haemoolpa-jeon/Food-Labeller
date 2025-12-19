"""
Label Analysis API endpoints
"""
from fastapi import APIRouter, UploadFile, File, HTTPException, Query
from typing import Optional
import uuid
import time
import logging

from models.schemas import LabelAnalysisResponse
from services.ocr_service import OCRService
from services.nlp_service import NLPService
from services.compliance_service import ComplianceService
from services.label_generator import LabelGeneratorService
from utils.image_processor import validate_image, preprocess_image

logger = logging.getLogger(__name__)
router = APIRouter()

# Initialize services
ocr_service = OCRService()
nlp_service = NLPService()
compliance_service = ComplianceService()
label_generator = LabelGeneratorService()


@router.post("/analyze-label", response_model=LabelAnalysisResponse)
async def analyze_label(
    image: UploadFile = File(...),
    target_country: str = Query(..., description="Target country code (e.g., US, MX, CN)")
):
    """
    Analyze food label image and check compliance
    
    This endpoint:
    1. Extracts text from the image using OCR
    2. Parses the text to identify ingredients, nutrition facts, etc.
    3. Checks compliance against target country regulations
    4. Generates a draft label if the product is exportable
    
    Args:
        image: Food label image file (JPEG, PNG, PDF)
        target_country: Target country code
        
    Returns:
        Complete analysis including OCR text, parsed data, compliance result
    """
    start_time = time.time()
    analysis_id = str(uuid.uuid4())
    
    try:
        # Read and validate image
        image_bytes = await image.read()
        validate_image(image_bytes)
        
        logger.info(f"Starting label analysis {analysis_id} for country: {target_country}")
        
        # Step 1: OCR - Extract text from image
        logger.info(f"[{analysis_id}] Performing OCR...")
        ocr_result = await ocr_service.extract_text(image_bytes)
        
        if not ocr_result.text or len(ocr_result.text.strip()) < 10:
            raise HTTPException(
                status_code=400,
                detail="Could not extract sufficient text from image. Please ensure the image is clear and readable."
            )
        
        # Step 2: Parse text with NLP
        logger.info(f"[{analysis_id}] Parsing label data...")
        parsed_data = await nlp_service.parse_label_text(
            ocr_result.text,
            target_country
        )
        
        # Step 3: Check compliance
        logger.info(f"[{analysis_id}] Checking compliance...")
        compliance_result = await compliance_service.check_compliance(
            parsed_data,
            target_country
        )
        
        # Step 4: Generate draft label if exportable
        draft_label_url = None
        if compliance_result.status == "exportable":
            logger.info(f"[{analysis_id}] Generating draft label...")
            try:
                draft_label_url = await label_generator.generate_label(
                    parsed_data,
                    target_country
                )
            except Exception as e:
                logger.warning(f"Label generation failed: {e}")
                # Don't fail the whole request if label generation fails
        
        processing_time = int((time.time() - start_time) * 1000)
        
        logger.info(f"[{analysis_id}] Analysis complete in {processing_time}ms")
        
        return LabelAnalysisResponse(
            analysis_id=analysis_id,
            ocr_text=ocr_result.text,
            ocr_confidence=ocr_result.confidence,
            parsed_data=parsed_data,
            compliance=compliance_result,
            draft_label_url=draft_label_url,
            processing_time_ms=processing_time
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Label analysis failed: {e}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Label analysis failed: {str(e)}"
        )


@router.get("/analysis/{analysis_id}")
async def get_analysis(analysis_id: str):
    """
    Retrieve a previous label analysis
    
    Args:
        analysis_id: Analysis ID from previous request
        
    Returns:
        Analysis results
    """
    # TODO: Implement database retrieval
    raise HTTPException(
        status_code=501,
        detail="Analysis retrieval not yet implemented"
    )
