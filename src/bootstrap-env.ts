import './config/config';
import { validateEnv } from './validate-env';

// This module is imported before AppModule's other dependencies so invalid
// configuration stops startup before dynamic module composition.
validateEnv(process.env);
