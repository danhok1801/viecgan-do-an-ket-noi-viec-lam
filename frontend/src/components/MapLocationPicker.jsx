import React from 'react';
import LocationPicker from './map/LocationPicker';

/**
 * MapLocationPicker: Bộ chọn vị trí bản đồ OpenStreetMap (Leaflet + Nominatim)
 * Hoàn toàn miễn phí, không yêu cầu Google Maps API Key.
 * Tương thích ngược với các trang gọi component cũ.
 */
export default function MapLocationPicker(props) {
  return <LocationPicker {...props} />;
}
