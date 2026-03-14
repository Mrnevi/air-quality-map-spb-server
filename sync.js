const fs = require('fs');

const districts = [
  { "id": 1, "name": "Адмиралтейский", "center": [59.9, 30.3] },
  { "id": 2, "name": "Василеостровский", "center": [59.9, 30.2] },
  { "id": 3, "name": "Выборгский", "center": [60.0, 30.3] },
  { "id": 4, "name": "Калининский", "center": [60.1, 30.4] },
  { "id": 5, "name": "Кировский", "center": [59.8, 30.2] },
  { "id": 6, "name": "Колпинский", "center": [59.8, 30.6] },
  { "id": 7, "name": "Красногвардейский", "center": [60.0, 30.5] },
  { "id": 8, "name": "Красносельский", "center": [59.7, 30.1] },
  { "id": 9, "name": "Кронштадтский", "center": [60.0, 29.7] },
  { "id": 10, "name": "Курортный", "center": [60.1, 29.9] },
  { "id": 11, "name": "Московский", "center": [59.8, 30.3] },
  { "id": 12, "name": "Невский", "center": [59.9, 30.5] },
  { "id": 13, "name": "Петроградский", "center": [60.0, 30.2] },
  { "id": 14, "name": "Петродворцовый", "center": [59.9, 29.9] },
  { "id": 15, "name": "Приморский", "center": [60.1, 30.1] },
  { "id": 16, "name": "Пушкинский", "center": [59.7, 30.4] },
  { "id": 17, "name": "Фрунзенский", "center": [59.8, 30.4] },
  { "id": 18, "name": "Центральный", "center": [59.9, 30.4] }
];

const FILE_PATH = 'air_quality_results.json';
const API_URL = 'https://air-quality-api.open-meteo.com/v1/air-quality';
const PARAMS = '&current=european_aqi,us_aqi,pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone&forecast_days=1&timeformat=unixtime';
const INTERVAL_MS = 5 * 60 * 1000;

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Функция загрузки текущего состояния файла
function loadExistingData() {
  if (fs.existsSync(FILE_PATH)) {
    try {
      return JSON.parse(fs.readFileSync(FILE_PATH, 'utf8'));
    } catch (e) {
      console.error("Ошибка чтения файла, создаем новые данные.");
    }
  }
  return { finishedAt: 0, items: [] };
}

async function main() {
  let existingData = loadExistingData();
  const now = Date.now();

  // Проверка: нужно ли ждать перед первым запуском
  const timeSinceLastUpdate = now - existingData.finishedAt;
  if (existingData.finishedAt > 0 && timeSinceLastUpdate < INTERVAL_MS) {
    const waitTime = INTERVAL_MS - timeSinceLastUpdate;
    console.log(`Ожидание: ${Math.round(waitTime / 1000)} сек до следующего цикла...`);
    await sleep(waitTime);
  }

  while (true) {
    const cycleStartedAt = Date.now();
    console.log(`[${new Date().toLocaleTimeString()}] Запуск опроса...`);

    // Подготавливаем структуру для новых результатов
    const newResults = {
      startedAt: cycleStartedAt,
      finishedAt: 0,
      items: []
    };

    for (const district of districts) {
      const [lat, lon] = district.center;
      const url = `${API_URL}?latitude=${lat}&longitude=${lon}${PARAMS}`;

      // Ищем старые данные для этого района на случай ошибки
      const previousEntry = existingData.items.find(item => item.id === district.id);

      try {
        const response = await fetch(url);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const apiResponse = await response.json();

        newResults.items.push({
          id: district.id,
          name: district.name,
          updatedAt: Date.now(), // Время успешного обновления
          data: apiResponse.current
        });
        console.log(`Успешно: ${district.name}`);

      } catch (error) {
        console.warn(`Ошибка ${district.name}: ${error.message}.`);

        if (previousEntry) {
          console.log(`Используем старые данные для id ${district.id}`);
          newResults.items.push(previousEntry);
        } else {
          newResults.items.push({
            id: district.id,
            name: district.name,
            updatedAt: null,
            error: "No data available"
          });
        }
      }

      await sleep(1000); // Пауза 1 сек между районами
    }

    newResults.finishedAt = Date.now();

    // Сохраняем и обновляем `existingData` для следующего цикла
    fs.writeFileSync(FILE_PATH, JSON.stringify(newResults, null, 2));
    existingData = newResults;

    console.log(`[${new Date().toLocaleTimeString()}] Данные сохранены. Спим 5 минут.\n`);
    await sleep(INTERVAL_MS);
  }
}

main().catch(console.error);