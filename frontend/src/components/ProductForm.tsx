import React, { useEffect } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { ProductInput } from '../types/product.types';

interface ProductFormProps {
  onSubmit: (data: ProductInput) => Promise<void>;
  initialData?: ProductInput;
  isLoading?: boolean;
}

const COMMON_ALLERGENS = [
  'Milk',
  'Eggs',
  'Fish',
  'Shellfish',
  'Tree Nuts',
  'Peanuts',
  'Wheat',
  'Soybeans',
  'Sesame',
];

const COUNTRIES = [
  'United States',
  'Canada',
  'United Kingdom',
  'Germany',
  'France',
  'Italy',
  'Spain',
  'Japan',
  'China',
  'Australia',
  'Brazil',
  'Mexico',
  'India',
  'South Korea',
  'Netherlands',
];

const ProductForm: React.FC<ProductFormProps> = ({ onSubmit, initialData, isLoading = false }) => {
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<ProductInput>({
    defaultValues: initialData || {
      name: '',
      countryOfOrigin: '',
      ingredients: [{ name: '', percentage: undefined, casNumber: '' }],
      allergens: [],
      nutritionalFacts: {
        servingSize: '',
        servingsPerContainer: 1,
        calories: 0,
        totalFat: 0,
        saturatedFat: 0,
        transFat: 0,
        cholesterol: 0,
        sodium: 0,
        totalCarbohydrate: 0,
        dietaryFiber: 0,
        sugars: 0,
        protein: 0,
      },
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'ingredients',
  });

  useEffect(() => {
    if (initialData) {
      reset(initialData);
    }
  }, [initialData, reset]);

  const onFormSubmit = async (data: ProductInput) => {
    // Clean up empty ingredients
    const cleanedData = {
      ...data,
      ingredients: data.ingredients.filter((ing) => ing.name.trim() !== ''),
    };
    await onSubmit(cleanedData);
  };

  return (
    <form onSubmit={handleSubmit(onFormSubmit)} className="space-y-6">
      {/* Product Name */}
      <div>
        <label htmlFor="name" className="block text-sm font-medium text-gray-700">
          Product Name *
        </label>
        <input
          id="name"
          type="text"
          {...register('name', { required: 'Product name is required' })}
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm px-3 py-2 border"
          placeholder="Enter product name"
        />
        {errors.name && (
          <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>
        )}
      </div>

      {/* Country of Origin */}
      <div>
        <label htmlFor="countryOfOrigin" className="block text-sm font-medium text-gray-700">
          Country of Origin *
        </label>
        <select
          id="countryOfOrigin"
          {...register('countryOfOrigin', { required: 'Country of origin is required' })}
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm px-3 py-2 border"
        >
          <option value="">Select a country</option>
          {COUNTRIES.map((country) => (
            <option key={country} value={country}>
              {country}
            </option>
          ))}
        </select>
        {errors.countryOfOrigin && (
          <p className="mt-1 text-sm text-red-600">{errors.countryOfOrigin.message}</p>
        )}
      </div>

      {/* Ingredients */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Ingredients *
        </label>
        <div className="space-y-3">
          {fields.map((field, index) => (
            <div key={field.id} className="flex gap-2 items-start">
              <div className="flex-1">
                <input
                  type="text"
                  {...register(`ingredients.${index}.name` as const, {
                    required: index === 0 ? 'At least one ingredient is required' : false,
                  })}
                  className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm px-3 py-2 border"
                  placeholder="Ingredient name"
                />
                {errors.ingredients?.[index]?.name && (
                  <p className="mt-1 text-sm text-red-600">
                    {errors.ingredients[index]?.name?.message}
                  </p>
                )}
              </div>
              <div className="w-24">
                <input
                  type="number"
                  step="0.01"
                  {...register(`ingredients.${index}.percentage` as const, {
                    valueAsNumber: true,
                    min: { value: 0, message: 'Min 0%' },
                    max: { value: 100, message: 'Max 100%' },
                  })}
                  className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm px-3 py-2 border"
                  placeholder="%"
                />
              </div>
              <div className="w-32">
                <input
                  type="text"
                  {...register(`ingredients.${index}.casNumber` as const)}
                  className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm px-3 py-2 border"
                  placeholder="CAS #"
                />
              </div>
              {fields.length > 1 && (
                <button
                  type="button"
                  onClick={() => remove(index)}
                  className="px-3 py-2 text-red-600 hover:text-red-800"
                >
                  ✕
                </button>
              )}
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={() => append({ name: '', percentage: undefined, casNumber: '' })}
          className="mt-2 text-sm text-blue-600 hover:text-blue-800"
        >
          + Add Ingredient
        </button>
      </div>

      {/* Allergens */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Allergens
        </label>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
          {COMMON_ALLERGENS.map((allergen) => (
            <label key={allergen} className="flex items-center space-x-2">
              <input
                type="checkbox"
                value={allergen}
                {...register('allergens')}
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm text-gray-700">{allergen}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Nutritional Facts */}
      <div>
        <h3 className="text-lg font-medium text-gray-900 mb-3">Nutritional Facts</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="servingSize" className="block text-sm font-medium text-gray-700">
              Serving Size *
            </label>
            <input
              id="servingSize"
              type="text"
              {...register('nutritionalFacts.servingSize', {
                required: 'Serving size is required',
              })}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm px-3 py-2 border"
              placeholder="e.g., 1 cup (240ml)"
            />
            {errors.nutritionalFacts?.servingSize && (
              <p className="mt-1 text-sm text-red-600">
                {errors.nutritionalFacts.servingSize.message}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="servingsPerContainer" className="block text-sm font-medium text-gray-700">
              Servings Per Container *
            </label>
            <input
              id="servingsPerContainer"
              type="number"
              {...register('nutritionalFacts.servingsPerContainer', {
                required: 'Servings per container is required',
                valueAsNumber: true,
                min: { value: 1, message: 'Must be at least 1' },
              })}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm px-3 py-2 border"
            />
            {errors.nutritionalFacts?.servingsPerContainer && (
              <p className="mt-1 text-sm text-red-600">
                {errors.nutritionalFacts.servingsPerContainer.message}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="calories" className="block text-sm font-medium text-gray-700">
              Calories *
            </label>
            <input
              id="calories"
              type="number"
              {...register('nutritionalFacts.calories', {
                required: 'Calories is required',
                valueAsNumber: true,
                min: { value: 0, message: 'Must be 0 or greater' },
              })}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm px-3 py-2 border"
            />
            {errors.nutritionalFacts?.calories && (
              <p className="mt-1 text-sm text-red-600">
                {errors.nutritionalFacts.calories.message}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="totalFat" className="block text-sm font-medium text-gray-700">
              Total Fat (g) *
            </label>
            <input
              id="totalFat"
              type="number"
              step="0.1"
              {...register('nutritionalFacts.totalFat', {
                required: 'Total fat is required',
                valueAsNumber: true,
                min: { value: 0, message: 'Must be 0 or greater' },
              })}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm px-3 py-2 border"
            />
          </div>

          <div>
            <label htmlFor="saturatedFat" className="block text-sm font-medium text-gray-700">
              Saturated Fat (g) *
            </label>
            <input
              id="saturatedFat"
              type="number"
              step="0.1"
              {...register('nutritionalFacts.saturatedFat', {
                required: 'Saturated fat is required',
                valueAsNumber: true,
                min: { value: 0, message: 'Must be 0 or greater' },
              })}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm px-3 py-2 border"
            />
          </div>

          <div>
            <label htmlFor="transFat" className="block text-sm font-medium text-gray-700">
              Trans Fat (g) *
            </label>
            <input
              id="transFat"
              type="number"
              step="0.1"
              {...register('nutritionalFacts.transFat', {
                required: 'Trans fat is required',
                valueAsNumber: true,
                min: { value: 0, message: 'Must be 0 or greater' },
              })}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm px-3 py-2 border"
            />
          </div>

          <div>
            <label htmlFor="cholesterol" className="block text-sm font-medium text-gray-700">
              Cholesterol (mg) *
            </label>
            <input
              id="cholesterol"
              type="number"
              step="0.1"
              {...register('nutritionalFacts.cholesterol', {
                required: 'Cholesterol is required',
                valueAsNumber: true,
                min: { value: 0, message: 'Must be 0 or greater' },
              })}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm px-3 py-2 border"
            />
          </div>

          <div>
            <label htmlFor="sodium" className="block text-sm font-medium text-gray-700">
              Sodium (mg) *
            </label>
            <input
              id="sodium"
              type="number"
              step="0.1"
              {...register('nutritionalFacts.sodium', {
                required: 'Sodium is required',
                valueAsNumber: true,
                min: { value: 0, message: 'Must be 0 or greater' },
              })}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm px-3 py-2 border"
            />
          </div>

          <div>
            <label htmlFor="totalCarbohydrate" className="block text-sm font-medium text-gray-700">
              Total Carbohydrate (g) *
            </label>
            <input
              id="totalCarbohydrate"
              type="number"
              step="0.1"
              {...register('nutritionalFacts.totalCarbohydrate', {
                required: 'Total carbohydrate is required',
                valueAsNumber: true,
                min: { value: 0, message: 'Must be 0 or greater' },
              })}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm px-3 py-2 border"
            />
          </div>

          <div>
            <label htmlFor="dietaryFiber" className="block text-sm font-medium text-gray-700">
              Dietary Fiber (g) *
            </label>
            <input
              id="dietaryFiber"
              type="number"
              step="0.1"
              {...register('nutritionalFacts.dietaryFiber', {
                required: 'Dietary fiber is required',
                valueAsNumber: true,
                min: { value: 0, message: 'Must be 0 or greater' },
              })}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm px-3 py-2 border"
            />
          </div>

          <div>
            <label htmlFor="sugars" className="block text-sm font-medium text-gray-700">
              Sugars (g) *
            </label>
            <input
              id="sugars"
              type="number"
              step="0.1"
              {...register('nutritionalFacts.sugars', {
                required: 'Sugars is required',
                valueAsNumber: true,
                min: { value: 0, message: 'Must be 0 or greater' },
              })}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm px-3 py-2 border"
            />
          </div>

          <div>
            <label htmlFor="protein" className="block text-sm font-medium text-gray-700">
              Protein (g) *
            </label>
            <input
              id="protein"
              type="number"
              step="0.1"
              {...register('nutritionalFacts.protein', {
                required: 'Protein is required',
                valueAsNumber: true,
                min: { value: 0, message: 'Must be 0 or greater' },
              })}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm px-3 py-2 border"
            />
          </div>
        </div>
      </div>

      {/* Submit Button */}
      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isLoading}
          className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-2"
        >
          {isLoading && (
            <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
                fill="none"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
          )}
          {isLoading ? 'Saving...' : 'Save Product'}
        </button>
      </div>
    </form>
  );
};

export default ProductForm;
