//konfiguracja
const API_KEY = "82758dfb6aee157b12798490e7b2a165";
const CURRENT_URL = "https://api.openweathermap.org/data/2.5/weather";
const FORECAST_URL = "https://api.openweathermap.org/data/2.5/forecast";

//el drzewa DOM
const cityInput = document.getElementById("city-input");
const weatherBtn = document.getElementById("weather-btn");
const currentWeatherOutput = document.getElementById("current-weather-output");
const forecastOutput = document.getElementById("forecast-output");
const errorMessage = document.getElementById("error-message");

//click na przycisk pogoda
weatherBtn.addEventListener("click", () => {
    const city = cityInput.value.trim();
    if (!city) {
        showError("Podaj nazwę miejscowości.");
        return;
    }

    clearError();
    currentWeatherOutput.textContent = "Ładuję aktualną pogodę...";
    currentWeatherOutput.classList.remove("empty");
    forecastOutput.innerHTML = "";

    //zapytanie do Current Weather przez XMLHttpRequest
    fetchCurrentWeather(city, (err, currentData) => {
        if (err) {
            showError("Błąd przy pobieraniu aktualnej pogody.");
            console.error(err);
            currentWeatherOutput.textContent = "Brak danych.";
            return;
        }

        //pokaż dane bieżącej pogody
        renderCurrentWeather(currentData);

        //zapytanie do 5-day forecast przez Fetch API
        fetchForecast(city)
            .then((forecastData) => {
                renderForecast(forecastData);
            })
            .catch((error) => {
                showError("Błąd przy pobieraniu prognozy pogody.");
                console.error(error);
            });
    });
});

//pogoda teraz
function fetchCurrentWeather(city, callback) {
    const url = `${CURRENT_URL}?q=${encodeURIComponent(
        city
    )}&appid=${API_KEY}&units=metric&lang=pl`;

    const xhr = new XMLHttpRequest();
    xhr.open("GET", url, true); // jak true to asynchronicznie

    xhr.onload = function () {
        if (xhr.status === 200) {
            try {
                const data = JSON.parse(xhr.responseText);

                //pokaż odpowiedź w konsoli
                console.log("Current weather response:", data);

                callback(null, data);
            } catch (e) {
                callback(e, null);
            }
        } else {
            callback(new Error(`HTTP error ${xhr.status}`), null);
        }
    };

    xhr.onerror = function () {
        callback(new Error("Network error"), null);
    };

    xhr.send();
}

//5-dniowa prognoza
function fetchForecast(city) {
    const url = `${FORECAST_URL}?q=${encodeURIComponent(
        city
    )}&appid=${API_KEY}&units=metric&lang=pl`;

    return fetch(url).then((response) => {
        if (!response.ok) {
            throw new Error(`HTTP error ${response.status}`);
        }
        return response.json();
    }).then((data) => {
        //pokaż odpowiedź w konsoli
        console.log("Forecast response:", data);
        return data;
    });
}

//wświetlanie pogody teraz
function renderCurrentWeather(data) {
    if (!data || !data.main) {
        currentWeatherOutput.textContent = "Brak danych pogodowych.";
        return;
    }

    const temp = Math.round(data.main.temp);
    const feels = Math.round(data.main.feels_like);
    const cityName = `${data.name}, ${data.sys?.country ?? ""}`;
    const description = data.weather && data.weather[0]
        ? data.weather[0].description
        : "brak opisu";
    const humidity = data.main.humidity;
    const wind = data.wind?.speed;

    currentWeatherOutput.innerHTML = `
        <div class="current-main">${temp}°C</div>
        <div class="current-details">
            <div class="current-city">${cityName}</div>
            <div class="current-description">${description}</div>
            <div>Odczuwalna: ${feels}°C</div>
            <div>Wilgotność: ${humidity}%</div>
            <div>Wiatr: ${wind} m/s</div>
        </div>
    `;
}

//wyświetlanie 5-dniowej prognozy
function renderForecast(data) {
    forecastOutput.innerHTML = "";

    if (!data || !Array.isArray(data.list) || data.list.length === 0) {
        forecastOutput.textContent = "Brak prognozy.";
        return;
    }

    //pierwszy wpis z tego dnia
    const days = {};
    data.list.forEach(item => {
        const date = new Date(item.dt * 1000);

        // Klucz dzienny, np. "2025-12-01"
        const dayKey = date.toISOString().split("T")[0];

        //bierzemy TYLKO pierwszy wpis dla danego dnia
        if (!days[dayKey]) {
            days[dayKey] = item;
        }
    });

    //zamieniamy obiekt na tablicę i ograniczamy do 5 dni
    const dailyList = Object.entries(days).slice(0, 5);

    dailyList.forEach(([dayKey, item]) => {
        const date = new Date(item.dt * 1000);

        const dayLabel = date.toLocaleDateString("pl-PL", {
            weekday: "long",
            day: "2-digit",
            month: "2-digit",
        });

        const temp = Math.round(item.main.temp);
        const desc = item.weather[0].description;

        const div = document.createElement("div");
        div.className = "forecast-item";
        div.innerHTML = `
            <strong>${dayLabel}</strong>
            <div class="forecast-temp">${temp}°C</div>
            <div>${desc}</div>
        `;

        forecastOutput.appendChild(div);
    });
}


//obsługa błędów i komunikatów
function showError(msg) {
    errorMessage.textContent = msg;
}

function clearError() {
    errorMessage.textContent = "";
}
