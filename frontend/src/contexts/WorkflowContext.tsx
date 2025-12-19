import React, { createContext, useContext, useState, ReactNode } from 'react';
import { Product } from '../types/product.types';
import { ComplianceCheck } from '../types/compliance.types';

interface WorkflowState {
  selectedProduct: Product | null;
  targetCountry: string | null;
  lastComplianceCheck: ComplianceCheck | null;
}

interface WorkflowContextType extends WorkflowState {
  setSelectedProduct: (product: Product | null) => void;
  setTargetCountry: (country: string | null) => void;
  setLastComplianceCheck: (check: ComplianceCheck | null) => void;
  clearWorkflow: () => void;
}

const WorkflowContext = createContext<WorkflowContextType | undefined>(undefined);

export const WorkflowProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [targetCountry, setTargetCountry] = useState<string | null>(null);
  const [lastComplianceCheck, setLastComplianceCheck] = useState<ComplianceCheck | null>(null);

  const clearWorkflow = () => {
    setSelectedProduct(null);
    setTargetCountry(null);
    setLastComplianceCheck(null);
  };

  return (
    <WorkflowContext.Provider
      value={{
        selectedProduct,
        targetCountry,
        lastComplianceCheck,
        setSelectedProduct,
        setTargetCountry,
        setLastComplianceCheck,
        clearWorkflow,
      }}
    >
      {children}
    </WorkflowContext.Provider>
  );
};

export const useWorkflow = (): WorkflowContextType => {
  const context = useContext(WorkflowContext);
  if (!context) {
    throw new Error('useWorkflow must be used within a WorkflowProvider');
  }
  return context;
};
