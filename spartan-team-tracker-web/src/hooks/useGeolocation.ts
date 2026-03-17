// Custom hook for browser geolocation permission handling
import { useState, useEffect } from 'react';

export const useGeolocation = () => {
  const [permission, setPermission] = useState<PermissionState | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Check if geolocation is supported
    if (!('geolocation' in navigator)) {
      setError('Geolocation is not supported by your browser');
      return;
    }

    // Try to query permission status
    if ('permissions' in navigator) {
      navigator.permissions
        .query({ name: 'geolocation' as PermissionName })
        .then((result) => {
          setPermission(result.state);

          // Listen for permission changes
          result.addEventListener('change', () => {
            setPermission(result.state);
          });
        })
        .catch((err) => {
          // Some browsers don't support permissions.query for geolocation
          console.warn('Unable to query geolocation permission:', err);
        });
    }
  }, []);

  const requestPermission = async (): Promise<boolean> => {
    if (!('geolocation' in navigator)) {
      setError('Geolocation is not supported by your browser');
      return false;
    }

    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        () => {
          setPermission('granted');
          setError(null);
          resolve(true);
        },
        (err) => {
          if (err.code === err.PERMISSION_DENIED) {
            setPermission('denied');
            setError('Location permission denied. Please enable location access in your browser settings.');
          } else {
            setError(`Location error: ${err.message}`);
          }
          resolve(false);
        },
        {
          enableHighAccuracy: false,
          timeout: 5000,
          maximumAge: 0,
        }
      );
    });
  };

  const getCurrentPosition = (): Promise<GeolocationPosition> => {
    return new Promise((resolve, reject) => {
      if (!('geolocation' in navigator)) {
        reject(new Error('Geolocation is not supported'));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => resolve(position),
        (err) => {
          let errorMessage = 'Location error: ';
          switch (err.code) {
            case err.PERMISSION_DENIED:
              errorMessage += 'Permission denied';
              break;
            case err.POSITION_UNAVAILABLE:
              errorMessage += 'Position unavailable';
              break;
            case err.TIMEOUT:
              errorMessage += 'Request timeout';
              break;
            default:
              errorMessage += err.message;
          }
          setError(errorMessage);
          reject(new Error(errorMessage));
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 5000,
        }
      );
    });
  };

  return {
    permission,
    error,
    requestPermission,
    getCurrentPosition,
  };
};
