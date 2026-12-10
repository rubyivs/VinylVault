import 'dotenv/config';
import express from 'express';
import { Command } from 'commander';
import pg from 'pg';
import multer from 'multer';
import { mkdir, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Аргументи командного рядка
const program = new Command();

program.name('vinylvault')
    .requiredOption('--host <address>', 'Server address')
    .requiredOption('--port <number>', 'Server port')
    .requiredOption('--photos <directory>', 'Photo directory');

program.parse();

const { host, port, photos } = program.opts();

const portNumber = Number(port);

if (
    !/^\d+$/.test(port) ||
    portNumber < 1 ||
    portNumber > 65535 ||
    !host.trim() ||
    !photos.trim()
) {
    program.error('Invalid host, port or photo directory');
}

// Створення директорії для фотографій
const photoDir = path.resolve(photos);

await mkdir(photoDir, { recursive: true });

// Підключення до PostgreSQL
const pool = new pg.Pool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    database: process.env.POSTGRES_DB,
    user: process.env.POSTGRES_USER,
    password: process.env.POSTGRES_PASSWORD,
    connectionTimeoutMillis: 2500
});

pool.on('error', err => {
    console.error('Idle database connection:', err.message);
});

await pool.query('SELECT 1');

// Створення Express-сервера
const app = express();

app.disable('x-powered-by');
app.disable('etag');

// Реєстрація маршрутів і дозволених методів
const methods = new Map();

const add = (method, route, ...handlers) => {
    app[method.toLowerCase()](route, ...handlers);

    if (!methods.has(route)) {
        methods.set(route, new Set());
    }

    methods.get(route).add(method);

    if (method === 'GET') {
        methods.get(route).add('HEAD');
    }
};

// Перевірка роботи сервера та бази
add('GET', '/health', async (req, res) => {
    await pool.query('SELECT 1');

    res.json({
        status: 'ok',
        database: 'connected'
    });
});

// Підключення файлів маршрутів
const srcDir = path.dirname(
    fileURLToPath(import.meta.url)
);

const routeDir = path.join(srcDir, 'routes');

await mkdir(routeDir, { recursive: true });

for (const file of (await readdir(routeDir)).sort()) {
    if (!file.endsWith('.js')) {
        continue;
    }

    const route = await import(
        new URL('./routes/' + file, import.meta.url)
    );

    route.default({ app, add, pool, photoDir, srcDir });
}

// Помилка 405 для непідтримуваних методів
for (const [route, allowed] of methods) {
    app.all(route, (req, res) => {
        res.set('Allow', [...allowed].join(', '))
            .status(405)
            .json({
                error: 'Method not allowed'
            });
    });
}

// Помилка 404 для невідомих маршрутів
app.use((req, res) => {
    res.status(404).json({
        error: 'Route not found'
    });
});

// Централізована обробка помилок
app.use((err, req, res, next) => {
    if (res.headersSent) {
        return next(err);
    }

    if (err instanceof multer.MulterError) {
        const status =
            err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;

        return res.status(status).json({
            error: status === 413
                ? 'Photo exceeds 5 MiB'
                : 'Invalid multipart fields'
        });
    }

    const status = [400, 404, 413, 415].includes(err.status)
        ? err.status
        : 500;

    if (status === 500) {
        console.error(err);
    }

    res.status(status).json({
        error: status === 500
            ? 'Internal server error'
            : err.message
    });
});

// Запуск сервера
app.listen(portNumber, host, () => {
    console.log(
        `VinylVault listening on ${host}:${portNumber}; database connected`
    );
});