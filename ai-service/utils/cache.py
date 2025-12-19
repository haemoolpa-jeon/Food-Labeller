"""
Caching utilities using Redis
"""
import json
import hashlib
from typing import Optional, Any
from functools import wraps
import redis.asyncio as redis
import logging

from config import settings

logger = logging.getLogger(__name__)


class CacheManager:
    """Redis cache manager"""
    
    def __init__(self):
        self.redis_client: Optional[redis.Redis] = None
        self.memory_cache: dict = {}  # In-memory cache for hot data
    
    async def connect(self):
        """Connect to Redis"""
        try:
            self.redis_client = await redis.from_url(
                settings.redis_url,
                encoding="utf-8",
                decode_responses=True
            )
            logger.info("Connected to Redis")
        except Exception as e:
            logger.error(f"Failed to connect to Redis: {e}")
            self.redis_client = None
    
    async def disconnect(self):
        """Disconnect from Redis"""
        if self.redis_client:
            await self.redis_client.close()
    
    async def get(self, key: str) -> Optional[Any]:
        """
        Get value from cache
        
        Args:
            key: Cache key
            
        Returns:
            Cached value or None
        """
        # Try memory cache first
        if key in self.memory_cache:
            logger.debug(f"Cache hit (memory): {key}")
            return self.memory_cache[key]
        
        # Try Redis
        if self.redis_client:
            try:
                value = await self.redis_client.get(key)
                if value:
                    logger.debug(f"Cache hit (Redis): {key}")
                    # Parse JSON if it's a string
                    try:
                        parsed_value = json.loads(value)
                        # Store in memory cache
                        self.memory_cache[key] = parsed_value
                        return parsed_value
                    except json.JSONDecodeError:
                        return value
            except Exception as e:
                logger.error(f"Redis get error: {e}")
        
        logger.debug(f"Cache miss: {key}")
        return None
    
    async def set(
        self,
        key: str,
        value: Any,
        ttl: int = None
    ):
        """
        Set value in cache
        
        Args:
            key: Cache key
            value: Value to cache
            ttl: Time to live in seconds (default from settings)
        """
        if ttl is None:
            ttl = settings.cache_ttl_seconds
        
        # Store in memory cache
        self.memory_cache[key] = value
        
        # Store in Redis
        if self.redis_client:
            try:
                # Serialize to JSON if not a string
                if not isinstance(value, str):
                    value = json.dumps(value, default=str)
                
                await self.redis_client.setex(key, ttl, value)
                logger.debug(f"Cached: {key} (TTL: {ttl}s)")
            except Exception as e:
                logger.error(f"Redis set error: {e}")
    
    async def delete(self, key: str):
        """Delete key from cache"""
        # Remove from memory cache
        self.memory_cache.pop(key, None)
        
        # Remove from Redis
        if self.redis_client:
            try:
                await self.redis_client.delete(key)
                logger.debug(f"Deleted from cache: {key}")
            except Exception as e:
                logger.error(f"Redis delete error: {e}")
    
    async def clear_pattern(self, pattern: str):
        """Clear all keys matching pattern"""
        if self.redis_client:
            try:
                keys = await self.redis_client.keys(pattern)
                if keys:
                    await self.redis_client.delete(*keys)
                    logger.info(f"Cleared {len(keys)} keys matching: {pattern}")
            except Exception as e:
                logger.error(f"Redis clear pattern error: {e}")
        
        # Clear from memory cache
        keys_to_delete = [k for k in self.memory_cache.keys() if pattern in k]
        for key in keys_to_delete:
            del self.memory_cache[key]


# Global cache manager instance
cache_manager = CacheManager()


def generate_cache_key(*args, **kwargs) -> str:
    """
    Generate cache key from arguments
    
    Args:
        *args: Positional arguments
        **kwargs: Keyword arguments
        
    Returns:
        Cache key string
    """
    # Create a string representation of all arguments
    key_parts = [str(arg) for arg in args]
    key_parts.extend(f"{k}={v}" for k, v in sorted(kwargs.items()))
    key_string = ":".join(key_parts)
    
    # Hash for consistent length
    key_hash = hashlib.md5(key_string.encode()).hexdigest()
    
    return key_hash


def cached(ttl: int = None, key_prefix: str = ""):
    """
    Decorator to cache function results
    
    Args:
        ttl: Time to live in seconds
        key_prefix: Prefix for cache key
        
    Example:
        @cached(ttl=3600, key_prefix="market_analysis")
        async def get_market_data(country: str):
            ...
    """
    def decorator(func):
        @wraps(func)
        async def wrapper(*args, **kwargs):
            # Generate cache key
            cache_key = f"{key_prefix}:{func.__name__}:{generate_cache_key(*args, **kwargs)}"
            
            # Try to get from cache
            cached_result = await cache_manager.get(cache_key)
            if cached_result is not None:
                return cached_result
            
            # Execute function
            result = await func(*args, **kwargs)
            
            # Cache result
            await cache_manager.set(cache_key, result, ttl)
            
            return result
        return wrapper
    return decorator
