
import { Camera } from '@mediapipe/camera_utils';
import { Holistic, type NormalizedLandmark, type Results } from '@mediapipe/holistic';
import { useEffect, useRef, useState } from 'react';
import {
    detectHandOnChin,
    detectHandsOnHead,
    detectIdleStare,
    detectOneFingerUp,
    detectTongue
} from '../utils/gestures';

const COOLDOWN_FRAMES = 30;
const REQUIRED_FRAMES = 6;
const IDLE_MIN_FRAMES = 70;

export type MemeType = 'tongue_shake' | 'hand_chin' | 'head_nod' | 'one_finger_up' | 'hands_on_head' | 'rubbing_palms' | 'idle' | null;

export const useFreakDetector = (videoRef: React.RefObject<HTMLVideoElement | null>) => {
    const [activeMeme, setActiveMeme] = useState<MemeType>('idle');

    // Buffers
    const noseXBuffer = useRef<number[]>([]);
    const noseYBuffer = useRef<number[]>([]);
    const palmDistBuffer = useRef<number[]>([]);

    // State counters
    const cooldown = useRef(0);
    const gestureHold = useRef(0);
    const idleHold = useRef(0);

    const onResults = (results: Results) => {
        const faceLm = results.faceLandmarks;
        const leftHand = results.leftHandLandmarks;
        const rightHand = results.rightHandLandmarks;
        const hands = [leftHand, rightHand].filter(h => h !== undefined) as NormalizedLandmark[][];

        // Update nose buffers
        if (faceLm) {
            const nose = faceLm[1];
            noseXBuffer.current.push(nose.x);
            noseYBuffer.current.push(nose.y);
            if (noseXBuffer.current.length > 15) noseXBuffer.current.shift();
            if (noseYBuffer.current.length > 20) noseYBuffer.current.shift();
        }

        // Detect gestures
        let tongueOut = false;
        let shake = false;
        let nod = false;
        let idle = false;

        if (faceLm) {
            tongueOut = detectTongue(faceLm);

            // Shake
            if (noseXBuffer.current.length >= 15) {
                const motion = Math.max(...noseXBuffer.current) - Math.min(...noseXBuffer.current);
                shake = motion > 0.03;
            }

            // Nod
            if (noseYBuffer.current.length >= 15) {
                const motion = Math.max(...noseYBuffer.current) - Math.min(...noseYBuffer.current);
                nod = motion > 0.07;
            }

            // Idle
            if (detectIdleStare(faceLm, noseXBuffer.current, noseYBuffer.current) && hands.length === 0) {
                idleHold.current += 1;
            } else {
                idleHold.current = 0;
            }
            idle = idleHold.current >= IDLE_MIN_FRAMES;
        } else {
            idleHold.current = 0;
        }

        const tongueShake = tongueOut && shake;

        let handChin = false;
        let oneFingerUp = false;
        let handsOnHead = false;
        let rubbingPalms = false;

        if (hands.length > 0) {
            if (hands.length === 1) {
                const hl = hands[0];
                if (faceLm) {
                    handChin = detectHandOnChin(faceLm, hl);
                }
                oneFingerUp = detectOneFingerUp(hl);
            }

            if (hands.length >= 2 && faceLm) {
                handsOnHead = detectHandsOnHead(faceLm, hands);

                // Rubbing palms
                const h1 = hands[0];
                const h2 = hands[1];
                const p1 = h1[9];
                const p2 = h2[9];
                const dist = Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2));

                palmDistBuffer.current.push(dist);
                if (palmDistBuffer.current.length > 20) palmDistBuffer.current.shift();

                if (palmDistBuffer.current.length >= 20) {
                    const diff = Math.max(...palmDistBuffer.current) - Math.min(...palmDistBuffer.current);
                    const rubbingDetected = diff > 0.06;
                    const closeEnough = dist < 0.18;
                    rubbingPalms = rubbingDetected && closeEnough;
                }
            }
        }

        // Priority
        let highest: MemeType = 'none' as any;
        if (tongueShake) highest = 'tongue_shake';
        else if (handChin) highest = 'hand_chin';
        else if (nod) highest = 'head_nod';
        else if (oneFingerUp) highest = 'one_finger_up';
        else if (handsOnHead) highest = 'hands_on_head';
        else if (rubbingPalms) highest = 'rubbing_palms';
        else if (idle) highest = 'idle';

        // Cooldown
        if (cooldown.current > 0) {
            cooldown.current -= 1;
            highest = 'none' as any;
        }

        // Hold
        if (highest !== ('none' as any)) {
            gestureHold.current += 1;
        } else {
            gestureHold.current = 0;
        }

        if (gestureHold.current >= REQUIRED_FRAMES && cooldown.current === 0) {
            if (highest !== ('none' as any)) {
                setActiveMeme(highest);
                gestureHold.current = 0;
                cooldown.current = COOLDOWN_FRAMES;
            }
        }
    };

    useEffect(() => {
        if (!videoRef.current) return;

        const holistic = new Holistic({
            locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/holistic/${file}`
        });

        holistic.setOptions({
            modelComplexity: 1,
            smoothLandmarks: true,
            minDetectionConfidence: 0.5,
            minTrackingConfidence: 0.5,
            refineFaceLandmarks: true
        });

        holistic.onResults(onResults);

        const camera = new Camera(videoRef.current, {
            onFrame: async () => {
                if (videoRef.current) {
                    await holistic.send({ image: videoRef.current });
                }
            },
            width: 640,
            height: 480
        });

        camera.start();

        return () => {
            camera.stop();
            holistic.close();
        };
    }, []); // Run once on mount (ref should be stable)

    return activeMeme;
};
