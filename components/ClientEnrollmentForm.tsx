import React, { useState } from 'react';
import { ClientStatus, OnboardingStatus, HousingStatus } from '../types';
import SignaturePad from './SignaturePad';
import { checkFCSEligibility } from '../services/geminiService';

interface ClientEnrollmentFormProps {
  onClose: () => void;
  onEnroll: (client: any) => void;
}

export default function ClientEnrollmentForm({ onClose, onEnroll }: ClientEnrollmentFormProps) {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    dateOfBirth: '',
    ssn: '',
    medicaidId: '',
    phone: '',
    email: '',
    address: '',
    housingStatus: HousingStatus.Sheltered,
    emergencyContactName: '',
    emergencyContactRelationship: '',
    emergencyContactPhone: '',
    caseManager: 'Jessica Martinez',
    consentSignature: '',
    homelessAttestationClientSig: '',
    homelessAttestationCMSig: '',
    tags: [] as string[]
  });

  const [eligibilityResult, setEligibilityResult] = useState<any>(null);
  const [isCheckingEligibility, setIsCheckingEligibility] = useState(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleTagToggle = (tag: string) => {
    const tags = formData.tags.includes(tag)
      ? formData.tags.filter(t => t !== tag)
      : [...formData.tags, tag];
    setFormData({ ...formData, tags });
  };

  const handleEligibilityCheck = async () => {
    setIsCheckingEligibility(true);
    try {
      const age = new Date().getFullYear() - new Date(formData.dateOfBirth).getFullYear();
      const result = await checkFCSEligibility({
        hasMedicaid: !!formData.medicaidId,
        age,
        diagnosis: formData.tags.join(', ')
      });
      setEligibilityResult(result);

      if (!result.isEligible) {
        alert('Client is not eligible for FCS services: ' + result.reason);
        return false;
      }
      return true;
    } catch (error) {
      alert('Failed to check eligibility');
      return false;
    } finally {
      setIsCheckingEligibility(false);
    }
  };

  const handleNext = async () => {
    if (step === 1) {
      // Validate basic info
      if (!formData.firstName || !formData.lastName || !formData.dateOfBirth) {
        alert('Please fill in all required fields');
        return;
      }
      // Run eligibility check
      const isEligible = await handleEligibilityCheck();
      if (!isEligible) return;
    }

    if (step === 2 && formData.housingStatus === HousingStatus.Unsheltered) {
      setStep(4); // Skip to homeless attestation
    } else {
      setStep(step + 1);
    }
  };

  const handlePrevious = () => {
    if (step === 4 && formData.housingStatus === HousingStatus.Unsheltered) {
      setStep(2); // Skip back from homeless attestation
    } else {
      setStep(step - 1);
    }
  };

  const handleSubmit = () => {
    const clientData = {
      ...formData,
      status: ClientStatus.Onboarding,
      onboardingStatus: OnboardingStatus.ConsentSigned,
      eligibilityStatus: 'Eligible' as const,
      consentDate: new Date().toISOString().split('T')[0],
      ...(formData.housingStatus === HousingStatus.Unsheltered && {
        homelessAttestationDate: new Date().toISOString().split('T')[0]
      })
    };
    onEnroll(clientData);
  };

  const totalSteps = formData.housingStatus === HousingStatus.Unsheltered ? 5 : 4;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full my-8">
        {/* Header */}
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              Enroll New Client
            </h2>
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            >
              ✕
            </button>
          </div>

          {/* Progress Bar */}
          <div className="flex items-center space-x-2">
            {Array.from({ length: totalSteps }, (_, i) => (
              <div
                key={i}
                className={`flex-1 h-2 rounded-full ${
                  i + 1 <= step
                    ? 'bg-primary-500'
                    : 'bg-gray-200 dark:bg-gray-700'
                }`}
              />
            ))}
          </div>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
            Step {step} of {totalSteps}
          </p>
        </div>

        {/* Form Content */}
        <div className="p-6 max-h-[60vh] overflow-y-auto">
          {/* Step 1: Basic Information & Eligibility */}
          {step === 1 && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Basic Information & Eligibility
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    First Name *
                  </label>
                  <input
                    type="text"
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleInputChange}
                    required
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Last Name *
                  </label>
                  <input
                    type="text"
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleInputChange}
                    required
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Date of Birth *
                </label>
                <input
                  type="date"
                  name="dateOfBirth"
                  value={formData.dateOfBirth}
                  onChange={handleInputChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  SSN
                </label>
                <input
                  type="text"
                  name="ssn"
                  value={formData.ssn}
                  onChange={handleInputChange}
                  placeholder="***-**-1234"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Medicaid ID
                </label>
                <input
                  type="text"
                  name="medicaidId"
                  value={formData.medicaidId}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Program Tags
                </label>
                <div className="flex flex-wrap gap-2">
                  {['Mental Health', 'Substance Use', 'Homeless', 'Housing'].map(tag => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => handleTagToggle(tag)}
                      className={`px-3 py-1 rounded-full text-sm ${
                        formData.tags.includes(tag)
                          ? 'bg-primary-500 text-white'
                          : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>

              {eligibilityResult && (
                <div className={`p-4 rounded-lg ${
                  eligibilityResult.isEligible
                    ? 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800'
                    : 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800'
                }`}>
                  <p className={`font-medium ${
                    eligibilityResult.isEligible
                      ? 'text-green-800 dark:text-green-400'
                      : 'text-red-800 dark:text-red-400'
                  }`}>
                    {eligibilityResult.reason}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Step 2: Contact & Program Details */}
          {step === 2 && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Contact & Program Details
              </h3>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Phone
                </label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Address
                </label>
                <input
                  type="text"
                  name="address"
                  value={formData.address}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Housing Status
                </label>
                <select
                  name="housingStatus"
                  value={formData.housingStatus}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                >
                  {Object.values(HousingStatus).map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
              <div className="border-t border-gray-200 dark:border-gray-700 pt-4 mt-4">
                <h4 className="font-medium text-gray-900 dark:text-white mb-3">Emergency Contact</h4>
                <div className="space-y-3">
                  <input
                    type="text"
                    name="emergencyContactName"
                    value={formData.emergencyContactName}
                    onChange={handleInputChange}
                    placeholder="Name"
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                  />
                  <input
                    type="text"
                    name="emergencyContactRelationship"
                    value={formData.emergencyContactRelationship}
                    onChange={handleInputChange}
                    placeholder="Relationship"
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                  />
                  <input
                    type="tel"
                    name="emergencyContactPhone"
                    value={formData.emergencyContactPhone}
                    onChange={handleInputChange}
                    placeholder="Phone"
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Step 3: Client Consent */}
          {step === 3 && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Client Consent
              </h3>
              <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4 text-sm text-gray-700 dark:text-gray-300 max-h-60 overflow-y-auto">
                <p className="mb-2">
                  I, {formData.firstName} {formData.lastName}, hereby consent to participate in the
                  Pathfinders Foundational Community Supports (FCS) program. I understand that:
                </p>
                <ul className="list-disc list-inside space-y-1 mb-2">
                  <li>Services are voluntary and I may discontinue at any time</li>
                  <li>My information will be kept confidential per HIPAA regulations</li>
                  <li>Case managers will work with me to develop a personalized stability plan</li>
                  <li>I will be expected to participate actively in my care</li>
                </ul>
              </div>
              <SignaturePad
                label="Client Signature"
                onSave={(sig) => setFormData({ ...formData, consentSignature: sig })}
              />
              {formData.consentSignature && (
                <div className="text-sm text-green-600 dark:text-green-400">
                  ✓ Signature captured
                </div>
              )}
            </div>
          )}

          {/* Step 4: Homeless Attestation (conditional) */}
          {step === 4 && formData.housingStatus === HousingStatus.Unsheltered && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Homeless Attestation
              </h3>
              <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4 text-sm text-yellow-800 dark:text-yellow-400">
                <p>
                  This client has been identified as unsheltered. Both client and case manager
                  signatures are required to attest to homeless status.
                </p>
              </div>
              <SignaturePad
                label="Client Signature"
                onSave={(sig) => setFormData({ ...formData, homelessAttestationClientSig: sig })}
              />
              {formData.homelessAttestationClientSig && (
                <div className="text-sm text-green-600 dark:text-green-400">
                  ✓ Client signature captured
                </div>
              )}
              <SignaturePad
                label="Case Manager Signature"
                onSave={(sig) => setFormData({ ...formData, homelessAttestationCMSig: sig })}
              />
              {formData.homelessAttestationCMSig && (
                <div className="text-sm text-green-600 dark:text-green-400">
                  ✓ Case manager signature captured
                </div>
              )}
            </div>
          )}

          {/* Step 5/4: Review */}
          {((step === 4 && formData.housingStatus !== HousingStatus.Unsheltered) || step === 5) && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Review & Submit
              </h3>
              <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4 space-y-2 text-sm">
                <div className="grid grid-cols-2 gap-2">
                  <span className="text-gray-600 dark:text-gray-400">Name:</span>
                  <span className="text-gray-900 dark:text-white">{formData.firstName} {formData.lastName}</span>

                  <span className="text-gray-600 dark:text-gray-400">DOB:</span>
                  <span className="text-gray-900 dark:text-white">{formData.dateOfBirth}</span>

                  <span className="text-gray-600 dark:text-gray-400">Housing Status:</span>
                  <span className="text-gray-900 dark:text-white">{formData.housingStatus}</span>

                  <span className="text-gray-600 dark:text-gray-400">Phone:</span>
                  <span className="text-gray-900 dark:text-white">{formData.phone || 'N/A'}</span>

                  <span className="text-gray-600 dark:text-gray-400">Email:</span>
                  <span className="text-gray-900 dark:text-white">{formData.email || 'N/A'}</span>

                  <span className="text-gray-600 dark:text-gray-400">Case Manager:</span>
                  <span className="text-gray-900 dark:text-white">{formData.caseManager}</span>
                </div>
              </div>
              <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4">
                <p className="text-sm text-green-800 dark:text-green-400">
                  ✓ All required signatures collected
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-gray-200 dark:border-gray-700 flex justify-between">
          <button
            onClick={step === 1 ? onClose : handlePrevious}
            className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
          >
            {step === 1 ? 'Cancel' : 'Previous'}
          </button>
          {step < totalSteps ? (
            <button
              onClick={handleNext}
              disabled={isCheckingEligibility || (step === 3 && !formData.consentSignature)}
              className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors disabled:opacity-50"
            >
              {isCheckingEligibility ? 'Checking...' : 'Next'}
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
            >
              Enroll Client
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
