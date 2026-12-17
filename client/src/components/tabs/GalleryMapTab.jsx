import { useEffect, useState, useRef, useCallback } from 'react';
import L from 'leaflet';
import { Image as ImageIcon, MapPin, ExternalLink, X } from 'lucide-react';
import { fetchCommonsPhotos } from '../../services/api';
import { LoadingSkeleton, ErrorState, EmptyState } from '../StateBlocks';

export default function GalleryMapTab({ country, selectedCity }) {
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [lightboxPhoto, setLightboxPhoto] = useState(null);

  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);

  const queryName = selectedCity ? `${selectedCity.name} ${country.name}` : country.name;
  const lat = selectedCity ? selectedCity.lat : country.latlng[0];
  const lng = selectedCity ? selectedCity.lng : country.latlng[1];

  const loadPhotos = useCallback(() => {
    setLoading(true);
    setError(null);
    fetchCommonsPhotos(queryName)
      .then((res) => setPhotos(res))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [queryName]);

  useEffect(() => {
    loadPhotos();
  }, [loadPhotos]);

  // Initialize / update Leaflet map with OpenStreetMap tiles and attribution
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [lat, lng],
        zoom: selectedCity ? 11 : 5,
        zoomControl: true,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 18,
      }).addTo(map);

      mapInstanceRef.current = map;
    } else {
      mapInstanceRef.current.setView([lat, lng], selectedCity ? 11 : 5);
    }

    const map = mapInstanceRef.current;
    // Clear existing circle markers and add current marker
    map.eachLayer((layer) => {
      if (layer instanceof L.CircleMarker) {
        map.removeLayer(layer);
      }
    });

    L.circleMarker([lat, lng], {
      radius: 8,
      color: '#38bdf8',
      fillColor: '#8b5cf6',
      fillOpacity: 0.85,
      weight: 2,
    })
      .addTo(map)
      .bindPopup(selectedCity ? `${selectedCity.name}, ${country.name}` : country.name);

    return () => {
      // Cleanup only on unmount
    };
  }, [lat, lng, country.name, selectedCity]);

  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  return (
    <div className="space-y-5">
      {/* Interactive Leaflet Map */}
      <section className="glass-card rounded-2xl overflow-hidden">
        <div className="px-4 py-2.5 border-b border-slate-800/70 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <MapPin className="w-4 h-4 text-sky-400" />
            Interactive Map
          </h3>
          <span className="text-[11px] text-slate-400">OpenStreetMap</span>
        </div>
        <div ref={mapContainerRef} className="w-full h-56 z-0" />
      </section>

      {/* Wikimedia Commons Photo Gallery */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-violet-400" />
            Photos
          </h3>
          <span className="text-[11px] text-slate-400">Wikimedia Commons</span>
        </div>

        {loading ? (
          <div className="glass-card rounded-2xl p-4">
            <LoadingSkeleton rows={5} />
          </div>
        ) : error ? (
          <ErrorState title="Photos unavailable" message={error} onRetry={loadPhotos} />
        ) : photos.length === 0 ? (
          <EmptyState title="No photos found on Wikimedia Commons" />
        ) : (
          <div className="grid grid-cols-2 gap-2.5">
            {photos.map((photo) => (
              <button
                key={photo.id}
                type="button"
                onClick={() => setLightboxPhoto(photo)}
                className="group relative glass-card rounded-xl overflow-hidden text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              >
                <img
                  src={photo.thumbUrl}
                  alt={photo.title}
                  loading="lazy"
                  className="w-full h-32 object-cover group-hover:scale-105 transition duration-300"
                />
                <div className="p-2 bg-slate-950/85">
                  <p className="text-[11px] font-medium text-slate-200 truncate">
                    {photo.title}
                  </p>
                  <p className="text-[10px] text-slate-400 truncate">
                    {photo.artist} · {photo.license}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Photo Lightbox */}
      {lightboxPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxPhoto.title}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setLightboxPhoto(null)}
        >
          <div
            className="glass-panel rounded-2xl max-w-2xl w-full overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
              <p className="text-sm font-medium text-white truncate pr-4">
                {lightboxPhoto.title}
              </p>
              <button
                type="button"
                onClick={() => setLightboxPhoto(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
                aria-label="Close image preview"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={lightboxPhoto.fullUrl || lightboxPhoto.thumbUrl}
              alt={lightboxPhoto.title}
              className="w-full max-h-[65vh] object-contain bg-black"
            />
            <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
              <span>
                Attribution: <strong>{lightboxPhoto.artist}</strong> ({lightboxPhoto.license})
              </span>
              {lightboxPhoto.descriptionUrl && (
                <a
                  href={lightboxPhoto.descriptionUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sky-400 hover:text-sky-300 inline-flex items-center gap-1"
                >
                  Source <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
