'use client';

import { useCallback, useMemo, useRef, useState, type SetStateAction } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { adminApi } from '@/lib/api/admin';
import { adminQueries } from '@/lib/queries/admin';
import {
  downloadTextFile,
  formatTestCasesToText,
  parseTestCasesFromText,
} from '@/lib/cp/testcaseParser';
import {
  CP_STARTER_TEMPLATES,
  DEFAULT_ASSESSMENT_FORM,
  type AssessmentFormData,
  type AssessmentLanguage,
  type AssessmentProblemForm,
  type ExistingAssessmentResponse,
  type TestCase,
} from '../_types';

export function useAssessmentEditor(id: string) {
  const router = useRouter();
  const isNew = id === 'new';

  const [draftForm, setDraftForm] = useState<AssessmentFormData | null>(null);
  const [activeProblemIdx, setActiveProblemIdx] = useState(0);
  const [activeLangTab, setActiveLangTab] = useState<AssessmentLanguage>('cpp');
  const [testSuiteMode, setTestSuiteMode] = useState<'cards' | 'raw_txt'>('cards');
  const [rawTxtInput, setRawTxtInput] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: existingData, isLoading } = useQuery(
    adminQueries.assessmentDetail<ExistingAssessmentResponse>(id, !isNew)
  );

  const initialFormData = useMemo<AssessmentFormData>(() => {
    if (!existingData?.assessment) return DEFAULT_ASSESSMENT_FORM;
    const a = existingData.assessment;
    return {
      title: a.title || '',
      slug: a.slug || '',
      company: a.company || '',
      role: a.role || '',
      description: a.description || '',
      durationMinutes: a.durationMinutes || 60,
      passingScore: a.passingScore || 70,
      isProOnly: Boolean(a.isProOnly),
      difficulty: a.difficulty || 'Medium',
      companyInstructions: a.companyInstructions?.length ? a.companyInstructions : [],
      problems: a.problems?.length ? a.problems : [],
    };
  }, [existingData]);

  const formData = draftForm ?? initialFormData;

  const setFormData = useCallback(
    (updater: SetStateAction<AssessmentFormData>) => {
      setDraftForm((prev) => {
        const current = prev ?? initialFormData;
        return typeof updater === 'function' ? updater(current) : updater;
      });
    },
    [initialFormData]
  );

  const selectProblem = (idx: number, problemsList = formData.problems) => {
    setActiveProblemIdx(idx);
    const target = problemsList[idx];
    if (target && testSuiteMode === 'raw_txt') {
      setRawTxtInput(formatTestCasesToText(target.testCases));
    }
  };

  const saveMutation = useMutation({
    mutationFn: (payload: AssessmentFormData) => adminApi.saveAssessment(isNew ? null : id, payload),
    onSuccess: () => {
      toast.success(isNew ? 'Company OA created successfully!' : 'Company OA updated successfully!');
      router.push('/admin/content/assessments');
    },
    onError: (err: Error) => {
      toast.error('Failed to save assessment', { description: err.message });
    },
  });

  const handleAutoSlug = () => {
    if (!formData.company && !formData.title) return;
    const base = `${formData.company}-${formData.title}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    setFormData((prev) => ({ ...prev, slug: base }));
  };

  const handleAddInstruction = () => {
    setFormData((prev) => ({
      ...prev,
      companyInstructions: [
        ...prev.companyInstructions,
        'New assessment instruction or proctoring guideline.',
      ],
    }));
  };

  const handleRemoveInstruction = (idx: number) => {
    setFormData((prev) => ({
      ...prev,
      companyInstructions: prev.companyInstructions.filter((_, i) => i !== idx),
    }));
  };

  const handleAddProblem = () => {
    const newProb: AssessmentProblemForm = {
      id: `p-${Date.now()}`,
      title: 'New Problem Title',
      description: '### Problem Description\n\nGiven an array of integers...',
      difficulty: 'Medium',
      score: 50,
      patternTag: 'sliding-window',
      starterCode: {
        cpp: '#include <iostream>\nusing namespace std;\n\nint main() {\n    return 0;\n}',
        python: 'import sys\n\ndef solve():\n    pass\n\nif __name__ == "__main__":\n    solve()',
        java: 'import java.util.*;\n\npublic class Solution {\n    public static void main(String[] args) {\n    }\n}',
      },
      testCases: [
        {
          input: '5\n1 2 3 4 5',
          expectedOutput: '15',
          isHidden: false,
          explanation: 'Sample visible testcase',
        },
        {
          input: '3\n10 20 30',
          expectedOutput: '60',
          isHidden: true,
          explanation: 'Hidden boundary testcase',
        },
      ],
    };
    const nextProblems = [...formData.problems, newProb];
    setFormData((prev) => ({ ...prev, problems: nextProblems }));
    selectProblem(formData.problems.length, nextProblems);
  };

  const handleRemoveProblem = (idx: number) => {
    if (formData.problems.length <= 1) {
      toast.error('An assessment must have at least one question.');
      return;
    }
    const nextProblems = formData.problems.filter((_, i) => i !== idx);
    setFormData((prev) => ({ ...prev, problems: nextProblems }));
    selectProblem(Math.max(0, idx - 1), nextProblems);
  };

  const currentProblem = formData.problems[activeProblemIdx];

  const updateCurrentProblem = (partial: Partial<AssessmentProblemForm>) => {
    setFormData((prev) => {
      const nextProblems = [...prev.problems];
      nextProblems[activeProblemIdx] = {
        ...nextProblems[activeProblemIdx],
        ...partial,
      };
      return { ...prev, problems: nextProblems };
    });
  };

  const handleAddTestCase = () => {
    if (!currentProblem) return;
    const newTestCase: TestCase = {
      input: '',
      expectedOutput: '',
      isHidden: true,
      explanation: '',
    };
    updateCurrentProblem({
      testCases: [...currentProblem.testCases, newTestCase],
    });
  };

  const handleRemoveTestCase = (tcIdx: number) => {
    if (!currentProblem) return;
    updateCurrentProblem({
      testCases: currentProblem.testCases.filter((_, i) => i !== tcIdx),
    });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !currentProblem) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result;
      if (typeof text !== 'string' || !text) return;
      const { cases, warnings } = parseTestCasesFromText(text);
      if (cases.length === 0) {
        toast.error('Could not parse any test cases from file.', {
          description:
            warnings.join('; ') ||
            'Please use standard CP format: === CASE 1 ===, --- INPUT ---, --- OUTPUT ---',
        });
        return;
      }
      updateCurrentProblem({ testCases: cases });
      setRawTxtInput(text);
      const samples = cases.filter((c) => !c.isHidden).length;
      const hidden = cases.length - samples;
      toast.success(`Imported ${cases.length} test cases from "${file.name}"!`, {
        description: `${samples} visible samples, ${hidden} hidden evaluation tests.`,
      });
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsText(file);
  };

  const handleDownloadTxt = () => {
    if (!currentProblem || currentProblem.testCases.length === 0) {
      toast.error('No test cases to export.');
      return;
    }
    const text = formatTestCasesToText(currentProblem.testCases);
    const slug = formData.slug || 'problem';
    downloadTextFile(text, `${slug}_problem_${activeProblemIdx + 1}_testcases.txt`);
    toast.success('Test suite exported as .txt file!');
  };

  const handleSyncRawTxt = () => {
    if (!currentProblem) return;
    const { cases, warnings } = parseTestCasesFromText(rawTxtInput);
    if (cases.length === 0) {
      toast.error('Failed to parse test cases from text.', {
        description:
          warnings.join('; ') || 'Ensure === CASE 1 ===, --- INPUT ---, --- OUTPUT --- are used.',
      });
      return;
    }
    updateCurrentProblem({ testCases: cases });
    const samples = cases.filter((c) => !c.isHidden).length;
    const hidden = cases.length - samples;
    toast.success(`Synchronized ${cases.length} test cases (${samples} sample, ${hidden} hidden)!`);
  };

  const handleLoadCpTemplates = () => {
    if (!currentProblem) return;
    updateCurrentProblem({ starterCode: CP_STARTER_TEMPLATES });
    toast.success(
      'Injected CP standard I/O starter templates (cin/cout, stdin, BufferedReader)!'
    );
  };

  const switchTestSuiteMode = (mode: 'cards' | 'raw_txt') => {
    setTestSuiteMode(mode);
    if (mode === 'raw_txt' && currentProblem) {
      setRawTxtInput(formatTestCasesToText(currentProblem.testCases));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.slug || !formData.company) {
      toast.error('Please fill in Title, Slug, and Company name.');
      return;
    }
    saveMutation.mutate(formData);
  };

  return {
    isNew,
    isLoading,
    formData,
    setFormData,
    activeProblemIdx,
    activeLangTab,
    setActiveLangTab,
    testSuiteMode,
    switchTestSuiteMode,
    rawTxtInput,
    setRawTxtInput,
    fileInputRef,
    currentProblem,
    isSaving: saveMutation.isPending,
    selectProblem,
    handleAutoSlug,
    handleAddInstruction,
    handleRemoveInstruction,
    handleAddProblem,
    handleRemoveProblem,
    updateCurrentProblem,
    handleAddTestCase,
    handleRemoveTestCase,
    handleFileUpload,
    handleDownloadTxt,
    handleSyncRawTxt,
    handleLoadCpTemplates,
    handleSubmit,
  };
}
