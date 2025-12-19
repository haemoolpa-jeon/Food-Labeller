import React, { useState, useEffect, useMemo } from 'react';
import axiosInstance from '../lib/axios';
import { Country } from '../types/compliance.types';

interface CountrySelectorProps {
  value: string;
  onChange: (countryCode: string) => void;
  disabled?: boolean;
}

const CountrySelector: React.FC<CountrySelectorProps> = ({ value, onChange, disabled = false }) => {
  const [countries, setCountries] = useState<Country[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const fetchCountries = async () => {
      try {
        setLoading(true);
        const response = await axiosInstance.get('/regulations/countries', {
          headers: { 'Cache-Control': 'no-cache' }
        });
        // Handle response format: { success: true, data: countries }
        const countriesData = response.data.data || response.data;
        
        // Map to ensure consistent format (handle both old and new format)
        const mappedCountries = Array.isArray(countriesData) 
          ? countriesData.map(country => ({
              code: country.code || country.countryCode,
              name: country.name || country.countryName,
            }))
          : [];
        
        setCountries(mappedCountries);
        setError(null);
      } catch (err: any) {
        console.error('Error fetching countries:', err);
        setError(err.response?.data?.error?.message || 'Failed to load countries');
        setCountries([]);
      } finally {
        setLoading(false);
      }
    };

    fetchCountries();
  }, []);

  const filteredCountries = useMemo(() => {
    if (!Array.isArray(countries)) return [];
    if (!searchTerm) return countries;
    const term = searchTerm.toLowerCase();
    return countries.filter(
      (country) =>
        country?.name?.toLowerCase().includes(term) ||
        country?.code?.toLowerCase().includes(term)
    );
  }, [countries, searchTerm]);

  const selectedCountry = Array.isArray(countries) ? countries.find((c) => c.code === value) : null;

  const handleSelect = (countryCode: string) => {
    onChange(countryCode);
    setIsOpen(false);
    setSearchTerm('');
  };

  if (loading) {
    return (
      <div className="relative">
        <div className="block w-full rounded-md border-gray-300 shadow-sm bg-gray-50 px-3 py-2 border text-gray-500">
          Loading countries...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="relative">
        <div className="block w-full rounded-md border-red-300 shadow-sm bg-red-50 px-3 py-2 border text-red-600 text-sm">
          {error}
        </div>
      </div>
    );
  }

  if (!loading && countries.length === 0) {
    return (
      <div className="relative">
        <div className="block w-full rounded-md border-yellow-300 shadow-sm bg-yellow-50 px-3 py-2 border text-yellow-700 text-sm">
          No countries available. Please check the backend connection.
        </div>
      </div>
    );
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => !disabled && setIsOpen(!isOpen)}
        disabled={disabled}
        className={`block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 px-3 py-2 border text-left bg-white ${
          disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:border-gray-400'
        }`}
      >
        {selectedCountry ? selectedCountry.name : 'Select a target country'}
        <span className="absolute inset-y-0 right-0 flex items-center pr-2 pointer-events-none">
          <svg
            className="h-5 w-5 text-gray-400"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path
              fillRule="evenodd"
              d="M10 3a1 1 0 01.707.293l3 3a1 1 0 01-1.414 1.414L10 5.414 7.707 7.707a1 1 0 01-1.414-1.414l3-3A1 1 0 0110 3zm-3.707 9.293a1 1 0 011.414 0L10 14.586l2.293-2.293a1 1 0 011.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z"
              clipRule="evenodd"
            />
          </svg>
        </span>
      </button>

      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-10"
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute z-20 mt-1 w-full bg-white shadow-lg max-h-60 rounded-md py-1 text-base ring-1 ring-black ring-opacity-5 overflow-auto focus:outline-none sm:text-sm">
            <div className="sticky top-0 bg-white px-2 py-2 border-b">
              <input
                type="text"
                className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm px-3 py-2 border"
                placeholder="Search countries..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onClick={(e) => e.stopPropagation()}
              />
            </div>
            {filteredCountries.length === 0 ? (
              <div className="px-3 py-2 text-gray-500 text-sm">
                No countries found
              </div>
            ) : (
              filteredCountries.map((country, index) => (
                <button
                  key={country?.code || `country-${index}`}
                  type="button"
                  onClick={() => handleSelect(country.code)}
                  className={`w-full text-left px-3 py-2 hover:bg-blue-50 ${
                    value === country.code ? 'bg-blue-100 text-blue-900' : 'text-gray-900'
                  }`}
                >
                  {country?.name || 'Unknown Country'}
                </button>
              ))
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default CountrySelector;
