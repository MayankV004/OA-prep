import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useProctoringTelemetry } from '@/app/(app)/oa/[slug]/test/_hooks/useProctoringTelemetry';

describe('useProctoringTelemetry hook', () => {
  it('tracks biometric violation branches, occluded face alert, and camera disable state', () => {
    const { result } = renderHook(() => useProctoringTelemetry());

    act(() => {
      result.current.handleProctorViolation({
        type: 'prohibited_object_detected',
        details: 'cell phone',
      });
    });
    expect(result.current.proctorWarning).toContain('cell phone');

    act(() => {
      result.current.handleProctorViolation({
        type: 'no_face_detected',
        details: 'Face occluded by hand',
      });
    });
    expect(result.current.telemetryPayload.faceAbsenceCount).toBe(1);
    expect(result.current.proctorWarning).toContain('covered or occluded');

    act(() => {
      result.current.handleProctorViolation({
        type: 'multiple_faces',
        details: '2 faces detected',
      });
      result.current.handleProctorViolation({
        type: 'camera_disabled',
        details: 'Stream ended',
      });
    });

    expect(result.current.telemetryPayload.multipleFacesCount).toBe(1);
    expect(result.current.telemetryPayload.cameraEnabled).toBe(false);
    expect(result.current.telemetryPayload.timeline).toHaveLength(4);
  });

  it('tracks blocked pastes and keystrokes cleanly', () => {
    const { result } = renderHook(() => useProctoringTelemetry());

    act(() => {
      result.current.recordKeystroke();
      result.current.recordKeystroke();
      result.current.recordBlockedPaste('Paste reverted', 'Clipboard Locked');
    });

    expect(result.current.telemetryPayload.keystrokesCount).toBe(2);
    expect(result.current.telemetryPayload.pasteAttemptsBlocked).toBe(1);
    expect(result.current.proctorWarning).toBe('Clipboard Locked');
  });
});
