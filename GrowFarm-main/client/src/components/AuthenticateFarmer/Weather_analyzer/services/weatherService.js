import { DateTime } from "luxon";

const API_KEY = process.env.REACT_APP_OPENWEATHER_API_KEY || "";
const BASE_URL = "https://api.openweathermap.org/data/2.5";

const getWeatherData = (infoType, searchParams) => {
  if (!API_KEY) {
    return Promise.reject(
      new Error("Missing REACT_APP_OPENWEATHER_API_KEY in client/.env")
    );
  }
  const url = new URL(BASE_URL + "/" + infoType);
  url.search = new URLSearchParams({ ...searchParams, appid: API_KEY });

  return fetch(url).then(async (res) => {
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.message || `Weather API error (${res.status})`);
    }
    return json;
  });
};

const formatCurrentWeather = (data) => {
  const {
    coord: { lat, lon },
    main: { temp, feels_like, temp_min, temp_max, humidity },
    name,
    dt,
    sys: { country, sunrise, sunset },
    weather,
    wind: { speed },
    timezone,
  } = data;

  const { main: details, icon } = weather[0];

  return {
    lat,
    lon,
    temp,
    feels_like,
    temp_min,
    temp_max,
    humidity,
    name,
    dt,
    country,
    sunrise,
    sunset,
    details,
    icon,
    speed,
    timezone: timezone || "UTC",
  };
};

const formatForecastFrom3Hour = (data) => {
  const list = Array.isArray(data.list) ? data.list : [];
  const offsetSeconds = data.city && typeof data.city.timezone === "number" ? data.city.timezone : 0;
  const zone = offsetSeconds === 0 ? "UTC" : `UTC${offsetSeconds >= 0 ? "+" : "-"}${Math.floor(Math.abs(offsetSeconds) / 3600)}`;

  const hourly = list.slice(0, 5).map((d) => ({
    title: formatToLocalTime(d.dt, zone, "hh:mm a"),
    temp: d.main.temp,
    icon: d.weather[0].icon,
  }));

  const seenDays = new Set();
  const daily = [];
  for (const item of list) {
    const dayKey = formatToLocalTime(item.dt, zone, "ccc");
    if (!seenDays.has(dayKey)) {
      seenDays.add(dayKey);
      daily.push({
        title: dayKey,
        temp: item.main.temp,
        icon: item.weather[0].icon,
      });
    }
    if (daily.length >= 5) break;
  }

  return { timezone: zone, daily, hourly };
};

const getFormattedWeatherData = async (searchParams) => {
  const formattedCurrentWeather = await getWeatherData(
    "weather",
    searchParams
  ).then(formatCurrentWeather);

  const { lat, lon } = formattedCurrentWeather;

  const formattedForecastWeather = await getWeatherData("forecast", {
    lat,
    lon,
    units: searchParams.units,
  }).then(formatForecastFrom3Hour);

  return { ...formattedCurrentWeather, ...formattedForecastWeather };
};

const formatToLocalTime = (
  secs,
  zone,
  format = "cccc, dd LLL yyyy' | Local time: 'hh:mm a"
) => DateTime.fromSeconds(secs).setZone(zone).toFormat(format);

const iconUrlFromCode = (code) =>
  `https://openweathermap.org/img/wn/${code}@2x.png`;

export default getFormattedWeatherData;

export { formatToLocalTime, iconUrlFromCode };
