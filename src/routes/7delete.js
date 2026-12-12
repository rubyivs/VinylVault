import {
    parseId,
    fail,
    removePhoto
} from '../helpers.js';

export default function ({ add, pool, photoDir }) {

    add('DELETE', '/records/:id', async (req, res) => {

        const id = parseId(req.params.id);

        const { rows } = await pool.query(
            `DELETE FROM records
             WHERE id = $1
             RETURNING photo_filename`,

            [id]
        );

        if (!rows.length) {
            fail(404, 'Record not found');
        }

        await removePhoto(
            photoDir,
            rows[0].photo_filename
        );

        res.status(204).end();
    });
}