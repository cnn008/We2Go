
export interface WeatherInfo {
  temp: number;
  description: string;
  humidity: number;
  windSpeed: number;
  icon: string;
}

export interface DailyForecast {
  date: string; // DD/MM format
  dayOfWeek: string; // Mon, Tue...
  temp: number;
  description: string;
  icon: string;
}

export const getWeather = async (location: string): Promise<WeatherInfo | null> => {
  try {
    const response = await fetch(`/api/weather/current?q=${encodeURIComponent(location)}`);

    if (!response.ok) {
      return null;
    }

    const data = await response.json();
    
    if (!data || !data.main) {
      return null;
    }

    return {
      temp: Math.round(data.main.temp),
      description: data.weather[0]?.description,
      humidity: data.main.humidity,
      windSpeed: data.wind.speed,
      icon: data.weather[0]?.icon
    };
  } catch (error) {
    console.error("Error fetching weather:", error);
    return null;
  }
};

export const getForecast = async (location: string): Promise<DailyForecast[]> => {
  try {
    const response = await fetch(`/api/weather/forecast?q=${encodeURIComponent(location)}`);

    if (!response.ok) {
      return [];
    }

    const data = await response.json();
    
    if (!data || !data.list || !Array.isArray(data.list)) {
      return [];
    }

    const list = data.list;
    const dailyForecasts: DailyForecast[] = [];
    const processedDates = new Set();

    // The API returns data every 3 hours. We want to pick one representative point per day (e.g., close to noon)
    // or just the first distinct day we encounter.
    
    for (const item of list) {
      const dateObj = new Date(item.dt * 1000);
      const dateString = dateObj.toLocaleDateString('vi-VN');
      
      // Skip if we already have this date
      if (processedDates.has(dateString)) continue;

      // Basic logic: take the forecast roughly around noon (12:00) if possible, 
      // OR if we haven't processed this day yet and it's passed noon, take it.
      // To simplify for this demo: just take the first entry for each distinct date found in the list.
      
      // Formatting
      const dayOfWeek = new Intl.DateTimeFormat('vi-VN', { weekday: 'short' }).format(dateObj);
      const dayMonth = new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit' }).format(dateObj);

      dailyForecasts.push({
        date: dayMonth,
        dayOfWeek: dayOfWeek,
        temp: Math.round(item.main.temp),
        description: item.weather[0]?.description,
        icon: item.weather[0]?.icon
      });

      processedDates.add(dateString);

      if (dailyForecasts.length >= 7) break; // Limit to 7 days (though free API usually gives 5)
    }

    return dailyForecasts;
  } catch (error) {
    console.error("Error fetching forecast:", error);
    return [];
  }
};
