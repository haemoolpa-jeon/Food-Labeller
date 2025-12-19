# AI Food Compliance Service

Python FastAPI service providing AI-powered features for food export compliance.

## Features

1. **Label Analysis & Compliance Checking**
   - OCR text extraction from food labels
   - Intelligent parsing of ingredients, nutrition facts
   - Automated compliance checking
   - Draft label generation

2. **Manufacturer Identification**
   - Text pattern matching
   - Logo detection
   - Reverse image search
   - AI-powered extraction

3. **Market Analysis**
   - Trade statistics from UN Comtrade
   - Economic indicators from World Bank
   - AI-generated market insights
   - Competitor analysis

## Setup

### Prerequisites

- Python 3.10+
- Redis
- PostgreSQL
- Google Cloud account (for Vision API)
- OpenAI API key

### Installation

```bash
# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Copy environment template
cp .env.template .env

# Edit .env with your API keys
```

### Configuration

1. **Google Cloud Vision**:
   - Create a project in Google Cloud Console
   - Enable Cloud Vision API
   - Create service account and download credentials.json
   - Set `GOOGLE_APPLICATION_CREDENTIALS` in .env

2. **OpenAI**:
   - Get API key from https://platform.openai.com/
   - Set `OPENAI_API_KEY` in .env

3. **Redis**:
   - Install Redis locally or use cloud service
   - Set `REDIS_URL` in .env

### Running the Service

```bash
# Development mode (with auto-reload)
python main.py

# Production mode
uvicorn main:app --host 0.0.0.0 --port 8000 --workers 4
```

The service will be available at:
- API: http://localhost:8000
- Docs: http://localhost:8000/docs
- Health: http://localhost:8000/health

## API Endpoints

### Label Analysis

```bash
POST /api/ai/analyze-label
Content-Type: multipart/form-data

Parameters:
- image: Image file (JPEG, PNG, PDF)
- target_country: Country code (US, MX, CN, etc.)

Response:
{
  "analysis_id": "uuid",
  "ocr_text": "extracted text...",
  "parsed_data": {...},
  "compliance": {
    "status": "exportable",
    "confidence": 0.95,
    "issues": [],
    "ingredients": [...]
  },
  "draft_label_url": "/labels/draft_xxx.pdf"
}
```

### Manufacturer Identification

```bash
POST /api/ai/identify-manufacturer
Content-Type: multipart/form-data

Parameters:
- image: Image file
- ocr_text: (optional) Pre-extracted OCR text

Response:
{
  "manufacturer": "ABC Foods Inc.",
  "confidence": 0.9,
  "method": "text_pattern",
  "address": "123 Main St..."
}
```

### Market Analysis

```bash
GET /api/ai/market-analysis?product_category=chocolate&target_country=US

Response:
{
  "market_size_usd": 25000000000,
  "trade_statistics": [...],
  "top_competitors": [...],
  "market_trends": "AI-generated insights...",
  "opportunities": [...]
}
```

## Project Structure

```
ai-service/
├── main.py                 # FastAPI app entry point
├── config.py               # Configuration management
├── requirements.txt        # Python dependencies
├── routers/                # API endpoints
│   ├── label_analysis.py
│   ├── manufacturer.py
│   └── market_analysis.py
├── services/               # Business logic
│   ├── ocr_service.py
│   ├── nlp_service.py
│   ├── compliance_service.py
│   ├── manufacturer_service.py
│   ├── market_service.py
│   └── label_generator.py
├── models/                 # Data models
│   └── schemas.py
├── utils/                  # Utilities
│   ├── image_processor.py
│   └── cache.py
├── tests/                  # Unit tests
└── workers/                # Background jobs
```

## Testing

```bash
# Run all tests
pytest

# Run with coverage
pytest --cov=. --cov-report=html

# Run specific test file
pytest tests/test_ocr.py
```

## Deployment

### Docker

```bash
# Build image
docker build -t ai-food-compliance .

# Run container
docker run -p 8000:8000 \
  -e OPENAI_API_KEY=your-key \
  -e GOOGLE_APPLICATION_CREDENTIALS=/app/credentials.json \
  -v $(pwd)/credentials.json:/app/credentials.json:ro \
  ai-food-compliance
```

### Docker Compose

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f ai-service

# Stop services
docker-compose down
```

## Monitoring

- **Metrics**: Available at `/metrics` (Prometheus format)
- **Health Check**: Available at `/health`
- **Logs**: Structured JSON logs to stdout

## Cost Estimation

Based on 10,000 analyses per month:

| Service | Cost |
|---------|------|
| Google Cloud Vision | $15 |
| OpenAI GPT-4 | $45 |
| Redis | $10 |
| Total | **$70/month** |

Cost per analysis: **$0.007**

## Development

### Adding a New Feature

1. Create service in `services/`
2. Add router in `routers/`
3. Define models in `models/schemas.py`
4. Write tests in `tests/`
5. Update documentation

### Code Style

```bash
# Format code
black .

# Lint
flake8 .

# Type checking
mypy .
```

## Troubleshooting

### OCR Not Working
- Check Google Cloud credentials
- Verify Vision API is enabled
- Check image quality

### High API Costs
- Enable caching (Redis)
- Reduce image sizes
- Use Tesseract for simple labels

### Slow Performance
- Enable Redis caching
- Use async operations
- Scale horizontally

## Support

For issues and questions:
- Check documentation: `/docs`
- Review logs: `docker-compose logs ai-service`
- Open an issue on GitHub

## License

MIT License - see LICENSE file for details
