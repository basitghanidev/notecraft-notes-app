process.env.NODE_ENV = 'test';
const logger = require('../src/config/logger');
logger.level = 'silent';
