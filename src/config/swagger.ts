import swaggerJSDoc from 'swagger-jsdoc';

const swaggerDefinition = {
  openapi: '3.0.0',
  info: {
    title: 'Studify Quizlet API',
    version: '1.0.0',
  },
  servers: [
    {
      url: 'http://localhost:4000',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
  },
};

const options = {
  swaggerDefinition,
  apis: ['src/routes/**/*.ts'],
};

export const swaggerSpec = swaggerJSDoc(options);
