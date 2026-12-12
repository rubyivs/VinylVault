import { readFile } from 'node:fs/promises';
import path from 'node:path';

import {
    parseId,
    fail,
    transaction
} from '../helpers.js';

export default function ({ add, pool, photoDir }) {

    add('GET', '/records/:id/photo', async (req, res) => {

        const id = parseId(req.params.id);

        const photo = await transaction(pool, async client => {

            const { rows } = await client.query(
                'SELECT * FROM records WHERE id = $1 FOR SHARE',
                [id]
            );

            if (!rows.length) {
                fail(404, 'Record not found');
            }

            const row = rows[0];

            if (!row.photo_filename) {
                fail(404, 'Photo not uploaded');
            }

            const data = await readFile(
                path.join(photoDir, row.photo_filename)
            );

            return {
                data,
                mime: row.photo_mime
            };
        });

        res.set('Content-Disposition', 'inline')
            .type(photo.mime)
            .send(photo.data);
    });
}