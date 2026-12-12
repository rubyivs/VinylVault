import {
    multipart,
    allowedFields,
    text,
    record,
    savePhoto,
    removePhoto
} from '../helpers.js';

export default function ({ add, pool, photoDir }) {
   add('POST', '/records', ...multipart, async (req, res) => {

        allowedFields(
            req.body,
            ['name', 'artist', 'description']
        );

        const name = text(
            req.body.name, 'name', 255, true
        );

        const artist = text(
            req.body.artist, 'artist', 255, true
        );

        const description = text(
            req.body.description, 'description', 2000
        );

        const photo = await savePhoto(
            req.file, photoDir
        );

        let row;

        try {
            const result = await pool.query(
                `INSERT INTO records
                (name, artist, description,
                 photo_filename, photo_mime)
                VALUES ($1, $2, $3, $4, $5)
                RETURNING *`,

                [
                    name,
                    artist,
                    description,
                    photo.filename,
                    photo.mime
                ]
            );

            row = result.rows[0];

        } catch (err) {
            await removePhoto(photoDir, photo.filename);
            throw err;
        }

        res.location(`/records/${row.id}`)
            .status(201)
            .json(record(row));
    });
}