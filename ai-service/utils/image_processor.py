"""
Image preprocessing utilities
"""
from PIL import Image
import cv2
import numpy as np
from io import BytesIO
import logging

logger = logging.getLogger(__name__)


def validate_image(file_bytes: bytes, max_size_mb: int = 10) -> bool:
    """
    Validate image file
    
    Args:
        file_bytes: Image file bytes
        max_size_mb: Maximum file size in MB
        
    Returns:
        True if valid
        
    Raises:
        ValueError: If image is invalid
    """
    # Check file size
    size_mb = len(file_bytes) / (1024 * 1024)
    if size_mb > max_size_mb:
        raise ValueError(f"File size ({size_mb:.2f}MB) exceeds maximum ({max_size_mb}MB)")
    
    # Try to open as image
    try:
        img = Image.open(BytesIO(file_bytes))
        img.verify()
        return True
    except Exception as e:
        raise ValueError(f"Invalid image file: {str(e)}")


def preprocess_image(image_bytes: bytes) -> bytes:
    """
    Preprocess image for better OCR results
    
    Args:
        image_bytes: Original image bytes
        
    Returns:
        Preprocessed image bytes
    """
    try:
        # Convert to PIL Image
        img = Image.open(BytesIO(image_bytes))
        
        # Convert to RGB if necessary
        if img.mode != 'RGB':
            img = img.convert('RGB')
        
        # Convert to numpy array for OpenCV processing
        img_array = np.array(img)
        
        # Convert to grayscale
        gray = cv2.cvtColor(img_array, cv2.COLOR_RGB2GRAY)
        
        # Apply adaptive thresholding
        thresh = cv2.adaptiveThreshold(
            gray, 255,
            cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
            cv2.THRESH_BINARY,
            11, 2
        )
        
        # Denoise
        denoised = cv2.fastNlMeansDenoising(thresh)
        
        # Convert back to PIL Image
        processed_img = Image.fromarray(denoised)
        
        # Save to bytes
        output = BytesIO()
        processed_img.save(output, format='PNG')
        return output.getvalue()
        
    except Exception as e:
        logger.warning(f"Image preprocessing failed: {e}. Using original image.")
        return image_bytes


def resize_image(image_bytes: bytes, max_dimension: int = 2048) -> bytes:
    """
    Resize image if it's too large
    
    Args:
        image_bytes: Original image bytes
        max_dimension: Maximum width or height
        
    Returns:
        Resized image bytes
    """
    img = Image.open(BytesIO(image_bytes))
    
    # Check if resizing is needed
    if max(img.size) <= max_dimension:
        return image_bytes
    
    # Calculate new size maintaining aspect ratio
    ratio = max_dimension / max(img.size)
    new_size = tuple(int(dim * ratio) for dim in img.size)
    
    # Resize
    img = img.resize(new_size, Image.Resampling.LANCZOS)
    
    # Save to bytes
    output = BytesIO()
    img.save(output, format=img.format or 'PNG')
    return output.getvalue()


def extract_image_quality_metrics(image_bytes: bytes) -> dict:
    """
    Extract quality metrics from image
    
    Args:
        image_bytes: Image bytes
        
    Returns:
        Dictionary with quality metrics
    """
    img = Image.open(BytesIO(image_bytes))
    img_array = np.array(img)
    
    # Convert to grayscale for analysis
    if len(img_array.shape) == 3:
        gray = cv2.cvtColor(img_array, cv2.COLOR_RGB2GRAY)
    else:
        gray = img_array
    
    # Calculate sharpness (Laplacian variance)
    laplacian_var = cv2.Laplacian(gray, cv2.CV_64F).var()
    
    # Calculate brightness
    brightness = np.mean(gray)
    
    # Calculate contrast
    contrast = np.std(gray)
    
    return {
        "width": img.width,
        "height": img.height,
        "sharpness": float(laplacian_var),
        "brightness": float(brightness),
        "contrast": float(contrast),
        "is_blurry": laplacian_var < 100,  # Threshold for blur detection
        "is_too_dark": brightness < 50,
        "is_too_bright": brightness > 200
    }
