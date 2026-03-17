// Course map upload and georeferencing component
import React, { useState } from 'react';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from '../config/firebase';
import { GeoLocation } from '../types';

interface CourseMapUploaderProps {
  raceId: string;
  onMapUploaded: (imageUrl: string, bounds: { northeast: GeoLocation; southwest: GeoLocation }) => void;
}

export const CourseMapUploader: React.FC<CourseMapUploaderProps> = ({ raceId, onMapUploaded }) => {
  const [uploading, setUploading] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [error, setError] = useState<string>('');

  // Georeferencing bounds
  const [neLat, setNeLat] = useState('');
  const [neLng, setNeLng] = useState('');
  const [swLat, setSwLat] = useState('');
  const [swLng, setSwLng] = useState('');

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      setError('Please select an image file (JPEG, PNG, etc.)');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setError('Image must be smaller than 5MB');
      return;
    }

    setImageFile(file);
    setError('');

    // Create preview
    const reader = new FileReader();
    reader.onload = (e) => {
      setImagePreview(e.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleUpload = async () => {
    if (!imageFile) {
      setError('Please select an image');
      return;
    }

    // Validate bounds
    const neLatNum = parseFloat(neLat);
    const neLngNum = parseFloat(neLng);
    const swLatNum = parseFloat(swLat);
    const swLngNum = parseFloat(swLng);

    if (isNaN(neLatNum) || isNaN(neLngNum) || isNaN(swLatNum) || isNaN(swLngNum)) {
      setError('Please enter valid coordinates for all corners');
      return;
    }

    if (neLatNum <= swLatNum) {
      setError('Northeast latitude must be greater than southwest latitude');
      return;
    }

    if (neLngNum <= swLngNum) {
      setError('Northeast longitude must be greater than southwest longitude');
      return;
    }

    setUploading(true);
    setError('');

    try {
      // Upload image to Firebase Storage
      const timestamp = Date.now();
      const storageRef = ref(storage, `course-maps/${raceId}/${timestamp}-${imageFile.name}`);
      await uploadBytes(storageRef, imageFile);
      const imageUrl = await getDownloadURL(storageRef);

      // Call parent with image URL and bounds
      onMapUploaded(imageUrl, {
        northeast: { lat: neLatNum, lng: neLngNum },
        southwest: { lat: swLatNum, lng: swLngNum },
      });

      // Reset form
      setImageFile(null);
      setImagePreview(null);
      setNeLat('');
      setNeLng('');
      setSwLat('');
      setSwLng('');
    } catch (err: any) {
      console.error('Upload error:', err);
      setError(err.message || 'Failed to upload image');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div style={{ marginTop: '20px' }}>
      <h3>Course Map Overlay</h3>
      <p style={{ fontSize: '14px', color: '#666', marginBottom: '16px' }}>
        Upload a race course map image (JPEG/PNG) and set the GPS boundaries to overlay it on the live tracking map.
      </p>

      {error && (
        <div style={{ background: '#fee', border: '1px solid #fcc', borderRadius: '6px', padding: '12px', marginBottom: '16px', color: '#c33' }}>
          {error}
        </div>
      )}

      {/* File Upload */}
      <div style={{ marginBottom: '16px' }}>
        <label htmlFor="course-map-file" style={{ display: 'block', marginBottom: '8px', fontWeight: 600 }}>
          Course Map Image
        </label>
        <input
          id="course-map-file"
          type="file"
          accept="image/*"
          onChange={handleFileSelect}
          disabled={uploading}
          style={{ fontSize: '14px' }}
        />
      </div>

      {/* Image Preview */}
      {imagePreview && (
        <div style={{ marginBottom: '16px' }}>
          <img
            src={imagePreview}
            alt="Course map preview"
            style={{ maxWidth: '100%', maxHeight: '300px', borderRadius: '8px', border: '1px solid #ddd' }}
          />
        </div>
      )}

      {/* Georeferencing Bounds */}
      {imageFile && (
        <>
          <h4 style={{ marginTop: '20px', marginBottom: '12px' }}>Set GPS Boundaries</h4>
          <p style={{ fontSize: '13px', color: '#666', marginBottom: '16px' }}>
            Enter the GPS coordinates for the top-right (northeast) and bottom-left (southwest) corners of your map image.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
            {/* Northeast Corner */}
            <div style={{ padding: '16px', background: '#f9f9f9', borderRadius: '8px' }}>
              <h5 style={{ margin: '0 0 12px 0', fontSize: '14px' }}>Northeast Corner (Top-Right)</h5>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="Latitude (e.g., 47.6100)"
                  value={neLat}
                  onChange={(e) => setNeLat(e.target.value)}
                  disabled={uploading}
                  style={{ padding: '8px', fontSize: '14px', borderRadius: '4px', border: '1px solid #ddd' }}
                />
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="Longitude (e.g., -122.3250)"
                  value={neLng}
                  onChange={(e) => setNeLng(e.target.value)}
                  disabled={uploading}
                  style={{ padding: '8px', fontSize: '14px', borderRadius: '4px', border: '1px solid #ddd' }}
                />
              </div>
            </div>

            {/* Southwest Corner */}
            <div style={{ padding: '16px', background: '#f9f9f9', borderRadius: '8px' }}>
              <h5 style={{ margin: '0 0 12px 0', fontSize: '14px' }}>Southwest Corner (Bottom-Left)</h5>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="Latitude (e.g., 47.6050)"
                  value={swLat}
                  onChange={(e) => setSwLat(e.target.value)}
                  disabled={uploading}
                  style={{ padding: '8px', fontSize: '14px', borderRadius: '4px', border: '1px solid #ddd' }}
                />
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="Longitude (e.g., -122.3300)"
                  value={swLng}
                  onChange={(e) => setSwLng(e.target.value)}
                  disabled={uploading}
                  style={{ padding: '8px', fontSize: '14px', borderRadius: '4px', border: '1px solid #ddd' }}
                />
              </div>
            </div>
          </div>

          <div style={{ background: '#f0f4ff', border: '1px solid #d0e0ff', borderRadius: '6px', padding: '12px', marginBottom: '16px' }}>
            <strong style={{ fontSize: '13px' }}>💡 Tip:</strong>
            <p style={{ fontSize: '13px', margin: '4px 0 0 0', color: '#333' }}>
              Use Google Maps to find coordinates: right-click on a location and click the coordinates to copy them.
              Mark the top-right and bottom-left corners of your race map image.
            </p>
          </div>

          <button
            onClick={handleUpload}
            disabled={uploading || !imageFile || !neLat || !neLng || !swLat || !swLng}
            className="btn-primary"
            style={{ width: '100%' }}
          >
            {uploading ? 'Uploading...' : 'Upload Course Map'}
          </button>
        </>
      )}
    </div>
  );
};
