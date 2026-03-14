const http = require('http');
const fs = require('fs');

const PORT = 4085;
const FILE_PATH = 'air_quality_results.json';
const API_PATH = '/api/v1/aqi/spb';

let cachedData = { error: "Данные еще не загружены" };

/**
 * Функция для чтения файла и обновления кеша в памяти
 */
function updateCacheFromFile() {
  if (fs.existsSync(FILE_PATH)) {
    try {
      const content = fs.readFileSync(FILE_PATH, 'utf8');
      cachedData = JSON.parse(content);
      console.log(`[${new Date().toLocaleTimeString()}] Кеш обновлен из файла.`);
    } catch (err) {
      console.error(`[${new Date().toLocaleTimeString()}] Ошибка чтения файла:`, err.message);
    }
  } else {
    console.warn(`[${new Date().toLocaleTimeString()}] Файл ${FILE_PATH} пока не создан первым скриптом.`);
  }
}

// Первоначальная загрузка при старте
updateCacheFromFile();

// Интервал обновления кеша каждые 30 секунд
setInterval(updateCacheFromFile, 30000);

// Создание сервера
const server = http.createServer((req, res) => {
  // Проверка пути запроса
  if (req.url === API_PATH && req.method === 'GET') {
    res.writeHead(200, {
      'Content-Type': 'application/json',
    });
    res.end(JSON.stringify(cachedData));
  } else {
    // Обработка 404 для всех остальных путей
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: "Not Found", message: "Используйте GET " + API_PATH }));
  }
});

server.listen(PORT, () => {
  console.log(`=== Сервер AQI запущен ===`);
  console.log(`Порт: ${PORT}`);
  console.log(`URL: http://localhost:${PORT}${API_PATH}`);
  console.log(`Интервал синхронизации с файлом: 30 сек.`);
});
