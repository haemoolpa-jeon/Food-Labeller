import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Starting database seed...');

  // Clear existing data
  await prisma.countryRegulation.deleteMany();
  console.log('Cleared existing country regulations');

  // Seed USA regulations
  await prisma.countryRegulation.create({
    data: {
      countryCode: 'US',
      countryName: 'United States',
      requiredLanguages: ['en'],
      bannedIngredients: [
        {
          name: 'Kinder Surprise Eggs',
          reason: 'Non-nutritive objects embedded in confectionery',
          casNumber: null,
        },
        {
          name: 'Sassafras Oil',
          reason: 'Contains safrole, a carcinogen',
          casNumber: '8006-80-2',
        },
        {
          name: 'Beluga Caviar',
          reason: 'Endangered species protection',
          casNumber: null,
        },
      ],
      restrictedIngredients: [
        {
          name: 'Artificial Food Coloring',
          maxAmount: 0.0,
          unit: 'ppm',
          conditions: 'Must be FDA approved colors only',
          casNumber: null,
        },
        {
          name: 'Sulfur Dioxide',
          maxAmount: 10.0,
          unit: 'ppm',
          conditions: 'Must be declared if ≥10 ppm',
          casNumber: '7446-09-5',
        },
      ],
      labelingRequirements: [
        {
          field: 'ingredients',
          mandatory: true,
          format: 'Descending order by weight',
        },
        {
          field: 'allergens',
          mandatory: true,
          format: 'Must highlight major allergens (milk, eggs, fish, shellfish, tree nuts, peanuts, wheat, soybeans)',
        },
        {
          field: 'nutritionalFacts',
          mandatory: true,
          format: 'FDA Nutrition Facts label format',
        },
        {
          field: 'netWeight',
          mandatory: true,
          format: 'Both metric and US customary units',
        },
      ],
      requiredMarks: [
        {
          name: 'FDA Registration',
          description: 'Facility must be registered with FDA',
          imageUrl: null,
        },
      ],
    },
  });
  console.log('✓ Seeded USA regulations');

  // Seed EU/Germany regulations
  await prisma.countryRegulation.create({
    data: {
      countryCode: 'DE',
      countryName: 'Germany (EU)',
      requiredLanguages: ['de'],
      bannedIngredients: [
        {
          name: 'Chlorinated Chicken',
          reason: 'Chlorine washing of poultry prohibited',
          casNumber: null,
        },
        {
          name: 'Ractopamine',
          reason: 'Growth promoter banned in livestock',
          casNumber: '97825-25-7',
        },
        {
          name: 'Titanium Dioxide (E171)',
          reason: 'Banned as food additive since 2022',
          casNumber: '13463-67-7',
        },
      ],
      restrictedIngredients: [
        {
          name: 'Sunset Yellow (E110)',
          maxAmount: 100.0,
          unit: 'mg/kg',
          conditions: 'Warning label required: "May have an adverse effect on activity and attention in children"',
          casNumber: '2783-94-0',
        },
        {
          name: 'Aspartame (E951)',
          maxAmount: 40.0,
          unit: 'mg/kg body weight',
          conditions: 'Must include warning for phenylketonuria',
          casNumber: '22839-47-0',
        },
      ],
      labelingRequirements: [
        {
          field: 'ingredients',
          mandatory: true,
          format: 'Descending order by weight, E-numbers for additives',
        },
        {
          field: 'allergens',
          mandatory: true,
          format: 'Must be highlighted in ingredient list (14 EU allergens)',
        },
        {
          field: 'nutritionalFacts',
          mandatory: true,
          format: 'Per 100g/100ml and optionally per serving',
        },
        {
          field: 'origin',
          mandatory: true,
          format: 'Country of origin for meat, fish, fruits, vegetables',
        },
      ],
      requiredMarks: [
        {
          name: 'CE Mark',
          description: 'Conformité Européenne - EU conformity',
          imageUrl: null,
        },
        {
          name: 'Organic EU Logo',
          description: 'Required for organic products',
          imageUrl: null,
        },
      ],
    },
  });
  console.log('✓ Seeded Germany (EU) regulations');

  // Seed Japan regulations
  await prisma.countryRegulation.create({
    data: {
      countryCode: 'JP',
      countryName: 'Japan',
      requiredLanguages: ['ja'],
      bannedIngredients: [
        {
          name: 'Potassium Bromate',
          reason: 'Banned flour treatment agent',
          casNumber: '7758-01-2',
        },
        {
          name: 'Olestra',
          reason: 'Fat substitute not approved',
          casNumber: '117077-28-2',
        },
        {
          name: 'BHA (Butylated Hydroxyanisole)',
          reason: 'Restricted antioxidant',
          casNumber: '25013-16-5',
        },
      ],
      restrictedIngredients: [
        {
          name: 'Sodium Benzoate',
          maxAmount: 0.6,
          unit: 'g/kg',
          conditions: 'Maximum 0.6 g/kg in foods',
          casNumber: '532-32-1',
        },
        {
          name: 'Sorbic Acid',
          maxAmount: 2.0,
          unit: 'g/kg',
          conditions: 'Maximum varies by food type',
          casNumber: '110-44-1',
        },
      ],
      labelingRequirements: [
        {
          field: 'ingredients',
          mandatory: true,
          format: 'Descending order by weight, in Japanese',
        },
        {
          field: 'allergens',
          mandatory: true,
          format: 'Must declare 28 specified allergens',
        },
        {
          field: 'nutritionalFacts',
          mandatory: true,
          format: 'Per 100g/100ml or per package',
        },
        {
          field: 'manufacturer',
          mandatory: true,
          format: 'Name and address of manufacturer or importer',
        },
        {
          field: 'expirationDate',
          mandatory: true,
          format: 'Best before or use by date',
        },
      ],
      requiredMarks: [
        {
          name: 'JAS Mark',
          description: 'Japanese Agricultural Standard for quality products',
          imageUrl: null,
        },
        {
          name: 'Food Sanitation Law Compliance',
          description: 'Must comply with Ministry of Health standards',
          imageUrl: null,
        },
      ],
    },
  });
  console.log('✓ Seeded Japan regulations');

  console.log('Database seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
