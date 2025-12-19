# Getting Started with AI Food Compliance Service

## Quick Start (5 minutes)

### 1. Install Dependencies

```bash
cd ai-service
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

### 2. Set Up Environment

```bash
# Copy template
cp .env.template .env

# Edit .env and add your API keys:
# - OPENAI_API_KEY=sk-your-key
# - GOOGLE_APPLICATION_CREDENTIALS=./credentials.json
```

### 3. Start Redis (Required for caching)

```bash
# Using Docker
docker run -d -p 6379:6379 redis:7-alpine

# Or install locally
# Windows: Download from https://redis.io/download
# Mac: brew install redis && redis-server
# Linux: sudo apt-get install redis-server
```

### 4. Run the Service

```bash
python main.py
```

Visit http://localhost:8000/docs to see the API documentation!

## What's Been Implemented

### ✅ Core Infrastructure
- FastAPI application with async support
- Configuration management
- CORS middleware
- Error handling
- Health check endpoint
- Prometheus metrics

### ✅ Utilities
- Image validation and preprocessing
- Redis caching with fallback
- Cache decorators for easy use

### ✅ Data Models
- Complete Pydantic schemas for all features
- Request/response models
- Error models

### ✅ API Routers
- Label analysis endpoint structure
- Manufacturer identification (placeholder)
- Market analysis (placeholder)

### 🚧 To Be Implemented

The following service files need to be created with actual AI integration:

1. **services/ocr_service.py** - Google Cloud Vision integration
2. **services/nlp_service.py** - OpenAI GPT-4 integration
3. **services/compliance_service.py** - Compliance checking logic
4. **services/manufacturer_service.py** - Manufacturer identification
5. **services/market_service.py** - Market data collection
6. **services/label_generator.py** - PDF label generation

## Next Steps

### Option 1: Implement Services One by One

Start with the most critical service:

```bash
# 1. Create OCR service
touch services/ocr_service.py

# 2. Implement Google Cloud Vision integration
# See sample-implementation.py for reference code

# 3. Test with a sample image
curl -X POST "http://localhost:8000/api/ai/analyze-label" \
  -F "image=@test_label.jpg" \
  -F "target_country=US"
```

### Option 2: Use Sample Implementation

The `sample-implementation.py` file in the specs folder contains complete working code for all three features. You can:

1. Copy the service implementations from there
2. Adapt them to the service structure
3. Test each feature independently

### Option 3: Incremental Development

1. **Week 1**: Implement OCR service
   - Integrate Google Cloud Vision
   - Add image preprocessing
   - Test with various label images

2. **Week 2**: Implement NLP parsing
   - Integrate OpenAI GPT-4
   - Create parsing prompts
   - Validate extracted data

3. **Week 3**: Implement compliance checking
   - Connect to existing database
   - Add regulation rules
   - Test compliance logic

4. **Week 4**: Add manufacturer identification
   - Pattern matching
   - Logo detection
   - Reverse search

5. **Week 5**: Add market analysis
   - UN Comtrade integration
   - World Bank integration
   - Caching strategy

## Testing Your Implementation

### 1. Test OCR

```python
# test_ocr.py
import asyncio
from services.ocr_service import OCRService

async def test():
    service = OCRService()
    with open("test_label.jpg", "rb") as f:
        result = await service.extract_text(f.read())
    print(result.text)

asyncio.run(test())
```

### 2. Test API Endpoint

```bash
# Using curl
curl -X POST "http://localhost:8000/api/ai/analyze-label" \
  -H "Content-Type: multipart/form-data" \
  -F "image=@test_label.jpg" \
  -F "target_country=US"

# Using Python requests
import requests

with open("test_label.jpg", "rb") as f:
    response = requests.post(
        "http://localhost:8000/api/ai/analyze-label",
        files={"image": f},
        params={"target_country": "US"}
    )
print(response.json())
```

### 3. Test with Swagger UI

1. Go to http://localhost:8000/docs
2. Click on "POST /api/ai/analyze-label"
3. Click "Try it out"
4. Upload an image
5. Enter target country
6. Click "Execute"

## Integration with Node.js Backend

### 1. Add AI Service URL to Node.js .env

```bash
# backend/.env
AI_SERVICE_URL=http://localhost:8000
```

### 2. Create AI Routes in Node.js

```typescript
// backend/src/routes/ai.routes.ts
import express from 'express';
import axios from 'axios';
import multer from 'multer';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

router.post('/analyze-label', upload.single('image'), async (req, res) => {
  const formData = new FormData();
  formData.append('image', req.file.buffer, req.file.originalname);
  
  const response = await axios.post(
    `${process.env.AI_SERVICE_URL}/api/ai/analyze-label`,
    formData,
    { params: { target_country: req.body.targetCountry } }
  );
  
  res.json(response.data);
});

export default router;
```

### 3. Register Routes

```typescript
// backend/src/index.ts
import aiRoutes from './routes/ai.routes';

app.use('/api/ai', aiRoutes);
```

## Troubleshooting

### "Module not found" errors
```bash
# Make sure you're in the virtual environment
source venv/bin/activate

# Reinstall dependencies
pip install -r requirements.txt
```

### "Redis connection failed"
```bash
# Check if Redis is running
redis-cli ping  # Should return "PONG"

# Start Redis if not running
redis-server
```

### "Google Cloud credentials not found"
```bash
# Download credentials from Google Cloud Console
# Place in ai-service/credentials.json
# Update .env: GOOGLE_APPLICATION_CREDENTIALS=./credentials.json
```

### "OpenAI API key invalid"
```bash
# Get key from https://platform.openai.com/api-keys
# Update .env: OPENAI_API_KEY=sk-your-key
```

## Development Workflow

1. **Make changes** to service files
2. **Test locally** with sample images
3. **Run tests**: `pytest`
4. **Check logs** for errors
5. **Commit changes** to git

## Production Deployment

### Using Docker Compose

```bash
# Start all services
docker-compose up -d

# Check logs
docker-compose logs -f ai-service

# Stop services
docker-compose down
```

### Environment Variables for Production

```bash
ENVIRONMENT=production
LOG_LEVEL=WARNING
REDIS_URL=redis://production-redis:6379
DATABASE_URL=postgresql://user:pass@prod-db:5432/db
```

## Getting Help

1. **Check the docs**: http://localhost:8000/docs
2. **Review logs**: Check console output
3. **Test endpoints**: Use Swagger UI
4. **Check sample code**: See `sample-implementation.py`

## What's Next?

Now that the infrastructure is set up, you can:

1. ✅ Implement the service files (OCR, NLP, etc.)
2. ✅ Test with real food label images
3. ✅ Integrate with your Node.js backend
4. ✅ Deploy to production
5. ✅ Monitor performance and costs

The foundation is ready - now it's time to add the AI magic! 🚀
