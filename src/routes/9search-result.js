import {
    formBody,
    allowedFields,
    parseId,
    findRecord,
    record,
    fail
} from '../helpers.js';

export default function ({ add, pool }) {

    add('POST', '/search/result', ...formBody, async (req, res) => {

        allowedFields(
            req.body,
            ['id', 'includePhoto']
        );

        const id = parseId(req.body.id);

        if (
            req.body.includePhoto !== undefined &&
            req.body.includePhoto !== 'on'
        ) {
            fail(400, 'includePhoto must be on or omitted');
        }

        const row = await findRecord(pool, id);

        res.json(
            record(
                row,
                req.body.includePhoto === 'on'
            )
        );
    });
}