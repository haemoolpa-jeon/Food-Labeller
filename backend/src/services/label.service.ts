import PDFDocument from 'pdfkit';
import { TranslatedProduct } from '../types/translation.types';
import { ComplianceCheckResponse } from '../types/compliance.types';
import {
  LabelGenerationResult,
  LabelTemplate,
  RegulatoryMark,
  LabelData,
} from '../types/label.types';
import regulatoryService from './regulatory.service';

class LabelGeneratorService {
  /**
   * Generate a PDF label from translated product and compliance check data
   */
  async generateLabel(
    translatedProduct: TranslatedProduct,
    complianceCheck: ComplianceCheckResponse,
    countryCode: string
  ): Promise<LabelGenerationResult> {
    // Get label template for the country
    const template = this.getLabelTemplate(countryCode);

    // Get regulatory marks for the country
    const regulation = await regulatoryService.getCountryRegulation(countryCode);
    const regulatoryMarks = regulation?.requiredMarks || [];

    // Create label data
    const labelData: LabelData = {
      translatedProduct,
      complianceCheck,
      countryCode,
      regulatoryMarks: regulatoryMarks as RegulatoryMark[],
    };

    // Generate PDF
    const pdfBuffer = await this.createPDF(labelData, template);

    // Generate filename
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const productName = translatedProduct.originalProduct.name
      .replace(/[^a-zA-Z0-9]/g, '_')
      .substring(0, 30);
    const filename = `label_${productName}_${countryCode}_${timestamp}.pdf`;

    return {
      pdfBuffer,
      filename,
      generatedAt: new Date(),
    };
  }

  /**
   * Get label template configuration for a country
   */
  getLabelTemplate(countryCode: string): LabelTemplate {
    // Default template
    const defaultTemplate: LabelTemplate = {
      countryCode,
      pageSize: {
        width: 612, // 8.5 inches * 72 points/inch
        height: 792, // 11 inches * 72 points/inch
      },
      margins: {
        top: 50,
        right: 50,
        bottom: 50,
        left: 50,
      },
      fonts: {
        title: 18,
        heading: 14,
        body: 10,
        small: 8,
      },
      sections: {
        productName: true,
        ingredients: true,
        allergens: true,
        nutritionalFacts: true,
        countryOfOrigin: true,
        regulatoryMarks: true,
      },
    };

    // Country-specific templates
    const templates: Record<string, Partial<LabelTemplate>> = {
      US: {
        fonts: {
          title: 20,
          heading: 14,
          body: 10,
          small: 8,
        },
      },
      EU: {
        fonts: {
          title: 18,
          heading: 13,
          body: 9,
          small: 7,
        },
      },
      CN: {
        fonts: {
          title: 16,
          heading: 12,
          body: 9,
          small: 7,
        },
      },
    };

    // Merge country-specific template with default
    const countryTemplate = templates[countryCode] || {};
    return {
      ...defaultTemplate,
      ...countryTemplate,
      fonts: {
        ...defaultTemplate.fonts,
        ...(countryTemplate.fonts || {}),
      },
      margins: {
        ...defaultTemplate.margins,
        ...(countryTemplate.margins || {}),
      },
      sections: {
        ...defaultTemplate.sections,
        ...(countryTemplate.sections || {}),
      },
    };
  }

  /**
   * Create PDF document from label data
   */
  private async createPDF(
    labelData: LabelData,
    template: LabelTemplate
  ): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({
          size: [template.pageSize.width, template.pageSize.height],
          margins: template.margins,
        });

        const chunks: Buffer[] = [];

        // Collect PDF data
        doc.on('data', (chunk) => chunks.push(chunk));
        doc.on('end', () => resolve(Buffer.concat(chunks)));
        doc.on('error', reject);

        // Add content to PDF
        this.addProductName(doc, labelData, template);
        this.addIngredients(doc, labelData, template);
        this.addAllergens(doc, labelData, template);
        this.addNutritionalFacts(doc, labelData, template);
        this.addCountryOfOrigin(doc, labelData, template);
        this.addRegulatoryMarks(doc, labelData, template);
        this.addComplianceStatus(doc, labelData, template);

        // Finalize PDF
        doc.end();
      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Add product name to PDF
   */
  private addProductName(
    doc: PDFKit.PDFDocument,
    labelData: LabelData,
    template: LabelTemplate
  ): void {
    if (!template.sections.productName) return;

    doc
      .fontSize(template.fonts.title)
      .font('Helvetica-Bold')
      .text(labelData.translatedProduct.translatedName, {
        align: 'center',
      })
      .moveDown(0.5);
  }

  /**
   * Add ingredients list to PDF
   */
  private addIngredients(
    doc: PDFKit.PDFDocument,
    labelData: LabelData,
    template: LabelTemplate
  ): void {
    if (!template.sections.ingredients) return;

    const { translatedProduct } = labelData;

    doc
      .fontSize(template.fonts.heading)
      .font('Helvetica-Bold')
      .text('Ingredients:', { continued: false })
      .moveDown(0.3);

    // Use translated ingredients if available, otherwise use original ingredients
    const ingredientsList = translatedProduct.translatedIngredients 
      ? translatedProduct.translatedIngredients.join(', ')
      : translatedProduct.originalProduct.ingredients.map((i: any) => i.name).join(', ');
    
    doc
      .fontSize(template.fonts.body)
      .font('Helvetica')
      .text(ingredientsList, {
        align: 'left',
      })
      .moveDown(0.8);
  }

  /**
   * Add allergens to PDF
   */
  private addAllergens(
    doc: PDFKit.PDFDocument,
    labelData: LabelData,
    template: LabelTemplate
  ): void {
    if (!template.sections.allergens) return;

    const { translatedProduct } = labelData;

    if (
      translatedProduct.translatedAllergens &&
      translatedProduct.translatedAllergens.length > 0
    ) {
      doc
        .fontSize(template.fonts.heading)
        .font('Helvetica-Bold')
        .text('Allergens:', { continued: false })
        .moveDown(0.3);

      doc
        .fontSize(template.fonts.body)
        .font('Helvetica')
        .text(translatedProduct.translatedAllergens.join(', '), {
          align: 'left',
        })
        .moveDown(0.8);
    }
  }

  /**
   * Format and add nutritional facts table to PDF
   */
  private addNutritionalFacts(
    doc: PDFKit.PDFDocument,
    labelData: LabelData,
    template: LabelTemplate
  ): void {
    if (!template.sections.nutritionalFacts) return;

    const { translatedProduct } = labelData;
    const { nutritionalFacts } = translatedProduct.originalProduct;
    const labels = translatedProduct.translatedNutritionalLabels;

    doc
      .fontSize(template.fonts.heading)
      .font('Helvetica-Bold')
      .text('Nutrition Facts', { align: 'left' })
      .moveDown(0.3);

    // Format nutritional facts according to country requirements
    const formattedFacts = this.formatNutritionalFacts(
      nutritionalFacts,
      labels,
      labelData.countryCode
    );

    doc.fontSize(template.fonts.body).font('Helvetica');

    // Add each nutritional fact
    formattedFacts.forEach((fact) => {
      doc.text(`${fact.label}: ${fact.value}`, {
        align: 'left',
      });
    });

    doc.moveDown(0.8);
  }

  /**
   * Format nutritional facts according to country requirements
   */
  formatNutritionalFacts(
    nutritionalFacts: any,
    translatedLabels: Record<string, string>,
    _countryCode: string
  ): Array<{ label: string; value: string }> {
    const formatted: Array<{ label: string; value: string }> = [];

    // Serving information
    formatted.push({
      label: translatedLabels.servingSize || 'Serving Size',
      value: nutritionalFacts.servingSize,
    });

    formatted.push({
      label: translatedLabels.servingsPerContainer || 'Servings Per Container',
      value: nutritionalFacts.servingsPerContainer.toString(),
    });

    // Calories
    formatted.push({
      label: translatedLabels.calories || 'Calories',
      value: `${nutritionalFacts.calories} kcal`,
    });

    // Fats
    formatted.push({
      label: translatedLabels.totalFat || 'Total Fat',
      value: `${nutritionalFacts.totalFat}g`,
    });

    formatted.push({
      label: `  ${translatedLabels.saturatedFat || 'Saturated Fat'}`,
      value: `${nutritionalFacts.saturatedFat}g`,
    });

    formatted.push({
      label: `  ${translatedLabels.transFat || 'Trans Fat'}`,
      value: `${nutritionalFacts.transFat}g`,
    });

    // Cholesterol
    formatted.push({
      label: translatedLabels.cholesterol || 'Cholesterol',
      value: `${nutritionalFacts.cholesterol}mg`,
    });

    // Sodium
    formatted.push({
      label: translatedLabels.sodium || 'Sodium',
      value: `${nutritionalFacts.sodium}mg`,
    });

    // Carbohydrates
    formatted.push({
      label: translatedLabels.totalCarbohydrate || 'Total Carbohydrate',
      value: `${nutritionalFacts.totalCarbohydrate}g`,
    });

    formatted.push({
      label: `  ${translatedLabels.dietaryFiber || 'Dietary Fiber'}`,
      value: `${nutritionalFacts.dietaryFiber}g`,
    });

    formatted.push({
      label: `  ${translatedLabels.sugars || 'Sugars'}`,
      value: `${nutritionalFacts.sugars}g`,
    });

    // Protein
    formatted.push({
      label: translatedLabels.protein || 'Protein',
      value: `${nutritionalFacts.protein}g`,
    });

    // Additional nutrients
    if (nutritionalFacts.additionalNutrients) {
      Object.entries(nutritionalFacts.additionalNutrients).forEach(
        ([key, value]) => {
          formatted.push({
            label: key,
            value: `${value}`,
          });
        }
      );
    }

    return formatted;
  }

  /**
   * Add country of origin to PDF
   */
  private addCountryOfOrigin(
    doc: PDFKit.PDFDocument,
    labelData: LabelData,
    template: LabelTemplate
  ): void {
    if (!template.sections.countryOfOrigin) return;

    const { originalProduct } = labelData.translatedProduct;

    doc
      .fontSize(template.fonts.body)
      .font('Helvetica')
      .text(`Country of Origin: ${originalProduct.countryOfOrigin}`, {
        align: 'left',
      })
      .moveDown(0.8);
  }

  /**
   * Add required regulatory marks to PDF
   */
  addRegulatoryMarks(
    doc: PDFKit.PDFDocument,
    labelData: LabelData,
    template: LabelTemplate
  ): void {
    if (!template.sections.regulatoryMarks) return;

    const { regulatoryMarks } = labelData;

    if (regulatoryMarks && regulatoryMarks.length > 0) {
      doc
        .fontSize(template.fonts.heading)
        .font('Helvetica-Bold')
        .text('Required Certifications:', { continued: false })
        .moveDown(0.3);

      doc.fontSize(template.fonts.small).font('Helvetica');

      regulatoryMarks.forEach((mark) => {
        doc.text(`• ${mark.name}: ${mark.description}`, {
          align: 'left',
        });
      });

      doc.moveDown(0.8);
    }
  }

  /**
   * Add compliance status information to PDF
   */
  private addComplianceStatus(
    doc: PDFKit.PDFDocument,
    labelData: LabelData,
    template: LabelTemplate
  ): void {
    const { complianceCheck } = labelData;

    doc
      .fontSize(template.fonts.small)
      .font('Helvetica')
      .text(
        `Compliance Status: ${complianceCheck.status.toUpperCase()}`,
        {
          align: 'left',
        }
      )
      .text(
        `Checked on: ${new Date(complianceCheck.createdAt).toLocaleDateString()}`,
        {
          align: 'left',
        }
      );

    // Add warnings if any
    if (complianceCheck.warnings && complianceCheck.warnings.length > 0) {
      doc.moveDown(0.5);
      doc.fontSize(template.fonts.small).font('Helvetica-Bold');
      doc.text('Important Notices:', { continued: false });
      doc.fontSize(template.fonts.small).font('Helvetica');

      complianceCheck.warnings.forEach((warning) => {
        if (warning.severity !== 'info') {
          doc.text(`• ${warning.message}`, {
            align: 'left',
          });
        }
      });
    }
  }
}

export default new LabelGeneratorService();
