import { PrismaClient } from '@prisma/client';
import NodeCache from 'node-cache';
import {
  CountryRegulation,
  CountrySummary,
  BannedIngredient,
  RestrictedIngredient,
  LabelingRequirement,
  RegulatoryMark,
} from '../types/regulatory.types';

const prisma = new PrismaClient();

// Cache with 24-hour TTL (86400 seconds)
const regulatoryCache = new NodeCache({ stdTTL: 86400, checkperiod: 3600 });

class RegulatoryService {
  /**
   * Fetch country regulations from database with caching
   */
  async getCountryRegulation(countryCode: string): Promise<CountryRegulation | null> {
    const cacheKey = `regulation_${countryCode}`;
    
    // Check cache first
    const cached = regulatoryCache.get<CountryRegulation>(cacheKey);
    if (cached) {
      return cached;
    }

    // Fetch from database
    const regulation = await prisma.countryRegulation.findUnique({
      where: { countryCode },
    });

    if (!regulation) {
      return null;
    }

    // Parse JSON fields and construct typed object
    const countryRegulation: CountryRegulation = {
      id: regulation.id,
      countryCode: regulation.countryCode,
      countryName: regulation.countryName,
      requiredLanguages: regulation.requiredLanguages as unknown as string[],
      bannedIngredients: regulation.bannedIngredients as unknown as BannedIngredient[],
      restrictedIngredients: regulation.restrictedIngredients as unknown as RestrictedIngredient[],
      labelingRequirements: regulation.labelingRequirements as unknown as LabelingRequirement[],
      requiredMarks: regulation.requiredMarks as unknown as RegulatoryMark[],
      lastUpdated: regulation.lastUpdated,
    };

    // Store in cache
    regulatoryCache.set(cacheKey, countryRegulation);

    return countryRegulation;
  }

  /**
   * Get list of all supported countries
   */
  async getSupportedCountries(): Promise<CountrySummary[]> {
    const cacheKey = 'supported_countries';
    
    // Check cache first
    const cached = regulatoryCache.get<CountrySummary[]>(cacheKey);
    if (cached) {
      return cached;
    }

    // Fetch from database
    const countries = await prisma.countryRegulation.findMany({
      select: {
        countryCode: true,
        countryName: true,
      },
      orderBy: {
        countryName: 'asc',
      },
    });

    // Store in cache
    regulatoryCache.set(cacheKey, countries);

    return countries;
  }

  /**
   * Get banned ingredients for a specific country
   */
  async getBannedIngredients(countryCode: string): Promise<BannedIngredient[]> {
    const regulation = await this.getCountryRegulation(countryCode);
    
    if (!regulation) {
      throw new Error(`Regulations not found for country: ${countryCode}`);
    }

    return regulation.bannedIngredients;
  }

  /**
   * Get restricted ingredients for a specific country
   */
  async getRestrictedIngredients(countryCode: string): Promise<RestrictedIngredient[]> {
    const regulation = await this.getCountryRegulation(countryCode);
    
    if (!regulation) {
      throw new Error(`Regulations not found for country: ${countryCode}`);
    }

    return regulation.restrictedIngredients;
  }

  /**
   * Get labeling requirements for a specific country
   */
  async getLabelingRequirements(countryCode: string): Promise<LabelingRequirement[]> {
    const regulation = await this.getCountryRegulation(countryCode);
    
    if (!regulation) {
      throw new Error(`Regulations not found for country: ${countryCode}`);
    }

    return regulation.labelingRequirements;
  }

  /**
   * Get required regulatory marks for a specific country
   */
  async getRequiredMarks(countryCode: string): Promise<RegulatoryMark[]> {
    const regulation = await this.getCountryRegulation(countryCode);
    
    if (!regulation) {
      throw new Error(`Regulations not found for country: ${countryCode}`);
    }

    return regulation.requiredMarks;
  }

  /**
   * Clear cache for a specific country or all cache
   */
  clearCache(countryCode?: string): void {
    if (countryCode) {
      regulatoryCache.del(`regulation_${countryCode}`);
    } else {
      regulatoryCache.flushAll();
    }
  }
}

export default new RegulatoryService();
