'use client';

import type { SetStateAction } from 'react';
import { BookOpen, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import type { AssessmentFormData } from '../_types';

interface CompanyInstructionsCardProps {
  instructions: string[];
  onAddInstruction: () => void;
  onRemoveInstruction: (idx: number) => void;
  onChangeForm: (updater: SetStateAction<AssessmentFormData>) => void;
}

export function CompanyInstructionsCard({
  instructions,
  onAddInstruction,
  onRemoveInstruction,
  onChangeForm,
}: CompanyInstructionsCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <CardTitle className="text-base font-bold flex items-center gap-2">
          <BookOpen className="size-4 text-emerald-500" />
          Company Test Rules & Proctoring Notes
        </CardTitle>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onAddInstruction}
          className="h-8 text-xs font-semibold"
        >
          <Plus className="size-3.5 mr-1" />
          Add Rule
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        {instructions.map((instruction, idx) => (
          <div key={idx} className="flex items-center gap-2">
            <span className="text-xs font-mono text-muted-foreground w-6 shrink-0">{idx + 1}.</span>
            <Input
              value={instruction}
              onChange={(e) => {
                const updated = [...instructions];
                updated[idx] = e.target.value;
                onChangeForm((prev) => ({ ...prev, companyInstructions: updated }));
              }}
              className="text-xs"
            />
            <button
              type="button"
              onClick={() => onRemoveInstruction(idx)}
              className="p-1.5 text-muted-foreground hover:text-destructive transition-colors"
            >
              <Trash2 className="size-4" />
            </button>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
