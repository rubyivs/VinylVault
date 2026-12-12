import swaggerUi from 'swagger-ui-express';
import spec from '../openapi.js';

export default function ({ app }) {

    app.use('/api-docs', (req, res, next) => {

        if (!['GET', 'HEAD'].includes(req.method)) {
            return res.set('Allow', 'GET, HEAD')
                .status(405)
                .json({
                    error: 'Method not allowed'
                });
        }

        if (req.originalUrl.split('?')[0] === '/api-docs') {
            return res.redirect(302, '/api-docs/');
        }

        next();
    });

    app.use('/api-docs', swaggerUi.serve);

    app.get('/api-docs/', swaggerUi.setup(spec));
}