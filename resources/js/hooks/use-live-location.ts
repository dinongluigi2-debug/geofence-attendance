import { useEffect, useRef, useState } from 'react';

export type LivePosition = {
    latitude: number;
    longitude: number;
    accuracy: number;
    timestamp: number;
};

function availabilityError(): string | null {
    if (typeof window === 'undefined') {
        return null;
    }

    if (!window.isSecureContext) {
        return 'Location requires HTTPS or localhost. Open the portal using a secure address.';
    }

    if (!navigator.geolocation) {
        return 'Geolocation is not supported by this browser.';
    }

    return null;
}

export function useLiveLocation() {
    const [tracking, setTracking] = useState(false);
    const [position, setPosition] = useState<LivePosition | null>(null);
    const [gpsError, setGpsError] = useState<string | null>(null);
    const requestId = useRef(0);
    const cancelPending = useRef<(() => void) | null>(null);

    useEffect(
        () => () => {
            requestId.current += 1;
            cancelPending.current?.();
            cancelPending.current = null;
        },
        [],
    );

    async function requestLocation(): Promise<LivePosition | null> {
        const unavailable = availabilityError();
        setPosition(null);
        setGpsError(unavailable);

        if (unavailable) {
            return null;
        }

        setTracking(true);
        const currentRequest = ++requestId.current;
        let cancel!: () => void;
        const cancelled = new Promise<null>((resolve) => {
            cancel = () => resolve(null);
        });
        cancelPending.current = cancel;

        try {
            const fix = await Promise.race([
                new Promise<GeolocationPosition>((resolve, reject) => {
                    navigator.geolocation.getCurrentPosition(resolve, reject, {
                        enableHighAccuracy: true,
                        timeout: 20000,
                        maximumAge: 0,
                    });
                }),
                cancelled,
            ]);

            if (!fix || currentRequest !== requestId.current) {
                return null;
            }

            const { latitude, longitude, accuracy } = fix.coords;

            if (
                !Number.isFinite(latitude) ||
                Math.abs(latitude) > 90 ||
                !Number.isFinite(longitude) ||
                Math.abs(longitude) > 180 ||
                !Number.isFinite(accuracy) ||
                accuracy < 0
            ) {
                throw new Error(
                    'The browser returned an invalid location. Try again or use instructor QR verification.',
                );
            }

            const result = {
                latitude,
                longitude,
                accuracy,
                timestamp: fix.timestamp,
            };
            setPosition(result);
            setGpsError(null);

            return result;
        } catch (cause) {
            const code =
                cause instanceof GeolocationPositionError ? cause.code : 0;
            const message =
                cause instanceof Error &&
                !(cause instanceof GeolocationPositionError)
                    ? cause.message
                    : code === 1
                      ? 'Location permission was denied. Ask your instructor to verify your attendance with QR.'
                      : code === 2
                        ? 'Location is unavailable. Check device location services or use instructor QR verification.'
                        : 'The location request timed out. Try again or use instructor QR verification.';
            setGpsError(message);

            return null;
        } finally {
            if (currentRequest === requestId.current) {
                cancelPending.current = null;
                setTracking(false);
            }
        }
    }

    function clearLocation() {
        requestId.current += 1;
        cancelPending.current?.();
        cancelPending.current = null;
        setPosition(null);
        setTracking(false);
    }

    return { tracking, position, gpsError, requestLocation, clearLocation };
}
