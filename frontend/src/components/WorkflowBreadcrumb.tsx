import React from 'react';
import { Link, useLocation } from 'react-router-dom';

interface BreadcrumbStep {
  name: string;
  path: string;
  completed: boolean;
}

const WorkflowBreadcrumb: React.FC = () => {
  const location = useLocation();

  const steps: BreadcrumbStep[] = [
    {
      name: 'Products',
      path: '/products',
      completed: location.pathname !== '/products',
    },
    {
      name: 'Compliance Check',
      path: '/compliance-check',
      completed: location.pathname === '/compliance-history',
    },
    {
      name: 'History',
      path: '/compliance-history',
      completed: false,
    },
  ];

  const currentStepIndex = steps.findIndex((step) => step.path === location.pathname);

  return (
    <nav className="bg-white border-b border-gray-200 py-3">
      <div className="container mx-auto px-4">
        <ol className="flex items-center space-x-2 text-sm">
          <li>
            <Link
              to="/"
              className="text-gray-500 hover:text-gray-700 flex items-center"
            >
              <svg
                className="w-4 h-4"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" />
              </svg>
            </Link>
          </li>

          {steps.map((step, index) => (
            <React.Fragment key={step.path}>
              <li className="flex items-center">
                <svg
                  className="w-4 h-4 text-gray-400"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z"
                    clipRule="evenodd"
                  />
                </svg>
              </li>
              <li>
                {index === currentStepIndex ? (
                  <span className="font-medium text-blue-600">{step.name}</span>
                ) : (
                  <Link
                    to={step.path}
                    className={`${
                      step.completed
                        ? 'text-green-600 hover:text-green-700'
                        : 'text-gray-500 hover:text-gray-700'
                    } flex items-center`}
                  >
                    {step.completed && (
                      <svg
                        className="w-4 h-4 mr-1"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                          clipRule="evenodd"
                        />
                      </svg>
                    )}
                    {step.name}
                  </Link>
                )}
              </li>
            </React.Fragment>
          ))}
        </ol>
      </div>
    </nav>
  );
};

export default WorkflowBreadcrumb;
