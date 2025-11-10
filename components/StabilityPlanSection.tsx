import React, { useState } from 'react';
import type { StabilityPlan, Objective, ActionStep } from '../types';
import { getAIObjectiveSuggestions } from '../services/geminiService';

interface StabilityPlanSectionProps {
  clientId: string;
  getClientStabilityPlan: (clientId: string) => StabilityPlan | undefined;
  updateStabilityPlan: (planId: string, updates: Partial<StabilityPlan>) => void;
}

export default function StabilityPlanSection({ clientId, getClientStabilityPlan, updateStabilityPlan }: StabilityPlanSectionProps) {
  const plan = getClientStabilityPlan(clientId);
  const [isEditing, setIsEditing] = useState(false);
  const [newGoal, setNewGoal] = useState('');
  const [isRefiningGoal, setIsRefiningGoal] = useState(false);

  if (!plan) {
    return <div className="text-gray-500 dark:text-gray-400">No stability plan found</div>;
  }

  const [editedPlan, setEditedPlan] = useState(plan);

  const handleSave = () => {
    updateStabilityPlan(plan.id, editedPlan);
    setIsEditing(false);
  };

  const handleAddObjective = () => {
    if (!newGoal.trim()) return;

    const newObjective: Objective = {
      id: `obj${Date.now()}`,
      goal: newGoal,
      actionSteps: []
    };

    setEditedPlan({
      ...editedPlan,
      objectives: [...editedPlan.objectives, newObjective]
    });
    setNewGoal('');
  };

  const handleRefineGoal = async () => {
    if (!newGoal.trim()) return;

    setIsRefiningGoal(true);
    try {
      const suggestions = await getAIObjectiveSuggestions(newGoal);
      if (suggestions.length > 0) {
        setNewGoal(suggestions[0]); // Use the first suggestion
      }
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Failed to refine goal');
    } finally {
      setIsRefiningGoal(false);
    }
  };

  const handleAddActionStep = (objectiveId: string, description: string) => {
    setEditedPlan({
      ...editedPlan,
      objectives: editedPlan.objectives.map(obj => {
        if (obj.id === objectiveId) {
          return {
            ...obj,
            actionSteps: [
              ...obj.actionSteps,
              {
                id: `step${Date.now()}`,
                description,
                completed: false
              }
            ]
          };
        }
        return obj;
      })
    });
  };

  const handleToggleStep = (objectiveId: string, stepId: string) => {
    setEditedPlan({
      ...editedPlan,
      objectives: editedPlan.objectives.map(obj => {
        if (obj.id === objectiveId) {
          return {
            ...obj,
            actionSteps: obj.actionSteps.map(step =>
              step.id === stepId ? { ...step, completed: !step.completed } : step
            )
          };
        }
        return obj;
      })
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Stability Plan</h3>
        {!isEditing ? (
          <button
            onClick={() => setIsEditing(true)}
            className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors"
          >
            Edit Plan
          </button>
        ) : (
          <div className="flex space-x-2">
            <button
              onClick={handleSave}
              className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
            >
              Save
            </button>
            <button
              onClick={() => setIsEditing(false)}
              className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
            >
              Cancel
            </button>
          </div>
        )}
      </div>

      {/* Problem Statement */}
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          Problem Statement
        </label>
        {isEditing ? (
          <textarea
            value={editedPlan.problemStatement}
            onChange={(e) => setEditedPlan({ ...editedPlan, problemStatement: e.target.value })}
            rows={3}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
          />
        ) : (
          <p className="text-gray-900 dark:text-white">{plan.problemStatement}</p>
        )}
      </div>

      {/* Strengths */}
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          Client Strengths
        </label>
        {isEditing ? (
          <textarea
            value={editedPlan.strengths}
            onChange={(e) => setEditedPlan({ ...editedPlan, strengths: e.target.value })}
            rows={3}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
          />
        ) : (
          <p className="text-gray-900 dark:text-white">{plan.strengths}</p>
        )}
      </div>

      {/* Objectives */}
      <div>
        <h4 className="text-md font-semibold text-gray-900 dark:text-white mb-3">Objectives</h4>
        <div className="space-y-4">
          {editedPlan.objectives.map((objective, index) => (
            <div key={objective.id} className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4 space-y-3">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h5 className="font-medium text-gray-900 dark:text-white">Objective {index + 1}</h5>
                  <p className="text-sm text-gray-700 dark:text-gray-300 mt-1">{objective.goal}</p>
                </div>
              </div>

              {/* Action Steps */}
              <div className="ml-4 space-y-2">
                {objective.actionSteps.map((step) => (
                  <div key={step.id} className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={step.completed}
                      onChange={() => handleToggleStep(objective.id, step.id)}
                      disabled={!isEditing}
                      className="w-4 h-4 text-primary-500 rounded focus:ring-primary-500"
                    />
                    <span className={`text-sm ${step.completed ? 'line-through text-gray-500 dark:text-gray-400' : 'text-gray-900 dark:text-white'}`}>
                      {step.description}
                    </span>
                  </div>
                ))}

                {isEditing && (
                  <button
                    onClick={() => {
                      const description = prompt('Enter action step:');
                      if (description) handleAddActionStep(objective.id, description);
                    }}
                    className="text-sm text-primary-600 dark:text-primary-400 hover:underline"
                  >
                    + Add Action Step
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Add New Objective */}
        {isEditing && (
          <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg space-y-3">
            <h5 className="font-medium text-gray-900 dark:text-white">Add New Objective</h5>
            <textarea
              value={newGoal}
              onChange={(e) => setNewGoal(e.target.value)}
              placeholder="Enter goal..."
              rows={2}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
            />
            <div className="flex space-x-2">
              <button
                onClick={handleAddObjective}
                className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors"
              >
                Add Objective
              </button>
              <button
                onClick={handleRefineGoal}
                disabled={isRefiningGoal}
                className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition-colors disabled:opacity-50 flex items-center space-x-2"
              >
                <span>✨</span>
                <span>{isRefiningGoal ? 'Refining...' : 'Refine Goal with AI'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
