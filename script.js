const cityInput = document.getElementById("cityInput");
const searchBtn = document.getElementById("searchBtn");
const message = document.getElementById("message");

const weatherCodes = {
    0: ["Clear Sky", "☀️"],
    1: ["Mainly Clear", "🌤️"],
    2: ["Partly Cloudy", "⛅"],
    3: ["Overcast", "☁️"],
    45: ["Foggy", "🌫️"],
    48: ["Depositing Rime Fog", "🌫️"],
    51: ["Light Drizzle", "🌦️"],
    53: ["Moderate Drizzle", "🌦️"],
    55: ["Dense Drizzle", "🌧️"],
    61: ["Slight Rain", "🌧️"],
    63: ["Moderate Rain", "🌧️"],
    65: ["Heavy Rain", "🌧️"],
    71: ["Slight Snow", "🌨️"],
    73: ["Moderate Snow", "🌨️"],
    75: ["Heavy Snow", "❄️"],
    80: ["Rain Showers", "🌦️"],
    81: ["Moderate Showers", "🌧️"],
    82: ["Heavy Showers", "⛈️"],
    95: ["Thunderstorm", "⛈️"],
    96: ["Thunderstorm with Hail", "⛈️"],
    99: ["Heavy Thunderstorm", "⛈️"]
};

function getWeather(code) {
    return weatherCodes[code] || ["Unknown Weather", "🌡️"];
}

function formatDay(date) {
    return new Date(date + "T12:00:00").toLocaleDateString("en-US", {
        weekday: "short"
    });
}

async function getWeatherData() {
    const city = cityInput.value.trim();

    if (!city) {
        message.textContent = "Please enter a city name.";
        return;
    }

    message.textContent = "Fetching weather information...";
    searchBtn.disabled = true;

    try {
        const geoResponse = await fetch(
            `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`
        );

        if (!geoResponse.ok) throw new Error("Unable to search for this city.");

        const geoData = await geoResponse.json();

        if (!geoData.results || geoData.results.length === 0) {
            throw new Error("City not found. Please check the spelling.");
        }

        const place = geoData.results[0];

        const params = new URLSearchParams({
            latitude: place.latitude,
            longitude: place.longitude,
            current: "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m",
            daily: "weather_code,temperature_2m_max,temperature_2m_min",
            timezone: "auto",
            forecast_days: "5"
        });

        const response = await fetch(
            `https://api.open-meteo.com/v1/forecast?${params}`
        );

        if (!response.ok) throw new Error("Weather service is unavailable.");

        const data = await response.json();
        displayWeather(place, data);

        message.textContent = "Weather information updated successfully.";
    } catch (error) {
        message.textContent = error.message;
        document.getElementById("condition").textContent = "Unavailable";
        document.getElementById("forecast").innerHTML =
            "<p>Unable to load forecast.</p>";
    } finally {
        searchBtn.disabled = false;
    }
}

function displayWeather(place, data) {
    const current = data.current;
    const [description, icon] = getWeather(current.weather_code);

    document.getElementById("cityName").textContent =
        place.name + (place.admin1 ? ", " + place.admin1 : "");

    document.getElementById("todayDate").textContent =
        place.country + " • " + new Date().toLocaleDateString();

    document.getElementById("weatherIcon").textContent = icon;
    document.getElementById("temperature").textContent =
        Math.round(current.temperature_2m) + "°C";

    document.getElementById("condition").textContent = description;
    document.getElementById("humidity").textContent =
        current.relative_humidity_2m + "%";

    document.getElementById("wind").textContent =
        current.wind_speed_10m + " km/h";

    document.getElementById("feelsLike").textContent =
        Math.round(current.apparent_temperature) + "°C";

    const forecast = document.getElementById("forecast");
    forecast.innerHTML = "";

    data.daily.time.forEach((date, index) => {
        const [dayDescription, dayIcon] =
            getWeather(data.daily.weather_code[index]);

        const card = document.createElement("article");
        card.className = "forecast-card";

        const day = document.createElement("h3");
        day.textContent = formatDay(date);

        const weatherIcon = document.createElement("div");
        weatherIcon.className = "icon";
        weatherIcon.textContent = dayIcon;

        const descriptionText = document.createElement("p");
        descriptionText.textContent = dayDescription;

        const temperature = document.createElement("strong");
        temperature.textContent =
            Math.round(data.daily.temperature_2m_max[index]) + "°";

        const low = document.createElement("p");
        low.textContent =
            "Low: " + Math.round(data.daily.temperature_2m_min[index]) + "°";

        card.append(day, weatherIcon, descriptionText, temperature, low);
        forecast.appendChild(card);
    });
}

searchBtn.addEventListener("click", getWeatherData);

cityInput.addEventListener("keydown", event => {
    if (event.key === "Enter") getWeatherData();
});

getWeatherData();
