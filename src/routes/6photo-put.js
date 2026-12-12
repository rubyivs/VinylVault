import {
    multipart,
    allowedFields,
    parseId,
    fail,
    savePhoto,
    removePhoto,
    transaction,
    record
} from '../helpers.js';

export default function ({ add, pool, photoDir }) {

    add('PUT', '/records/:id/photo', ...multipart, async (req, res) => {

        const id = parseId(req.params.id);

        allowedFields(req.body, []);

        if (!req.file) {
            fail(400, 'Photo is required');
        }

        const photo = await savePhoto(req.file, photoDir);

        let result;

        try {
            result = await transaction(pool, async client => {

                const old = await client.query(
                    'SELECT * FROM records WHERE id = $1 FOR UPDATE',
                    [id]
                );

                if (!old.rows.length) {
                    fail(404, 'Record not found');
                }

                const updated = await client.query(
                    `UPDATE records
                     SET photo_filename = $1,
                         photo_mime = $2
                     WHERE id = $3
                     RETURNING *`,

                    [photo.filename, photo.mime, id]
                );

                return {
                    row: updated.rows[0],
                    oldFilename: old.rows[0].photo_filename
                };
            });

        } catch (err) {
            await removePhoto(photoDir, photo.filename);
            throw err;
        }

        await removePhoto(photoDir, result.oldFilename);

        res.json(record(result.row));
    });
}