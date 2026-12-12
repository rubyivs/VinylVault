const recordSchema = {
    $ref: '#/components/schemas/Record'
};

const textField = {
    type: 'string',
    minLength: 1,
    maxLength: 255
};

const descriptionField = {
    type: 'string',
    maxLength: 2000
};

const photoField = {
    type: 'string',
    format: 'binary',
    description: 'JPEG, PNG або WebP, до 5 MiB'
};

const errorMessages = {
    400: 'Некоректні вхідні дані',
    404: 'Ресурс не знайдено',
    413: 'Перевищено допустимий розмір',
    415: 'Непідтримуваний тип вмісту',
    500: 'Внутрішня помилка сервера'
};

function errors(...codes) {
    return Object.fromEntries(
        codes.map(code => [
            code,
            {
                description: errorMessages[code],
                content: {
                    'application/json': {
                        schema: {
                            $ref: '#/components/schemas/Error'
                        }
                    }
                }
            }
        ])
    );
}

function json(schema, description = 'Успішна операція') {
    return {
        description,
        content: {
            'application/json': { schema }
        }
    };
}

function html(description) {
    return {
        description,
        content: {
            'text/html': {
                schema: { type: 'string' }
            }
        }
    };
}

function body(type, properties, required = [], minProperties) {
    return {
        required: true,
        content: {
            [type]: {
                schema: {
                    type: 'object',
                    properties,
                    required,
                    additionalProperties: false,
                    ...(minProperties ? { minProperties } : {})
                }
            }
        }
    };
}

const idParameter = {
    name: 'id',
    in: 'path',
    required: true,
    schema: {
        type: 'integer',
        minimum: 1,
        maximum: 2147483647
    }
};

const redirect = {
    description: 'Перенаправлення до Swagger UI',
    headers: {
        Location: {
            schema: {
                type: 'string',
                example: '/api-docs/'
            }
        }
    },
    content: {
        'text/html': {
            schema: { type: 'string' }
        },
        'text/plain': {
            schema: { type: 'string' }
        }
    }
};

const spec = {
    openapi: '3.0.3',

    info: {
        title: 'VinylVault API',
        version: '1.0.0',
        description:
            'API інвентаризації вінілових платівок. ' +
            'Невідомий маршрут повертає 404. ' +
            'Непідтримуваний метод відомого маршруту ' +
            'повертає 405 із заголовком Allow.'
    },

    servers: [
        { url: '/' }
    ],

    components: {
        schemas: {
            Record: {
                type: 'object',
                required: [
                    'id',
                    'name',
                    'artist',
                    'description',
                    'photo_url'
                ],

                properties: {
                    id: {
                        type: 'integer',
                        example: 1
                    },
                    name: {
                        type: 'string',
                        example: 'Born to Die'
                    },
                    artist: {
                        type: 'string',
                        example: 'Lana Del Rey'
                    },
                    description: {
                        type: 'string',
                        example: '2012. Black vinyl.'
                    },
                    photo_url: {
                        type: 'string',
                        nullable: true,
                        example: '/records/1/photo'
                    }
                }
            },

            RecordWithoutPhoto: {
                type: 'object',
                required: [
                    'id',
                    'name',
                    'artist',
                    'description'
                ],

                properties: {
                    id: { type: 'integer' },
                    name: { type: 'string' },
                    artist: { type: 'string' },
                    description: { type: 'string' }
                },

                additionalProperties: false
            },

            Error: {
                type: 'object',
                required: ['error'],
                properties: {
                    error: {
                        type: 'string',
                        example: 'Record not found'
                    }
                }
            }
        }
    },

    paths: {

        '/health': {
            get: {
                summary: 'Перевірка роботи сервера',
                responses: {
                    200: json({
                        type: 'object',
                        required: ['status', 'database'],
                        properties: {
                            status: {
                                type: 'string',
                                example: 'ok'
                            },
                            database: {
                                type: 'string',
                                example: 'connected'
                            }
                        }
                    }),

                    ...errors(500)
                }
            }
        },

        '/records': {

            post: {
                summary: 'Зареєструвати платівку',

                requestBody: body(
                    'multipart/form-data',
                    {
                        name: textField,
                        artist: textField,
                        description: descriptionField,
                        photo: photoField
                    },
                    ['name', 'artist']
                ),

                responses: {
                    201: {
                        ...json(recordSchema, 'Платівку створено'),
                        headers: {
                            Location: {
                                schema: {
                                    type: 'string',
                                    example: '/records/1'
                                }
                            }
                        }
                    },

                    ...errors(400, 413, 415, 500)
                }
            },

            get: {
                summary: 'Отримати всі платівки',

                responses: {
                    200: json({
                        type: 'array',
                        items: recordSchema
                    }),

                    ...errors(500)
                }
            }
        },

        '/records/{id}': {

            parameters: [idParameter],

            get: {
                summary: 'Отримати платівку за ID',

                responses: {
                    200: json(recordSchema),
                    ...errors(400, 404, 500)
                }
            },

            patch: {
                summary: 'Редагувати платівку',

                requestBody: body(
                    'application/json',
                    {
                        name: textField,
                        artist: textField,
                        description: descriptionField
                    },
                    [],
                    1
                ),

                responses: {
                    200: json(recordSchema),
                    ...errors(400, 404, 413, 415, 500)
                }
            },

            delete: {
                summary: 'Видалити платівку',

                responses: {
                    204: {
                        description: 'Платівку видалено'
                    },

                    ...errors(400, 404, 500)
                }
            }
        },

        '/records/{id}/photo': {

            parameters: [idParameter],

            get: {
                summary: 'Отримати фотографію',

                responses: {
                    200: {
                        description: 'Фотографія платівки',

                        headers: {
                            'Content-Disposition': {
                                schema: {
                                    type: 'string',
                                    example: 'inline'
                                }
                            }
                        },

                        content: {
                            'image/jpeg': {
                                schema: photoField
                            },
                            'image/png': {
                                schema: photoField
                            },
                            'image/webp': {
                                schema: photoField
                            }
                        }
                    },

                    ...errors(400, 404, 500)
                }
            },

            put: {
                summary: 'Замінити або додати фотографію',

                requestBody: body(
                    'multipart/form-data',
                    { photo: photoField },
                    ['photo']
                ),

                responses: {
                    200: json(recordSchema),
                    ...errors(400, 404, 413, 415, 500)
                }
            }
        },

        '/register': {
            get: {
                summary: 'HTML-форма реєстрації',

                responses: {
                    200: html('Форма реєстрації'),
                    ...errors(500)
                }
            }
        },

        '/search': {
            get: {
                summary: 'HTML-форма пошуку',

                responses: {
                    200: html('Форма пошуку'),
                    ...errors(500)
                }
            }
        },

        '/search/result': {
            post: {
                summary: 'Знайти платівку через форму',

                requestBody: body(
                    'application/x-www-form-urlencoded',
                    {
                        id: {
                            type: 'integer',
                            minimum: 1,
                            maximum: 2147483647
                        },

                        includePhoto: {
                            type: 'string',
                            enum: ['on']
                        }
                    },
                    ['id']
                ),

                responses: {
                    200: json({
                        oneOf: [
                            recordSchema,
                            {
                                $ref: '#/components/schemas/RecordWithoutPhoto'
                            }
                        ]
                    }),

                    ...errors(400, 404, 413, 415, 500)
                }
            }
        },

        '/api-docs': {
            get: {
                summary: 'Перенаправлення до документації',
                responses: { 302: redirect }
            }
        },

        '/api-docs/': {
            get: {
                summary: 'Swagger UI',
                responses: {
                    200: html('Інтерактивна документація')
                }
            }
        }
    }
};

// Додаємо документацію HEAD для кожного GET
for (const route of Object.values(spec.paths)) {

    if (!route.get) {
        continue;
    }

    route.head = {
        summary: 'Заголовки: ' + route.get.summary,

        responses: Object.fromEntries(
            Object.entries(route.get.responses)
                .map(([code, response]) => {
                    const { content, ...headersOnly } = response;

                    return [code, headersOnly];
                })
        )
    };
}

export default spec;