# Enterprise Dual-Engine Neural Proctoring Architecture

> Specification for BigO's client-side multimodal exam proctoring, neural biometric tracking, computer vision anti-cheat heuristics, acoustic monitoring, and behavioral forensic analysis.

---

## 1. Architectural Overview

BigO runs biometric and object-detection proctoring **client-side inside the browser** using TensorFlow.js and the Web Audio API (`components/oa/ProctorCameraPip.tsx` and `lib/proctor/`), keeping continuous webcam video off backend servers.

> **Interactive Diagram**: Explore the local pipeline diagram at [docs/diagrams/proctoring-pipeline.html](./diagrams/proctoring-pipeline.html).

```
                               ┌────────────────────────────────────────────────┐
                               │             Webcam Video Stream                │
                               │          (Camera Feed via getUserMedia)        │
                               └───────────────────────┬────────────────────────┘
                                                       │
                               ┌───────────────────────▼────────────────────────┐
                               │       Detection Loops in ProctorCameraPip      │
                               └───────────┬────────────────────────┬───────────┘
                                           │                        │
               ┌───────────────────────────▼───────────┐            │
               │        Fast Biometrics Loop           │            │
               │            (Every 180ms)              │            │
               │  Google BlazeFace (TFJS WebGL/CPU)    │            │
               │  - Face Presence & Count              │            │
               │  - 6 Facial Landmarks                 │            │
               │  - Geometric Head Pose (Yaw / Pitch)  │            │
               │  - Boundary Containment (70% Rule)    │            │
               │  - Skin-Mass Occlusion Check          │            │
               └───────────────────┬───────────────────┘            │
                                   │                                │
                                   │ [faceStatus === 'verified']    │
                                   │                                │
                                   │            ┌───────────────────▼───────────┐
                                   │            │     Throttled Object Loop     │
                                   │            │         (Every 450ms)         │
                                   │            │  COCO-SSD lite_mobilenet_v2   │
                                   │            │  - cell phone / remote        │
                                   │            │  - book                       │
                                   │            │  - person (>= 2)              │
                                   │            │  - laptop / tv                │
                                   │            │  (+ Optical 160x120 Fallback) │
                                   │            └───────────────────┬───────────┘
                                   │                                │
                                   ├────────────────────────────────┘
                                   │
               ┌───────────────────▼────────────────────────────────────────────┐
               │            Event Debounce & Telemetry Fusion                   │
               │  - Strict Face-Presence Guard on Device Checks                 │
               │  - Head/Collar Spatial Exclusion Zone                          │
               │  - Violation Cooldowns & HUD Banner Debounce                   │
               │  - 250ms Web Audio RMS Speech Detector                         │
               │  - Page Visibility / Fullscreen / Clipboard Lockdown           │
               └───────────┬────────────────────────────────────────┬───────────┘
                           │                                        │
             ┌─────────────▼───────────────┐          ┌─────────────▼───────────────┐
             │       Interactive HUD       │          │   Submission & Forensics    │
             │   - SVG Landmark Overlay    │          │   - Chronological Timeline  │
             │   - Framing Percentage Bar  │          │   - Weighted Cheating Risk  │
             │   - Acoustic Volume Meter   │          │   - Groq / HF / Fallback    │
             └─────────────────────────────┘          └─────────────────────────────┘
```

---

## 2. Dual-Loop Execution Pipeline

### 2.1 Fast Biometrics Loop (180ms Interval)
- **Engine**: `@tensorflow-models/blazeface` via `detectNeuralFace()` in `lib/proctor/vision/neural-face-detector.ts`.
- **Target**: Candidate presence, face count (filtering confidence $\ge 0.45$), boundary containment percentage, skin occlusion heuristic, and 6-landmark head pose ratios.
- **Tensor Handling**: Calls `blazeFaceModel.estimateFaces(input, false)` (`returnTensors: false`) directly without wrapping calls in `tf.tidy()`.

### 2.2 Throttled Object Loop (450ms Interval)
- **Engine**: `@tensorflow-models/coco-ssd` (`base: 'lite_mobilenet_v2'`) via `detectNeuralDevices()` in `lib/proctor/vision/neural-device-detector.ts`.
- **Target**: Unauthorized hardware/materials (`cell phone`, `remote`, `book`, `person >= 2`, `laptop`, `tv`).
- **Fallback**: When neural models are unavailable or fall back to optical heuristics, runs `detectOpticalPhone()` (`lib/proctor/vision/device-analyzer.ts`) over a `160x120` 2D canvas.

---

## 3. Computer Vision Engines & Algorithms

### 3.1 Google BlazeFace Facial Biometrics (`lib/proctor/vision/neural-face-detector.ts`)

Produces 6 facial keypoints: right eye, left eye, nose tip, mouth center, right ear tragus, and left ear tragus.

#### Head Yaw & Pitch Geometric Pose Estimation
$$\text{midEyeX} = \frac{x_{\text{rightEye}} + x_{\text{leftEye}}}{2}, \quad \text{midEyeY} = \frac{y_{\text{rightEye}} + y_{\text{leftEye}}}{2}$$
$$\text{eyeDist} = \max\left(1, \sqrt{(x_{\text{leftEye}} - x_{\text{rightEye}})^2 + (y_{\text{leftEye}} - y_{\text{rightEye}})^2}\right)$$
$$\text{headYawRatio} = \frac{x_{\text{nose}} - \text{midEyeX}}{\text{eyeDist}}, \quad \text{headPitchRatio} = \frac{y_{\text{nose}} - \text{midEyeY}}{\text{eyeDist}}$$

- **Diverted Gaze Condition**: $|\text{headYawRatio}| > 0.46$ or $\text{headPitchRatio} > 0.88$ or $\text{headPitchRatio} < 0.12$.
- **Boundary Containment**: Marks `faceStatus = 'partial'` when visible face box area `< 70%` (or tiny face `boxHeight < frameHeight * 0.12`, capping containment at `40%`).
- **Occlusion Heuristic**: If zero faces are found while `skinPixelCount > 45`, classifies `faceStatus = 'partial'` with `isOccluded = true` (`inScreenPercent: 20`).

### 3.2 COCO-SSD Prohibited Device Detection (`lib/proctor/vision/neural-device-detector.ts`)

Evaluates predictions above minimum detection threshold `0.20` (`maxNumBoxes = 10`) with class-specific activation cutoffs:
- `cell phone` (or label containing `phone`): confidence $\ge 0.32$
- `remote`: confidence $\ge 0.42$ (mapped to `cell phone` alert)
- `book`: confidence $\ge 0.40$
- `person`: confidence $\ge 0.50$, flagged when `personCount >= 2`
- `laptop` / `tv`: confidence $\ge 0.50$ (recorded in detected objects)

### 3.3 Spatial Multi-Zone Optical Fallback (`lib/proctor/vision/device-analyzer.ts`)

Runs over a `160x120` canvas context when a verified candidate box (`boxWidth > 12`, `boxHeight > 12`) is present:
- **Head/Torso Exclusion Box**:
  - Horizontal: `centroidX ± max(18, boxWidth * 0.75)`
  - Vertical: `centroidY - boxHeight * 0.95` to `centroidY + boxHeight * 0.85`
- **Multi-Zone Partitioning**: Scans left (`px < headLeft`), right (`px > headRight`), and lower (`py > headBottom`) zones for non-skin bright screen (`Y >= 155`) or dark body (`Y <= 82`) pixel clusters (`count >= 22`, width `10–68`, height `20–92`, elevated `minY <= 90`).
- **Actual Geometry Thresholds**: `aspect` (`H/W` or `W/H`) in **`[1.25, 3.1]`** and fill `density >= 0.20` (`zone.count / ((W/2)*(H/2))`). *(Note: the legacy file JSDoc mentions `1.25–2.6` and `>35%`, while the executed code enforces `1.25–3.1` and `>= 0.20`).*

---

## 4. Edge Case Guards & Stability

| Challenge | Solution Implemented |
| --- | --- |
| **Empty-frame false phone alerts** | Device inference is gated on active candidate verification (`faceStatus === 'verified'`). |
| **Eyeglasses / dark hair false alerts** | Head/collar exclusion zone (`0.75 * boxWidth`, `-0.95/+0.85 * boxHeight`) masks the candidate silhouette during optical fallback. |
| **React Strict Mode duplicate loads** | `initNeuralFaceModel()` and `initNeuralDeviceModel()` share cached singleton promises (`facePromise` / `cocoPromise`). |
| **Speech/violation alert flooding** | `shouldTriggerViolation()` throttles repeated violations (e.g. `15,000ms` cooldown on `voice_detected`), and `app/(app)/oa/[slug]/test/page.tsx` auto-dismisses the warning banner after `6,000ms`. |

---

## 5. Acoustic & Environmental Audio Analysis (`lib/proctor/audio/acoustic-analyzer.ts`)

- Uses a Web Audio API `AnalyserNode` (`fftSize = 256`) and computes `normalizedVolume` ($0\text{--}100\%$) from frequency bins via `computeRmsVolume()`.
- `ProctorCameraPip.tsx` polls every **`250ms`**: when `normalizedVolume > 28` persists across **`5` consecutive cycles** (~1.25 seconds), it dispatches a `voice_detected` event (gated by a `15s` cooldown).

---

## 6. Evidence Storage & Current Exam Scope (`lib/proctor/storage.ts`)

- `lib/proctor/storage.ts` implements `uploadProctorSnapshot()` with native Node `crypto` AWS SigV4 `PUT` requests targeting Cloudflare R2 (`CLOUDFLARE_R2_ACCOUNT_ID`, `CLOUDFLARE_R2_ACCESS_KEY_ID`, `CLOUDFLARE_R2_SECRET_ACCESS_KEY`, `CLOUDFLARE_R2_BUCKET_NAME`, `CLOUDFLARE_R2_PUBLIC_URL`), falling back to data URIs when R2 credentials are unset.
- **Current wiring note**: In the live exam component (`app/(app)/oa/[slug]/test/page.tsx`), telemetry violation callbacks record timestamps and details into `telemetryTimeline`, but do not currently invoke `uploadProctorSnapshot()` to push violation frames to R2 automatically.

---

## 7. Automated Behavioral Forensic Analysis (`lib/proctor/activity-analyzer.ts`)

### 7.1 Provider Chain
`generateActivityAnalysis()` sends session telemetry summaries through `lib/proctor/llm-client.ts`:
- Calls **Groq** (`GROQ_API_KEY`, default model `llama-3.3-70b-versatile`) first; **`else if`** `GROQ_API_KEY` is absent and `HUGGINGFACE_API_KEY` is set, calls **Hugging Face** (`mistralai/Mistral-7B-Instruct-v0.3`); otherwise immediately invokes the deterministic generator (`deterministic-fallback.ts`). *(Note: because it uses `else if`, Hugging Face runs when `GROQ_API_KEY` is omitted rather than as a post-failure fallback for Groq).*

### 7.2 Exact Cheating Risk Score Formula (`app/api/oa/assessments/[slug]/submit/route.ts`)

Computed server-side on assessment submission:

$$\text{penalty} = 12 \cdot \text{tabSwitchCount} + \text{round}(0.4 \cdot \text{timeAwaySeconds}) + 10 \cdot \text{pasteAttemptsBlocked} + \text{pastePenalty} + 15 \cdot \text{faceAbsenceCount} + 25 \cdot \text{multipleFacesCount} + 8 \cdot \text{gazeDivertedCount} + 8 \cdot \text{voiceInterruptionCount} + (25 \text{ if } \neg\text{cameraEnabled})$$

where:
$$\text{pastePenalty} = \begin{cases} 35 & \text{if } \text{largePasteDetected} \\ \max(0, \text{pasteCount} - 2) \times 8 & \text{otherwise} \end{cases}$$

$$\text{cheatingRiskPercentage} = \min(100, \, \max(0, \, \text{round}(\text{penalty})))$$

### 7.3 Integrity Verdict Thresholds
- **`clean`**: `cheatingRiskPercentage < 15`
- **`suspicious`**: `15 <= cheatingRiskPercentage < 45`
- **`flagged`**: `cheatingRiskPercentage >= 45`

---

## 8. Browser Containment Measures (`app/(app)/oa/[slug]/test/page.tsx`)

- **Fullscreen & Focus**: Prompts HTML5 Fullscreen entry and tracks `visibilitychange` events to count `tabSwitchCount` and accumulate `timeAwaySeconds`.
- **Clipboard Restriction**: Intercepts paste attempts in Monaco (`pasteAttemptsBlocked`), unless `NEXT_PUBLIC_ALLOW_COPY_PASTE === 'true'`.
- **Resilient Code Autosave**: Saves per-problem/per-language editor drafts locally under `oa_draft_<slug>_<problemId>_<language>`.
