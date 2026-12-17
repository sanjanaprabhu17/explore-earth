import { useEffect, useRef, useState, useCallback } from 'react';
import Globe from 'globe.gl';
import * as THREE from 'three';
import { ZoomIn, ZoomOut, RotateCcw, Cloud, Compass } from 'lucide-react';
import { cachedFetch } from '../utils/cache';
import { matchGeoFeatureToCountry } from '../utils/countries';

const COUNTRIES_GEOJSON_URL =
  'https://raw.githubusercontent.com/vasturiano/globe.gl/master/example/datasets/ne_110m_admin_0_countries.geojson';
const STATES_GEOJSON_URL =
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_1_states_provinces_lines.geojson';

const CLOUDS_IMG_URL =
  'https://raw.githubusercontent.com/turban/webgl-earth/master/images/fair_clouds_4k.png';
const EARTH_IMG_URL = '//unpkg.com/three-globe/example/img/earth-blue-marble.jpg';
const BUMP_IMG_URL = '//unpkg.com/three-globe/example/img/earth-topology.png';
const NIGHT_SKY_URL = '//unpkg.com/three-globe/example/img/night-sky.png';

const DEFAULT_POV = { lat: 20, lng: 10, altitude: 2.35 };

export default function EarthGlobe({
  selectedCountry,
  selectedCity,
  onSelectCountry,
  focusTarget,
}) {
  const containerRef = useRef(null);
  const globeRef = useRef(null);
  const cloudMeshRef = useRef(null);
  const animFrameRef = useRef(null);

  const [countriesGeo, setCountriesGeo] = useState([]);
  const [statesPaths, setStatesPaths] = useState([]);
  const [hoveredCountry, setHoveredCountry] = useState(null);
  const [showClouds, setShowClouds] = useState(true);
  const [autoRotate, setAutoRotate] = useState(true);
  const [isZoomedIn, setIsZoomedIn] = useState(false);
  const [geoError, setGeoError] = useState(null);

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Load country borders GeoJSON
  useEffect(() => {
    let active = true;
    cachedFetch(
      'ne_110m_countries',
      async () => {
        const res = await fetch(COUNTRIES_GEOJSON_URL);
        if (!res.ok) throw new Error('Failed to load country borders');
        const json = await res.json();
        return (json.features || []).filter((f) => f.properties?.ISO_A2 !== 'AQ');
      },
      24 * 60 * 60 * 1000
    )
      .then((features) => {
        if (active) setCountriesGeo(features);
      })
      .catch((err) => {
        if (active) setGeoError(err.message);
      });

    return () => {
      active = false;
    };
  }, []);

  // Lazily load state/province borders only when zoomed into a country
  useEffect(() => {
    if (!isZoomedIn || statesPaths.length > 0) return;
    let active = true;
    cachedFetch(
      'ne_50m_states_lines',
      async () => {
        const res = await fetch(STATES_GEOJSON_URL);
        if (!res.ok) throw new Error('Failed to load state borders');
        const json = await res.json();
        const paths = [];
        for (const f of json.features || []) {
          const geom = f.geometry;
          if (!geom) continue;
          if (geom.type === 'LineString') {
            paths.push(geom.coordinates);
          } else if (geom.type === 'MultiLineString') {
            for (const line of geom.coordinates) {
              paths.push(line);
            }
          }
        }
        return paths;
      },
      24 * 60 * 60 * 1000
    )
      .then((paths) => {
        if (active) setStatesPaths(paths);
      })
      .catch(() => {
        // Non-fatal: state borders are an enhancement when zoomed in
      });
    return () => {
      active = false;
    };
  }, [isZoomedIn, statesPaths.length]);

  // Initialize Globe.gl instance
  useEffect(() => {
    if (!containerRef.current) return;

    const globe = Globe()(containerRef.current)
      .globeImageUrl(EARTH_IMG_URL)
      .bumpImageUrl(BUMP_IMG_URL)
      .backgroundImageUrl(NIGHT_SKY_URL)
      .showAtmosphere(true)
      .atmosphereColor('#38bdf8')
      .atmosphereAltitude(0.18)
      .polygonAltitude(0.008)
      .polygonsTransitionDuration(300)
      .pathPoints((d) => d)
      .pathPointLat((p) => p[1])
      .pathPointLng((p) => p[0])
      .pathColor(() => 'rgba(148, 163, 184, 0.35)')
      .pathStroke(0.5)
      .pathDashLength(0.01)
      .pathDashGap(0)
      .pathTransitionDuration(0);

    globe.pointOfView(DEFAULT_POV, 0);

    const controls = globe.controls();
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 120;
    controls.maxDistance = 550;
    controls.autoRotate = !prefersReducedMotion;
    controls.autoRotateSpeed = 0.35;

    // Track zoom altitude to toggle state borders
    const handleControlChange = () => {
      const pov = globe.pointOfView();
      if (pov && typeof pov.altitude === 'number') {
        setIsZoomedIn(pov.altitude < 1.1);
      }
    };
    controls.addEventListener('change', handleControlChange);

    // Add moving cloud layer
    const textureLoader = new THREE.TextureLoader();
    textureLoader.load(CLOUDS_IMG_URL, (cloudsTexture) => {
      const cloudGeo = new THREE.SphereGeometry(globe.getGlobeRadius() * 1.009, 75, 75);
      const cloudMat = new THREE.MeshPhongMaterial({
        map: cloudsTexture,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      });
      const clouds = new THREE.Mesh(cloudGeo, cloudMat);
      cloudMeshRef.current = clouds;
      globe.scene().add(clouds);

      const rotateClouds = () => {
        if (cloudMeshRef.current && !prefersReducedMotion) {
          cloudMeshRef.current.rotation.y += 0.00035;
        }
        animFrameRef.current = requestAnimationFrame(rotateClouds);
      };
      rotateClouds();
    });

    // Resize observer
    const resizeObserver = new ResizeObserver(() => {
      if (containerRef.current) {
        globe.width(containerRef.current.clientWidth);
        globe.height(containerRef.current.clientHeight);
      }
    });
    resizeObserver.observe(containerRef.current);

    globeRef.current = globe;

    return () => {
      resizeObserver.disconnect();
      controls.removeEventListener('change', handleControlChange);
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (cloudMeshRef.current) {
        cloudMeshRef.current.geometry.dispose();
        cloudMeshRef.current.material.dispose();
      }
      globe._destructor?.();
    };
  }, [prefersReducedMotion]);

  // Update polygons data, hover, and selection styling
  useEffect(() => {
    const globe = globeRef.current;
    if (!globe) return;

    globe
      .polygonsData(countriesGeo)
      .polygonCapColor((feat) => {
        const matched = matchGeoFeatureToCountry(feat);
        if (selectedCountry && matched?.cca3 === selectedCountry.cca3) {
          return 'rgba(139, 92, 246, 0.45)';
        }
        if (hoveredCountry && matched?.cca3 === hoveredCountry.cca3) {
          return 'rgba(56, 189, 248, 0.28)';
        }
        return 'rgba(15, 23, 42, 0.14)';
      })
      .polygonSideColor(() => 'rgba(56, 189, 248, 0.15)')
      .polygonStrokeColor((feat) => {
        const matched = matchGeoFeatureToCountry(feat);
        if (selectedCountry && matched?.cca3 === selectedCountry.cca3) {
          return '#a78bfa';
        }
        if (hoveredCountry && matched?.cca3 === hoveredCountry.cca3) {
          return '#38bdf8';
        }
        return 'rgba(148, 163, 184, 0.28)';
      })
      .polygonAltitude((feat) => {
        const matched = matchGeoFeatureToCountry(feat);
        if (selectedCountry && matched?.cca3 === selectedCountry.cca3) return 0.025;
        if (hoveredCountry && matched?.cca3 === hoveredCountry.cca3) return 0.015;
        return 0.006;
      })
      .polygonLabel((feat) => {
        const matched = matchGeoFeatureToCountry(feat);
        const name = matched?.name || feat.properties?.NAME || feat.properties?.ADMIN || 'Unknown';
        const flag = matched?.flag || '';
        return `
          <div style="background: rgba(10, 15, 30, 0.88); border: 1px solid rgba(56, 189, 248, 0.35); padding: 6px 10px; border-radius: 8px; color: #f8fafc; font-size: 13px; font-weight: 500; box-shadow: 0 8px 24px rgba(0,0,0,0.5);">
            ${flag ? `<span style="margin-right:6px">${flag}</span>` : ''}${name}
          </div>
        `;
      })
      .onPolygonHover((feat) => {
        if (!feat) {
          setHoveredCountry(null);
          if (containerRef.current) containerRef.current.style.cursor = 'grab';
          return;
        }
        const matched = matchGeoFeatureToCountry(feat);
        setHoveredCountry(matched);
        if (containerRef.current) containerRef.current.style.cursor = 'pointer';
      })
      .onPolygonClick((feat) => {
        const matched = matchGeoFeatureToCountry(feat);
        if (matched && onSelectCountry) {
          onSelectCountry(matched);
        }
      });
  }, [countriesGeo, selectedCountry, hoveredCountry, onSelectCountry]);

  // Show state/province borders only when zoomed into a country
  useEffect(() => {
    const globe = globeRef.current;
    if (!globe) return;
    globe.pathsData(isZoomedIn ? statesPaths : []);
  }, [isZoomedIn, statesPaths]);

  // Show city marker if a city is selected
  useEffect(() => {
    const globe = globeRef.current;
    if (!globe) return;
    if (selectedCity) {
      globe
        .pointsData([selectedCity])
        .pointLat((d) => d.lat)
        .pointLng((d) => d.lng)
        .pointColor(() => '#38bdf8')
        .pointAltitude(0.04)
        .pointRadius(0.35);
    } else {
      globe.pointsData([]);
    }
  }, [selectedCity]);

  // Fly to target when focusTarget changes
  useEffect(() => {
    const globe = globeRef.current;
    if (!globe || !focusTarget) return;
    const duration = prefersReducedMotion ? 0 : 1100;
    globe.pointOfView(
      {
        lat: focusTarget.lat,
        lng: focusTarget.lng,
        altitude: focusTarget.altitude ?? 1.05,
      },
      duration
    );
  }, [focusTarget, prefersReducedMotion]);

  // Sync cloud visibility
  useEffect(() => {
    if (cloudMeshRef.current) {
      cloudMeshRef.current.visible = showClouds;
    }
  }, [showClouds]);

  // Sync auto-rotate
  useEffect(() => {
    const globe = globeRef.current;
    if (!globe) return;
    globe.controls().autoRotate = autoRotate && !prefersReducedMotion && !selectedCountry;
  }, [autoRotate, prefersReducedMotion, selectedCountry]);

  const handleZoom = useCallback(
    (factor) => {
      const globe = globeRef.current;
      if (!globe) return;
      const pov = globe.pointOfView();
      const nextAlt = Math.max(0.35, Math.min(3.5, pov.altitude * factor));
      globe.pointOfView({ ...pov, altitude: nextAlt }, prefersReducedMotion ? 0 : 350);
    },
    [prefersReducedMotion]
  );

  const handleReset = useCallback(() => {
    const globe = globeRef.current;
    if (!globe) return;
    globe.pointOfView(DEFAULT_POV, prefersReducedMotion ? 0 : 900);
  }, [prefersReducedMotion]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#030712]">
      <div
        ref={containerRef}
        className="w-full h-full"
        aria-label="Interactive 3D Earth Globe"
        role="application"
      />

      {geoError && (
        <div className="absolute top-24 left-1/2 -translate-x-1/2 glass-panel px-4 py-2 rounded-xl text-xs text-rose-300 border-rose-500/30">
          Border data unavailable: {geoError}
        </div>
      )}

      {/* Globe Controls */}
      <div
        className="absolute bottom-6 left-4 sm:left-6 z-10 flex flex-col gap-2"
        aria-label="Globe controls"
      >
        <div className="glass-panel rounded-2xl p-1.5 flex flex-col gap-1">
          <button
            type="button"
            onClick={() => handleZoom(0.75)}
            className="p-2.5 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            title="Zoom in"
            aria-label="Zoom in"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleZoom(1.33)}
            className="p-2.5 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            title="Zoom out"
            aria-label="Zoom out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="p-2.5 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            title="Reset view"
            aria-label="Reset globe view"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        <div className="glass-panel rounded-2xl p-1.5 flex flex-col gap-1">
          <button
            type="button"
            onClick={() => setShowClouds((v) => !v)}
            className={`p-2.5 rounded-xl transition focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
              showClouds
                ? 'text-sky-300 bg-sky-500/15'
                : 'text-slate-400 hover:text-white hover:bg-white/10'
            }`}
            title={showClouds ? 'Hide cloud layer' : 'Show cloud layer'}
            aria-label="Toggle cloud layer"
            aria-pressed={showClouds}
          >
            <Cloud className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            className={`p-2.5 rounded-xl transition focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
              autoRotate
                ? 'text-violet-300 bg-violet-500/15'
                : 'text-slate-400 hover:text-white hover:bg-white/10'
            }`}
            title={autoRotate ? 'Pause rotation' : 'Auto-rotate globe'}
            aria-label="Toggle auto-rotate"
            aria-pressed={autoRotate}
          >
            <Compass className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Zoom indicator for state borders */}
      {isZoomedIn && (
        <div className="hidden sm:flex absolute bottom-6 left-20 z-10 glass-panel px-3 py-1.5 rounded-full text-xs text-sky-300 items-center gap-1.5 pointer-events-none">
          <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-pulse" />
          Regional borders active
        </div>
      )}
    </div>
  );
}
