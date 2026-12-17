import {
  Sun,
  Cloud,
  CloudSun,
  CloudRain,
  CloudDrizzle,
  CloudFog,
  Snowflake,
  CloudLightning,
  Droplets,
  Wind,
  Thermometer,
  Umbrella,
} from 'lucide-react';
import { getWeatherInfo } from '../../utils/weatherCodes';
import { LoadingSkeleton, ErrorState, EmptyState } from '../StateBlocks';

const ICON_MAP = {
  sun: Sun,
  cloud: Cloud,
  'cloud-sun': CloudSun,
  'cloud-rain': CloudRain,
  'cloud-drizzle': CloudDrizzle,
  'cloud-fog': CloudFog,
  snowflake: Snowflake,
  'cloud-lightning': CloudLightning,
};

function WeatherIcon({ code, className = 'w-6 h-6' }) {
  const { icon } = getWeatherInfo(code);
  const IconComp = ICON_MAP[icon] || Cloud;
  return <IconComp className={className} />;
}

export default function WeatherTab({ weatherData, loading, error, onRetry, locationLabel }) {
  if (loading) {
    return (
      <div className="glass-card rounded-2xl p-4">
        <LoadingSkeleton rows={6} />
      </div>
    );
  }

  if (error) {
    return (
      <ErrorState
        title="Weather unavailable"
        message={error}
        onRetry={onRetry}
      />
    );
  }

  if (!weatherData || !weatherData.current) {
    return <EmptyState title="No weather data available" />;
  }

  const { current, daily, timezone, timezone_abbreviation } = weatherData;
  const currentInfo = getWeatherInfo(current.weather_code);

  const days = (daily?.time || []).map((dateStr, idx) => ({
    date: dateStr,
    code: daily.weather_code?.[idx],
    max: daily.temperature_2m_max?.[idx],
    min: daily.temperature_2m_min?.[idx],
    precip: daily.precipitation_probability_max?.[idx],
  }));

  return (
    <div className="space-y-4">
      {/* Current Weather Hero Card */}
      <div className="glass-card rounded-2xl p-5 bg-gradient-to-br from-sky-500/10 to-violet-500/10 border border-sky-400/20">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs text-slate-400">
              Current Conditions · {locationLabel}
            </p>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-4xl font-bold text-white font-display">
                {Math.round(current.temperature_2m)}°C
              </span>
              <span className="text-xs text-slate-300">
                Feels like {Math.round(current.apparent_temperature)}°C
              </span>
            </div>
            <p className="text-sm text-sky-300 font-medium mt-1">{currentInfo.label}</p>
            <p className="text-[11px] text-slate-400 mt-1">
              Timezone: {timezone} ({timezone_abbreviation})
            </p>
          </div>
          <div className="w-16 h-16 rounded-2xl bg-sky-500/15 border border-sky-400/25 flex items-center justify-center text-sky-300 shrink-0">
            <WeatherIcon code={current.weather_code} className="w-8 h-8" />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5 mt-4 pt-4 border-t border-slate-800/80">
          <div className="flex items-center gap-2">
            <Droplets className="w-4 h-4 text-sky-400 shrink-0" />
            <div>
              <p className="text-[10px] text-slate-400 uppercase">Humidity</p>
              <p className="text-xs font-semibold text-white">
                {current.relative_humidity_2m}%
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Wind className="w-4 h-4 text-violet-400 shrink-0" />
            <div>
              <p className="text-[10px] text-slate-400 uppercase">Wind</p>
              <p className="text-xs font-semibold text-white">
                {Math.round(current.wind_speed_10m)} km/h
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Thermometer className="w-4 h-4 text-amber-400 shrink-0" />
            <div>
              <p className="text-[10px] text-slate-400 uppercase">Direction</p>
              <p className="text-xs font-semibold text-white">
                {current.wind_direction_10m}°
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 7-Day Forecast */}
      <div className="glass-card rounded-2xl p-4 space-y-2.5">
        <h3 className="text-sm font-semibold text-white">7-Day Forecast</h3>
        <div className="divide-y divide-slate-800/70">
          {days.map((day) => {
            const label = new Date(`${day.date}T00:00:00`).toLocaleDateString('en-US', {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
            });
            const info = getWeatherInfo(day.code);
            return (
              <div
                key={day.date}
                className="py-2.5 flex items-center justify-between gap-3 text-xs"
              >
                <span className="text-slate-300 w-24 shrink-0 font-medium">{label}</span>
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <WeatherIcon code={day.code} className="w-4 h-4 text-sky-300 shrink-0" />
                  <span className="text-slate-400 truncate">{info.label}</span>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  {day.precip != null && (
                    <span className="text-[11px] text-sky-400 flex items-center gap-0.5">
                      <Umbrella className="w-3 h-3" />
                      {day.precip}%
                    </span>
                  )}
                  <span className="text-slate-400 w-16 text-right">
                    <strong className="text-white">{Math.round(day.max)}°</strong> /{' '}
                    {Math.round(day.min)}°
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
