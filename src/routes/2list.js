import { record } from '../helpers.js';

export default function ({ add, pool }) {

    add('GET', '/records', async (req, res) => {

        const { rows } = await pool.query(
            'SELECT * FROM records ORDER BY id'
        );

        res.json(
            rows.map(row => record(row))
        );
    });
}