import React, { useState, useRef, useEffect } from 'react';
import type { DARPNote } from '../types';
import { generateProgressNoteFromTranscript } from '../services/geminiService';

interface VoiceServiceLogModalProps {
  onClose: () => void;
  onSave: (darpNote: DARPNote) => void;
}

type FlowState = 'idle' | 'recording' | 'transcribing' | 'reviewing' | 'saving';

export default function VoiceServiceLogModal({ onClose, onSave }: VoiceServiceLogModalProps) {
  const [state, setState] = useState<FlowState>('idle');
  const [transcript, setTranscript] = useState('');
  const [editedTranscript, setEditedTranscript] = useState('');
  const [darpNote, setDarpNote] = useState<DARPNote | null>(null);
  const [editedDarpNote, setEditedDarpNote] = useState<DARPNote | null>(null);
  const [error, setError] = useState('');

  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    // Check if browser supports speech recognition
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setError('Speech recognition is not supported in this browser. Please use Chrome, Edge, or Safari.');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    let finalTranscript = '';

    recognition.onresult = (event: any) => {
      let interimTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcriptPiece = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcriptPiece + ' ';
        } else {
          interimTranscript += transcriptPiece;
        }
      }

      setTranscript(finalTranscript + interimTranscript);
    };

    recognition.onerror = (event: any) => {
      console.error('Speech recognition error:', event.error);
      if (event.error === 'no-speech') {
        setError('No speech detected. Please try again.');
      } else if (event.error === 'not-allowed') {
        setError('Microphone access denied. Please allow microphone access and try again.');
      } else {
        setError('Speech recognition error: ' + event.error);
      }
      setState('idle');
    };

    recognition.onend = () => {
      if (state === 'recording') {
        // User stopped recording
        setState('transcribing');
        processTranscript(transcript.trim());
      }
    };

    recognitionRef.current = recognition;

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
    };
  }, []);

  const startRecording = () => {
    if (!recognitionRef.current) {
      setError('Speech recognition not initialized');
      return;
    }

    setTranscript('');
    setError('');
    setState('recording');

    try {
      recognitionRef.current.start();
    } catch (error) {
      console.error('Error starting recording:', error);
      setError('Failed to start recording. Please try again.');
      setState('idle');
    }
  };

  const stopRecording = () => {
    if (recognitionRef.current && state === 'recording') {
      recognitionRef.current.stop();
    }
  };

  const processTranscript = async (text: string) => {
    if (!text) {
      setError('No transcript to process');
      setState('idle');
      return;
    }

    setState('transcribing');
    setEditedTranscript(text);

    try {
      const generatedNote = await generateProgressNoteFromTranscript(text);
      setDarpNote(generatedNote);
      setEditedDarpNote(generatedNote);
      setState('reviewing');
    } catch (error) {
      console.error('Error generating DARP note:', error);
      setError(error instanceof Error ? error.message : 'Failed to generate progress note');
      setState('idle');
    }
  };

  const handleRegenerate = async () => {
    setState('transcribing');
    try {
      const generatedNote = await generateProgressNoteFromTranscript(editedTranscript);
      setDarpNote(generatedNote);
      setEditedDarpNote(generatedNote);
      setState('reviewing');
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to regenerate note');
      setState('reviewing');
    }
  };

  const handleSave = () => {
    if (!editedDarpNote) return;

    setState('saving');
    onSave(editedDarpNote);
  };

  const handleCancel = () => {
    if (state === 'recording' && recognitionRef.current) {
      recognitionRef.current.abort();
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              Voice Service Log
            </h2>
            <button
              onClick={handleCancel}
              className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            >
              ✕
            </button>
          </div>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            {state === 'idle' && 'Click Start Recording to begin'}
            {state === 'recording' && 'Recording... Speak your service log'}
            {state === 'transcribing' && 'Processing transcript...'}
            {state === 'reviewing' && 'Review and edit your progress note'}
            {state === 'saving' && 'Saving...'}
          </p>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Error Display */}
          {error && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
              <p className="text-red-800 dark:text-red-400">{error}</p>
            </div>
          )}

          {/* Recording State */}
          {state === 'idle' && (
            <div className="flex flex-col items-center justify-center py-12">
              <button
                onClick={startRecording}
                className="w-24 h-24 bg-red-500 hover:bg-red-600 rounded-full flex items-center justify-center text-white text-4xl transition-colors shadow-lg"
              >
                🎤
              </button>
              <p className="text-gray-600 dark:text-gray-400 mt-4">
                Click to start recording
              </p>
            </div>
          )}

          {state === 'recording' && (
            <div className="flex flex-col items-center justify-center py-12">
              <div className="w-24 h-24 bg-red-500 rounded-full flex items-center justify-center text-white text-4xl animate-pulse">
                🎤
              </div>
              <p className="text-gray-900 dark:text-white font-medium mt-4">
                Recording in progress...
              </p>
              <button
                onClick={stopRecording}
                className="mt-6 px-6 py-3 bg-gray-800 dark:bg-gray-200 text-white dark:text-gray-900 rounded-lg hover:bg-gray-900 dark:hover:bg-gray-300 transition-colors"
              >
                Stop Recording
              </button>

              {/* Live Transcript */}
              {transcript && (
                <div className="mt-6 w-full bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4 max-h-40 overflow-y-auto">
                  <p className="text-sm text-gray-700 dark:text-gray-300">{transcript}</p>
                </div>
              )}
            </div>
          )}

          {state === 'transcribing' && (
            <div className="flex flex-col items-center justify-center py-12">
              <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary-500"></div>
              <p className="text-gray-600 dark:text-gray-400 mt-4">
                Generating progress note...
              </p>
            </div>
          )}

          {/* Review State */}
          {state === 'reviewing' && editedDarpNote && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Transcript Column */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-gray-900 dark:text-white">
                    Transcript
                  </h3>
                  <button
                    onClick={handleRegenerate}
                    className="px-3 py-1 text-sm bg-purple-500 text-white rounded hover:bg-purple-600 flex items-center space-x-1"
                  >
                    <span>✨</span>
                    <span>Regenerate</span>
                  </button>
                </div>
                <textarea
                  value={editedTranscript}
                  onChange={(e) => setEditedTranscript(e.target.value)}
                  rows={20}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm font-mono"
                />
              </div>

              {/* DARP Note Column */}
              <div className="space-y-3">
                <h3 className="font-semibold text-gray-900 dark:text-white">
                  DARP Note
                </h3>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase mb-1">
                      Description
                    </label>
                    <textarea
                      value={editedDarpNote.description}
                      onChange={(e) => setEditedDarpNote({ ...editedDarpNote, description: e.target.value })}
                      rows={4}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase mb-1">
                      Assessment
                    </label>
                    <textarea
                      value={editedDarpNote.assessment}
                      onChange={(e) => setEditedDarpNote({ ...editedDarpNote, assessment: e.target.value })}
                      rows={4}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase mb-1">
                      Response
                    </label>
                    <textarea
                      value={editedDarpNote.response}
                      onChange={(e) => setEditedDarpNote({ ...editedDarpNote, response: e.target.value })}
                      rows={4}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase mb-1">
                      Plan
                    </label>
                    <textarea
                      value={editedDarpNote.plan}
                      onChange={(e) => setEditedDarpNote({ ...editedDarpNote, plan: e.target.value })}
                      rows={4}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        {state === 'reviewing' && (
          <div className="p-6 border-t border-gray-200 dark:border-gray-700 flex justify-between">
            <button
              onClick={handleCancel}
              className="px-6 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              className="px-6 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors"
            >
              Save Progress Note
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
