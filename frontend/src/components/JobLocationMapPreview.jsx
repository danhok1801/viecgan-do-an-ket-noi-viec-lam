import React from 'react';
import MapView from './map/MapView';

/**
 * JobLocationMapPreview: Bản đồ xem trước vị trí việc làm (OpenStreetMap Leaflet)
 * Tương thích ngược với các trang đang gọi component này.
 */
export default function JobLocationMapPreview({ job, workerCoords = null }) {
  return (
    <MapView
      job={job}
      workerCoords={workerCoords}
      height={230}
      showDirections={true}
    />
  );
}
