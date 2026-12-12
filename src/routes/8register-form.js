import path from 'node:path';

export default function ({ add, srcDir }) {

    add('GET', '/register', (req, res, next) => {

        res.sendFile(
            path.join(
                srcDir,
                'forms',
                'RegisterForm.html'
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