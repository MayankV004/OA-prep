'use client';

import { useCallback, useEffect, useReducer, useRef } from 'react';
import type { ProctorViolationEvent } from '@/components/oa/ProctorCameraPip';
import type { ProctorTelemetryPayload, TelemetryEvent } from '../_types';

interface ProctoringState {
  tabSwitchCount: number;
  timeAwaySeconds: number;
  pasteCount: number;
  largePasteDetected: boolean;
  pasteAttemptsBlocked: number;
  cameraEnabled: boolean;
  micEnabled: boolean;
  faceAbsenceCount: number;
  multipleFacesCount: number;
  gazeDivertedCount: number;
  voiceInterruptionCount: number;
  keystrokesCount: number;
  timeline: TelemetryEvent[];
  proctorWarning: string | null;
}

type ProctoringAction =
  | { type: 'TAB_HIDDEN' }
  | { type: 'ADD_TIME_AWAY'; seconds: number }
  | { type: 'KEYSTROKE' }
  | { type: 'PASTE_BLOCKED'; details: string; warning: string }
  | { type: 'VIOLATION'; event: ProctorViolationEvent }
  | { type: 'MEDIA_STATE'; camera: boolean; mic: boolean }
  | { type: 'SET_WARNING'; message: string | null };

const INITIAL_STATE: ProctoringState = {
  tabSwitchCount: 0,
  timeAwaySeconds: 0,
  pasteCount: 0,
  largePasteDetected: false,
  pasteAttemptsBlocked: 0,
  cameraEnabled: true,
  micEnabled: true,
  faceAbsenceCount: 0,
  multipleFacesCount: 0,
  gazeDivertedCount: 0,
  voiceInterruptionCount: 0,
  keystrokesCount: 0,
  timeline: [],
  proctorWarning: null,
};

function proctoringReducer(state: ProctoringState, action: ProctoringAction): ProctoringState {
  switch (action.type) {
    case 'TAB_HIDDEN':
      return {
        ...state,
        tabSwitchCount: state.tabSwitchCount + 1,
        timeline: [
          ...state.timeline,
          {
            timestamp: new Date(),
            type: 'tab_switch',
            details: 'Browser tab lost focus / switched window',
          },
        ],
        proctorWarning:
          'Proctor Alert: Tab switch detected. This event is logged in your integrity audit.',
      };

    case 'ADD_TIME_AWAY':
      return {
        ...state,
        timeAwaySeconds: state.timeAwaySeconds + action.seconds,
      };

    case 'KEYSTROKE':
      return {
        ...state,
        keystrokesCount: state.keystrokesCount + 1,
      };

    case 'PASTE_BLOCKED':
      return {
        ...state,
        pasteAttemptsBlocked: state.pasteAttemptsBlocked + 1,
        timeline: [
          ...state.timeline,
          {
            timestamp: new Date(),
            type: 'attempted_paste_blocked',
            details: action.details,
          },
        ],
        proctorWarning: action.warning,
      };

    case 'MEDIA_STATE':
      return {
        ...state,
        cameraEnabled: action.camera,
        micEnabled: action.mic,
      };

    case 'SET_WARNING':
      return {
        ...state,
        proctorWarning: action.message,
      };

    case 'VIOLATION': {
      const { event } = action;
      const nextTimeline = [
        ...state.timeline,
        {
          timestamp: new Date(),
          type: event.type,
          details: event.details,
        },
      ];

      if (event.type === 'prohibited_object_detected') {
        return {
          ...state,
          timeline: nextTimeline,
          proctorWarning: `Proctor Alert: Prohibited device detected (${event.details})! Remove it immediately.`,
        };
      }
      if (event.type === 'no_face_detected') {
        const lower = event.details.toLowerCase();
        const isCovered = lower.includes('cover') || lower.includes('occlud');
        return {
          ...state,
          faceAbsenceCount: state.faceAbsenceCount + 1,
          timeline: nextTimeline,
          proctorWarning: isCovered
            ? 'Proctor Alert: Face is covered or occluded! Keep your face uncovered and fully visible.'
            : 'Proctor Alert: Face not detected. Please remain facing the webcam.',
        };
      }
      if (event.type === 'multiple_faces') {
        return {
          ...state,
          multipleFacesCount: state.multipleFacesCount + 1,
          timeline: nextTimeline,
          proctorWarning: 'Proctor Alert: Multiple people detected in camera feed.',
        };
      }
      if (event.type === 'gaze_diverted') {
        return {
          ...state,
          gazeDivertedCount: state.gazeDivertedCount + 1,
          timeline: nextTimeline,
          proctorWarning:
            'Proctor Alert: Eye gaze away from screen. Maintain focus on the assessment.',
        };
      }
      if (event.type === 'voice_detected') {
        return {
          ...state,
          voiceInterruptionCount: state.voiceInterruptionCount + 1,
          timeline: nextTimeline,
          proctorWarning:
            'Proctor Alert: Voice or speech detected. Assessment must be completed in silence.',
        };
      }
      if (event.type === 'camera_disabled') {
        return {
          ...state,
          cameraEnabled: false,
          timeline: nextTimeline,
          proctorWarning: 'Proctor Warning: Webcam stream is disconnected or unverified.',
        };
      }
      return { ...state, timeline: nextTimeline };
    }
  }
}

export function useProctoringTelemetry() {
  const [state, dispatch] = useReducer(proctoringReducer, INITIAL_STATE);
  const blurTimeRef = useRef<number | null>(null);

  // Track window/tab focus changes
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        blurTimeRef.current = Date.now();
        dispatch({ type: 'TAB_HIDDEN' });
      } else if (blurTimeRef.current) {
        const awayDurationSecs = Math.round((Date.now() - blurTimeRef.current) / 1000);
        dispatch({ type: 'ADD_TIME_AWAY', seconds: awayDurationSecs });
        blurTimeRef.current = null;
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  // Auto-dismiss proctor warning banner after 6 seconds
  useEffect(() => {
    if (!state.proctorWarning) return;
    const timeout = setTimeout(() => dispatch({ type: 'SET_WARNING', message: null }), 6000);
    return () => clearTimeout(timeout);
  }, [state.proctorWarning]);

  const recordKeystroke = useCallback(() => {
    dispatch({ type: 'KEYSTROKE' });
  }, []);

  const recordBlockedPaste = useCallback((details: string, warning: string) => {
    dispatch({ type: 'PASTE_BLOCKED', details, warning });
  }, []);

  const handleProctorViolation = useCallback((event: ProctorViolationEvent) => {
    dispatch({ type: 'VIOLATION', event });
  }, []);

  const handleMediaStateChange = useCallback(
    ({ camera, mic }: { camera: boolean; mic: boolean }) => {
      dispatch({ type: 'MEDIA_STATE', camera, mic });
    },
    []
  );

  const setProctorWarning = useCallback((message: string | null) => {
    dispatch({ type: 'SET_WARNING', message });
  }, []);

  const telemetryPayload: ProctorTelemetryPayload = {
    tabSwitchCount: state.tabSwitchCount,
    timeAwaySeconds: state.timeAwaySeconds,
    pasteCount: 0,
    largePasteDetected: false,
    pasteAttemptsBlocked: state.pasteAttemptsBlocked,
    keystrokesCount: state.keystrokesCount,
    cameraEnabled: state.cameraEnabled,
    micEnabled: state.micEnabled,
    faceAbsenceCount: state.faceAbsenceCount,
    multipleFacesCount: state.multipleFacesCount,
    gazeDivertedCount: state.gazeDivertedCount,
    voiceInterruptionCount: state.voiceInterruptionCount,
    timeline: state.timeline,
  };

  return {
    tabSwitchCount: state.tabSwitchCount,
    largePasteDetected: state.largePasteDetected,
    proctorWarning: state.proctorWarning,
    telemetryPayload,
    recordKeystroke,
    recordBlockedPaste,
    handleProctorViolation,
    handleMediaStateChange,
    setProctorWarning,
  };
}
