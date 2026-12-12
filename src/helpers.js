import express from 'express';
import multer from 'multer';
import { fileTypeFromBuffer } from 'file-type';
import { randomUUID } from 'node:crypto';
import { writeFile, unlink } from 'node:fs/promises';
import path from 'node:path';

// Створення помилки із заданим HTTP-статусом
export function fail(status, message) {
    throw Object.assign(new Error(message), { status });
}

// Перевірка формату тіла запиту
export function requireType(type) {
    return (req, res, next) => {
        const actualType = (req.get('Content-Type') || '')
            .split(';')[0]
            .trim()
            .toLowerCase();

        if (actualType !== type) {
            return next(
                Object.assign(
                    new Error(`Expected ${type}`),
                    { status: 415 }
                )
            );
        }

        next();
    };
}

// Налаштування завантаження фотографій
const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 1,
        fields: 4
    }
}).single('photo');

// Обробка multipart/form-data
export const multipart = [
    requireType('multipart/form-data'),

    (req, res, next) => {
        upload(req, res, err => {
            if (err && !(err instanceof multer.MulterError)) {
                err.status = 400;
            }

            next(err);
        });
    }
];

// Обробка JSON
export const jsonBody = [
    requireType('application/json'),
    express.json({ limit: '100kb' })
];

// Обробка звичайних HTML-форм
export const formBody = [
    requireType('application/x-www-form-urlencoded'),
    express.urlencoded({
        extended: false,
        limit: '100kb'
    })
];

// Перевірка дозволених полів
export function allowedFields(body, allowed) {
    if (
        !body ||
        typeof body !== 'object' ||
        Array.isArray(body)
    ) {
        fail(400, 'Invalid request body');
    }

    for (const key of Object.keys(body)) {
        if (!allowed.includes(key)) {
            fail(400, `Unknown field: ${key}`);
        }
    }
}

// Перевірка текстових значень
export function text(value, field, max, required = false) {
    if (value === undefined && !required) {
        return '';
    }

    if (typeof value !== 'string') {
        fail(400, `${field} must be a string`);
    }

    const result = value.trim();

    if (
        (required && !result) ||
        result.length > max ||
        result.includes('\0')
    ) {
        fail(400, `Invalid ${field}`);
    }

    return result;
}

// Перевірка ID
export function parseId(value) {
    if (
        typeof value !== 'string' ||
        !/^\d+$/.test(value) ||
        Number(value) < 1 ||
        Number(value) > 2147483647
    ) {
        fail(400, 'ID must be a positive integer');
    }

    return Number(value);
}

// Формування JSON платівки
export function record(row, includePhoto = true) {
    const result = {
        id: row.id,
        name: row.name,
        artist: row.artist,
        description: row.description
    };

    if (includePhoto) {
        result.photo_url = row.photo_filename
            ? `/records/${row.id}/photo`
            : null;
    }

    return result;
}

// Пошук платівки у PostgreSQL
export async function findRecord(pool, id) {
    const { rows } = await pool.query(
        'SELECT * FROM records WHERE id = $1',
        [id]
    );

    if (!rows.length) {
        fail(404, 'Record not found');
    }

    return rows[0];
}

// Збереження фотографії
export async function savePhoto(file, photoDir) {
    if (!file) {
        return {
            filename: null,
            mime: null
        };
    }

    let type;

    try {
        type = await fileTypeFromBuffer(file.buffer);
    } catch {
        fail(415, 'Invalid image signature');
    }

    if (
        !type ||
        !['image/jpeg', 'image/png', 'image/webp']
            .includes(type.mime)
    ) {
        fail(415, 'Only JPEG, PNG and WebP are accepted');
    }

    const filename = `${randomUUID()}.${type.ext}`;

    await writeFile(
        path.join(photoDir, filename),
        file.buffer,
        { flag: 'wx' }
    );

    return {
        filename,
        mime: type.mime
    };
}

// Видалення фотографії
export async function removePhoto(photoDir, filename) {
    if (!filename) {
        return;
    }

    try {
        await unlink(path.join(photoDir, filename));
    } catch (err) {
        if (err.code !== 'ENOENT') {
            console.error(
                'Photo cleanup failed:',
                err.message
            );
        }
    }
}

// Виконання транзакції PostgreSQL
export async function transaction(pool, work) {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        const result = await work(client);

        await client.query('COMMIT');

        return result;
    } catch (err) {
        try {
            await client.query('ROLLBACK');
        } catch (rollbackError) {
            console.error(rollbackError);
        }

        throw err;
    } finally {
        client.release();
    }
}