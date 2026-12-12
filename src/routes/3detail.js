import {
    parseId,
    findRecord,
    record
} from '../helpers.js';

export default function ({ add, pool }) {

    add('GET', '/records/:id', async (req, res) => {

        const id = parseId(req.params.id);

        const row = await findRecord(pool, id);

        res.json(record(row));
    });
}