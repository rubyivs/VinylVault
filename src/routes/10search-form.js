import path from 'node:path';

export default function ({ add, srcDir }) {

    add('GET', '/search', (req, res, next) => {

        res.sendFile(
            path.join(
                srcDir,
                'forms',
                'SearchForm.html'
            ),

            {
                lastModified: false,
                acceptRanges: false
            },

            err => {
                if (err) {
                    next(
                        Object.assign(err, { status: 500 })
                    );
                }
            }
        );
    });
}