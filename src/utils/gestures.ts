import type { NormalizedLandmark } from "@mediapipe/face_mesh";
import type { NormalizedLandmark as HandLandmark } from "@mediapipe/hands";

export const detectTongue = (faceLm: NormalizedLandmark[]) => {
    const upper = faceLm[13].y;
    const lower = faceLm[14].y;
    const tongue = faceLm[16].y;
    return (lower - upper) > 0.01 && (tongue - lower) > 0.01;
};

export const detectHandOnChin = (faceLm: NormalizedLandmark[], handLm: HandLandmark[]) => {
    const chin = faceLm[199];
    const tip = handLm[8]; // index finger tip

    const dx = chin.x - tip.x;
    const dy = chin.y - tip.y;

    const dist = Math.sqrt(dx * dx + dy * dy);
    return dist < 0.12;
};

export const detectOneFingerUp = (handLm: HandLandmark[]) => {
    const indexUp = handLm[8].y < handLm[7].y;
    const midDown = handLm[12].y > handLm[11].y;
    const ringDown = handLm[16].y > handLm[15].y;
    const pinkyDown = handLm[20].y > handLm[19].y;

    return indexUp && midDown && ringDown && pinkyDown;
};

export const detectHandsOnHead = (faceLm: NormalizedLandmark[], handLists: HandLandmark[][]) => {
    if (handLists.length < 2) return false;

    const foreheadY = faceLm[10].y;
    const tips = handLists.map(h => h[8].y);

    return tips.every(tip => tip < foreheadY + 0.02);
};

export const detectIdleStare = (
    faceLm: NormalizedLandmark[],
    noseXBuffer: number[],
    noseYBuffer: number[]
) => {
    if (noseXBuffer.length < 15 || noseYBuffer.length < 15) return false;

    const minX = Math.min(...noseXBuffer);
    const maxX = Math.max(...noseXBuffer);
    const minY = Math.min(...noseYBuffer);
    const maxY = Math.max(...noseYBuffer);

    const stableX = (maxX - minX) < 0.005;
    const stableY = (maxY - minY) < 0.005;

    if (!stableX || !stableY) return false;

    const leftEye = faceLm[468];
    const rightEye = faceLm[473];

    const facingForward = Math.abs(leftEye.x - rightEye.x) < 0.08;
    return facingForward;
};
