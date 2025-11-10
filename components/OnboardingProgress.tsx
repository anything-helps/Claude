import React from 'react';
import { OnboardingStatus } from '../types';

interface OnboardingProgressProps {
  status: OnboardingStatus;
}

export default function OnboardingProgress({ status }: OnboardingProgressProps) {
  const steps = [
    OnboardingStatus.ConsentSigned,
    OnboardingStatus.InitialAssessment,
    OnboardingStatus.StabilityPlanCreated,
    OnboardingStatus.FirstServiceContact,
    OnboardingStatus.Complete
  ];

  const currentStepIndex = steps.indexOf(status);
  const progress = ((currentStepIndex + 1) / steps.length) * 100;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-sm">
        <span className="text-gray-600 dark:text-gray-400">Onboarding Progress</span>
        <span className="font-medium text-gray-900 dark:text-white">{Math.round(progress)}%</span>
      </div>
      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
        <div
          className="bg-primary-500 h-2 rounded-full transition-all duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>
      <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mt-2">
        {steps.map((step, index) => (
          <span
            key={step}
            className={index <= currentStepIndex ? 'text-primary-600 dark:text-primary-400 font-medium' : ''}
          >
            {step.split(' ')[0]}
          </span>
        ))}
      </div>
    </div>
  );
}
