'use client';

import type { SetStateAction } from 'react';
import { Timer } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import type { AssessmentDifficulty, AssessmentFormData } from '../_types';

interface AssessmentMetadataCardProps {
  formData: AssessmentFormData;
  onChange: (updater: SetStateAction<AssessmentFormData>) => void;
  onAutoSlug: () => void;
}

export function AssessmentMetadataCard({
  formData,
  onChange,
  onAutoSlug,
}: AssessmentMetadataCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base font-bold flex items-center gap-2">
          <Timer className="size-4 text-emerald-500" />
          General Information & Target Company
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground">Target Company *</Label>
            <Input
              placeholder="e.g. Amazon, Google, Uber"
              value={formData.company}
              onChange={(e) => onChange((prev) => ({ ...prev, company: e.target.value }))}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground">Target Role *</Label>
            <Input
              placeholder="e.g. SDE-1 Campus & Off-Campus"
              value={formData.role}
              onChange={(e) => onChange((prev) => ({ ...prev, role: e.target.value }))}
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground">Assessment Title *</Label>
            <Input
              placeholder="e.g. Amazon SDE-1 Online Assessment Simulation"
              value={formData.title}
              onChange={(e) => onChange((prev) => ({ ...prev, title: e.target.value }))}
              required
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-semibold text-foreground">URL Slug *</Label>
              <button
                type="button"
                onClick={onAutoSlug}
                className="text-2xs text-emerald-600 dark:text-emerald-400 hover:underline font-mono"
              >
                Generate Slug
              </button>
            </div>
            <Input
              placeholder="e.g. amazon-sde1-oa"
              value={formData.slug}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, slug: e.target.value.toLowerCase() }))
              }
              required
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-semibold text-foreground">Brief Description</Label>
          <Textarea
            rows={2}
            placeholder="Candidate-facing briefing explaining what topics and formats this OA tests..."
            value={formData.description}
            onChange={(e) => onChange((prev) => ({ ...prev, description: e.target.value }))}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 pt-2">
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground">Duration (Minutes)</Label>
            <Input
              type="number"
              min={10}
              max={300}
              value={formData.durationMinutes}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, durationMinutes: Number(e.target.value) }))
              }
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground">Passing Score (%)</Label>
            <Input
              type="number"
              min={10}
              max={100}
              value={formData.passingScore}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, passingScore: Number(e.target.value) }))
              }
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground">Difficulty</Label>
            <select
              value={formData.difficulty}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  difficulty: e.target.value as AssessmentDifficulty,
                }))
              }
              className="w-full h-10 rounded-lg bg-surface-sunken px-3 text-sm text-foreground outline-none border border-border"
            >
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>
          </div>

          <div className="flex flex-col justify-center space-y-2 pt-4 sm:pt-0">
            <div className="flex items-center space-x-2">
              <Switch
                id="pro-toggle"
                checked={formData.isProOnly}
                onCheckedChange={(checked) => onChange((prev) => ({ ...prev, isProOnly: checked }))}
              />
              <Label htmlFor="pro-toggle" className="text-xs font-semibold cursor-pointer">
                Pro Tier Only
              </Label>
            </div>
            <span className="text-2xs text-muted-foreground">
              {formData.isProOnly ? 'Locked for Free users' : 'Available on Free tier'}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
