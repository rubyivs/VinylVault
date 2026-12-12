import {
    jsonBody,
    allowedFields,
    parseId,
    text,
    record,
    fail
} from '../helpers.js';

export default function ({ add, pool }) {

    add('PATCH', '/records/:id', ...jsonBody, async (req, res) => {

        const id = parseId(req.params.id);

        allowedFields(
            req.body,
            ['name', 'artist', 'description']
        );

        if (!Object.keys(req.body).length) {
            fail(400, 'Provide at least one field');
        }

        const name = Object.hasOwn(req.body, 'name')
            ? text(req.body.name, 'name', 255, true)
            : null;

        const artist = Object.hasOwn(req.body, 'artist')
            ? text(req.body.artist, 'artist', 255, true)
            : null;

        const description = Object.hasOwn(req.body, 'description')
            ? text(req.body.description, 'description', 2000)
            : null;

        const { rows } = await pool.query(
            `UPDATE records
             SET name = COALESCE($1, name),
                 artist = COALESCE($2, artist),
                 description = COALESCE($3, description)
             WHERE id = $4
             RETURNING *`,

            [name, artist, description, id]
        );

        if (!rows.length) {
            fail(404, 'Record not found');
        }

        res.json(record(rows[0]));
    });
}