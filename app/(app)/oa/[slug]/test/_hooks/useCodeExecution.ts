'use client';

import { useCallback, useRef, useState } from 'react';
import { toast } from 'sonner';
import { ApiError } from '@/lib/api/client';
import { oaApi } from '@/lib/api/oa';
import { logger } from '@/lib/telemetry/logger';
import type {
  AssessmentProblem,
  CodeExecutionResult,
  ExecuteCodeResponse,
  OALanguage,
} from '../_types';

interface UseCodeExecutionOptions {
  currentProblem?: AssessmentProblem;
  currentLanguage: OALanguage;
  currentCode: string;
  onWarning: (message: string | null) => void;
}

export function useCodeExecution({
  currentProblem,
  currentLanguage,
  currentCode,
  onWarning,
}: UseCodeExecutionOptions) {
  const [isRunningTests, setIsRunningTests] = useState(false);
  const [testResults, setTestResults] = useState<CodeExecutionResult[] | null>(null);
  const [compileError, setCompileError] = useState<string | null>(null);
  const [runCooldown, setRunCooldown] = useState(0);

  const [consoleTab, setConsoleTab] = useState<'tests' | 'custom'>('tests');
  const [isConsoleOpen, setIsConsoleOpen] = useState(false);
  const [customInputText, setCustomInputText] = useState('');
  const [customExecutionResult, setCustomExecutionResult] = useState<CodeExecutionResult | null>(
    null
  );
  const [isRunningCustom, setIsRunningCustom] = useState(false);
  const customFileInputRef = useRef<HTMLInputElement>(null);

  const startCooldown = useCallback((seconds: number) => {
    setRunCooldown(seconds);
    const interval = setInterval(() => {
      setRunCooldown((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, []);

  const handleRunTests = useCallback(async () => {
    if (!currentProblem || isRunningTests || runCooldown > 0) return;
    setIsRunningTests(true);
    setIsConsoleOpen(true);
    setConsoleTab('tests');
    setTestResults(null);
    setCompileError(null);

    try {
      const data = await oaApi.executeCode<ExecuteCodeResponse>({
        problemId: currentProblem.id,
        language: currentLanguage,
        code: currentCode,
        testCases: currentProblem.visibleTestCases || [],
        patternTag: currentProblem.patternTag,
        starterCode: currentProblem.starterCode?.[currentLanguage] || '',
      });

      if (data.compileError) {
        setCompileError(data.compileError);
      }

      setTestResults(data.results || []);
      startCooldown(4);
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        if (err.status === 429) {
          onWarning(err.message || 'Execution rate limit exceeded. Please wait a few seconds.');
        } else {
          onWarning(err.message || 'Code execution error occurred.');
        }
      } else {
        logger.error('Run tests error', {
          error: err instanceof Error ? err.message : String(err),
        });
        onWarning('Failed to connect to code execution service.');
      }
    } finally {
      setIsRunningTests(false);
    }
  }, [currentCode, currentLanguage, currentProblem, isRunningTests, onWarning, runCooldown, startCooldown]);

  const handleRunCustomInput = useCallback(async () => {
    if (!currentProblem || isRunningCustom || runCooldown > 0) return;
    setIsRunningCustom(true);
    setIsConsoleOpen(true);
    setConsoleTab('custom');
    setCustomExecutionResult(null);
    setCompileError(null);

    try {
      const data = await oaApi.executeCode<ExecuteCodeResponse>({
        problemId: currentProblem.id,
        language: currentLanguage,
        code: currentCode,
        customInput: customInputText,
        patternTag: currentProblem.patternTag,
        starterCode: currentProblem.starterCode?.[currentLanguage] || '',
      });

      if (data.compileError) {
        setCompileError(data.compileError);
      }

      if (data.results?.[0]) {
        setCustomExecutionResult(data.results[0]);
      }

      startCooldown(3);
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        toast.error(err.message || 'Execution error');
      } else {
        logger.error('Run custom input error', {
          error: err instanceof Error ? err.message : String(err),
        });
        toast.error('Failed to execute code with custom input.');
      }
    } finally {
      setIsRunningCustom(false);
    }
  }, [currentCode, currentLanguage, currentProblem, customInputText, isRunningCustom, runCooldown, startCooldown]);

  const handleCustomFileUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result;
      if (typeof text === 'string') {
        setCustomInputText(text);
        setIsConsoleOpen(true);
        setConsoleTab('custom');
        toast.success(`Loaded "${file.name}" into custom stdin!`);
      }
      if (customFileInputRef.current) customFileInputRef.current.value = '';
    };
    reader.readAsText(file);
  }, []);

  const resetProblemResults = useCallback(() => {
    setTestResults(null);
    setCompileError(null);
  }, []);

  return {
    isRunningTests,
    testResults,
    compileError,
    runCooldown,
    consoleTab,
    setConsoleTab,
    isConsoleOpen,
    setIsConsoleOpen,
    customInputText,
    setCustomInputText,
    customExecutionResult,
    setCustomExecutionResult,
    isRunningCustom,
    customFileInputRef,
    handleRunTests,
    handleRunCustomInput,
    handleCustomFileUpload,
    resetProblemResults,
  };
}
